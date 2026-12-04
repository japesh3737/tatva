import { NextResponse } from "next/server";
import { prisma, isDatabaseConfigured } from "@/lib/db";
import { generateReferenceId, sendOperationalEmail } from "@/lib/notifications";
import { checkRateLimit, getClientIp, hashIp, verifySpamProtection } from "@/lib/security";
import { contactPayloadSchema } from "@/lib/validation";

export async function POST(req: Request) {
  try {
    if (!isDatabaseConfigured()) {
      return NextResponse.json(
        { ok: false, success: false, message: "Database is not configured." },
        { status: 503 }
      );
    }

    const ip = getClientIp(req);
    const ipHash = hashIp(ip);

    const rate = checkRateLimit(`contact:${ipHash}`, 8, 10 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          ok: false,
          success: false,
          message: `Too many requests. Please try again in ${rate.retryAfterSeconds}s.`,
        },
        { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
      );
    }

    const rawBody = await req.json();
    const parsed = contactPayloadSchema.safeParse(rawBody);
    if (!parsed.success) {
      const msg = parsed.error.issues[0]?.message || "Please check the required fields.";
      return NextResponse.json({ ok: false, success: false, message: msg }, { status: 400 });
    }

    const data = parsed.data;
    const spam = await verifySpamProtection({
      honeypot: data.honeypot,
      formLoadedAt: data.formLoadedAt,
      turnstileToken: data.turnstileToken,
      remoteIp: ip,
    });

    if (!spam.ok) {
      return NextResponse.json(
        { ok: false, success: false, message: "Spam check failed. Please refresh and retry." },
        { status: 400 }
      );
    }

    const referenceId = generateReferenceId("ENQ");
    const privacyDoc = await prisma.legalDocument.findUnique({
      where: { slug: "privacy-policy" },
      select: { version: true },
    });

    const now = new Date();
    const retentionUntil = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);

    // 1. Save to PostgreSQL FIRST
    const enquiry = await prisma.enquiry.create({
      data: {
        referenceId,
        vertical: "INTERIOR_DESIGN",
        sourcePage: "/contact",
        fullName: data.name,
        email: data.email,
        phone: data.phone || "Not provided",
        requirements: { source: "CONTACT_FORM" },
        notes: data.message,
        consentToContact: true,
        consentTimestamp: now,
        privacyPolicyVersion: privacyDoc?.version ?? "v1.0-placeholder",
        status: "NEW",
        statusChangedAt: now,
        sourceIpHash: ipHash,
        retentionUntil,
      },
    });

    // 2. Email team and log delivery result
    const emailResult = await sendOperationalEmail({
      routingKey: "INTERIOR_DESIGN",
      subject: `[CONTACT_STUDIO] (${referenceId}) New enquiry from ${data.name}`,
      replyTo: data.email,
      fields: {
        "Reference ID": referenceId,
        Source: "Studio Contact Page",
        Name: data.name,
        Email: data.email,
        Phone: data.phone || "Not provided",
        Message: data.message,
      },
    });

    await prisma.enquiry.update({
      where: { id: enquiry.id },
      data: {
        emailDelivered: emailResult.delivered,
        emailError: emailResult.error ?? null,
        emailAttemptedAt: new Date(),
      },
    });

    return NextResponse.json({
      ok: true,
      success: true,
      referenceId,
      emailDelivered: emailResult.delivered,
    });
  } catch (err) {
    console.error("Contact POST error:", err);
    return NextResponse.json(
      { ok: false, success: false, message: "Failed to save your message. Please try again." },
      { status: 500 }
    );
  }
}
