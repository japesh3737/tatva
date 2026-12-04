import { NextResponse } from "next/server";
import { prisma, isDatabaseConfigured } from "@/lib/db";
import { getVerticalLabel, getVerticalTag } from "@/lib/spaces";
import { generateReferenceId, sendOperationalEmail } from "@/lib/notifications";
import { checkRateLimit, getClientIp, hashIp, verifySpamProtection } from "@/lib/security";
import { enquiryPayloadSchema, slugToVerticalEnum } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    if (!isDatabaseConfigured()) {
      return NextResponse.json(
        {
          success: false,
          message: "Database is not configured. Cannot accept submissions without durable storage.",
        },
        { status: 503 }
      );
    }

    const ip = getClientIp(request);
    const ipHash = hashIp(ip);

    const rate = checkRateLimit(`enquiry:${ipHash}`, 10, 10 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          success: false,
          message: `Too many requests. Please wait ${rate.retryAfterSeconds} seconds before trying again.`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSeconds) },
        }
      );
    }

    const rawBody = await request.json();
    const parsed = enquiryPayloadSchema.safeParse(rawBody);
    if (!parsed.success) {
      const firstError = parsed.error.issues[0]?.message || "Invalid enquiry submission.";
      return NextResponse.json({ success: false, message: firstError }, { status: 400 });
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
        {
          success: false,
          message: "Spam or bot check failed. Please refresh and try again.",
        },
        { status: 400 }
      );
    }

    const verticalEnum = slugToVerticalEnum(data.vertical);
    const verticalTag = getVerticalTag(data.vertical);
    const verticalLabel = getVerticalLabel(data.vertical);

    const [cityRow, listingRow, privacyDoc] = await Promise.all([
      data.city
        ? prisma.city.findUnique({ where: { slug: data.city }, select: { id: true, name: true } })
        : null,
      data.spaceSlug
        ? prisma.workspaceListing.findUnique({
            where: { slug: data.spaceSlug },
            select: { id: true, title: true, partnerId: true },
          })
        : null,
      prisma.legalDocument.findUnique({
        where: { slug: "privacy-policy" },
        select: { version: true },
      }),
    ]);

    const now = new Date();
    const retentionUntil = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);
    const privacyVersion = privacyDoc?.version ?? "v1.0-placeholder";

    if (data.intent === "booking_request") {
      const referenceId = generateReferenceId("BKG");
      const parsedDate =
        data.requestedDate && !Number.isNaN(Date.parse(data.requestedDate))
          ? new Date(data.requestedDate)
          : null;

      // 1. Save to PostgreSQL FIRST
      const booking = await prisma.bookingRequest.create({
        data: {
          referenceId,
          partnerId: listingRow?.partnerId ?? null,
          spaceListingId: listingRow?.id ?? null,
          customerName: data.fullName,
          customerEmail: data.email,
          customerPhone: data.phone,
          companyName: data.companyName || null,
          vertical: verticalEnum,
          requestedDate: parsedDate,
          durationLabel: data.durationLabel || null,
          attendees: data.seatsOrQuantity ?? null,
          notes: data.notes || null,
          consentToContact: true,
          consentTimestamp: now,
          privacyPolicyVersion: privacyVersion,
          status: "NEW",
          statusChangedAt: now,
          retentionUntil,
        },
      });

      // 2. Send notification email & record delivery status
      const emailResult = await sendOperationalEmail({
        routingKey: "BOOKING_REQUEST",
        subject: `[BOOKING_REQUEST:${verticalTag}] (${referenceId}) - ${data.fullName}`,
        replyTo: data.email,
        fields: {
          "Reference ID": referenceId,
          "Record Type": "Booking Request",
          Vertical: verticalLabel,
          "Customer Name": data.fullName,
          Email: data.email,
          Phone: data.phone,
          Company: data.companyName || "Not provided",
          City: cityRow?.name || data.city || "Not specified",
          Space: listingRow?.title || data.spaceName || "Open to curated recommendations",
          "Requested Date": data.requestedDate || "Flexible",
          Duration: data.durationLabel || "Not specified",
          Attendees: data.seatsOrQuantity ?? "Not specified",
          ...data.verticalDetails,
          Notes: data.notes || "",
        },
      });

      await prisma.bookingRequest.update({
        where: { id: booking.id },
        data: {
          emailDelivered: emailResult.delivered,
          emailError: emailResult.error ?? null,
        },
      });

      return NextResponse.json({
        success: true,
        recordType: "BOOKING_REQUEST",
        referenceId,
        verticalTag,
        verticalLabel,
        emailDelivered: emailResult.delivered,
      });
    }

    // Standard Customer Enquiry
    const referenceId = generateReferenceId("ENQ");
    const sourcePage = data.spaceSlug ? `/spaces/${data.spaceSlug}` : "/enquire";

    // 1. Save to PostgreSQL FIRST
    const enquiry = await prisma.enquiry.create({
      data: {
        referenceId,
        vertical: verticalEnum,
        sourcePage,
        fullName: data.fullName,
        email: data.email,
        phone: data.phone,
        companyName: data.companyName || null,
        cityId: cityRow?.id ?? null,
        citySlug: data.city || null,
        microMarket: data.microMarket || null,
        spaceListingId: listingRow?.id ?? null,
        spaceSlug: data.spaceSlug || null,
        spaceName: listingRow?.title || data.spaceName || null,
        requirements: data.verticalDetails as object,
        notes: data.notes || null,
        consentToContact: true,
        consentTimestamp: now,
        privacyPolicyVersion: privacyVersion,
        status: "NEW",
        statusChangedAt: now,
        sourceIpHash: ipHash,
        retentionUntil,
      },
    });

    // 2. Send email notification & record outcome on the saved enquiry row
    const emailResult = await sendOperationalEmail({
      routingKey: verticalEnum,
      subject: `[${verticalTag}] New Enquiry (${referenceId}) - ${data.fullName}`,
      replyTo: data.email,
      fields: {
        "Reference ID": referenceId,
        "Vertical Tag": verticalTag,
        Vertical: verticalLabel,
        "Full Name": data.fullName,
        Email: data.email,
        Phone: data.phone,
        Company: data.companyName || "Not provided",
        City: cityRow?.name || data.city || "Not specified",
        "Micro-Market": data.microMarket || "Open",
        "Space Slug": data.spaceSlug || "General vertical enquiry",
        "Space Name": listingRow?.title || data.spaceName || "Open to curated recommendations",
        ...data.verticalDetails,
        Notes: data.notes || "",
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
      success: true,
      recordType: "ENQUIRY",
      referenceId,
      verticalTag,
      verticalLabel,
      emailDelivered: emailResult.delivered,
    });
  } catch (err) {
    console.error("Enquiry POST error:", err);
    return NextResponse.json(
      { success: false, message: "Unable to process enquiry right now. Please try again." },
      { status: 500 }
    );
  }
}
