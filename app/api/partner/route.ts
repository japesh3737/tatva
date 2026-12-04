import { NextResponse } from "next/server";
import type { PrivateDocumentCategory, ScanStatus, StorageDriver } from "@prisma/client";
import { prisma, isDatabaseConfigured } from "@/lib/db";
import { getVerticalTag } from "@/lib/spaces";
import { generateReferenceId, sendOperationalEmail } from "@/lib/notifications";
import {
  MAX_DOCUMENT_FILES,
  MAX_PHOTO_FILES,
  MAX_TOTAL_UPLOAD_FILES,
  scanFileBuffer,
  storePrivateObject,
  validateUploadFile,
} from "@/lib/private-storage";
import { checkRateLimit, getClientIp, hashIp, verifySpamProtection } from "@/lib/security";
import { partnerApplicationSchema } from "@/lib/validation";

interface StagedUploadRecord {
  category: PrivateDocumentCategory;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  storageDriver: StorageDriver;
  storageKey: string;
  sha256: string;
  scanStatus: ScanStatus;
  scanEngine: string;
  scanDetails: string;
  scannedAt: Date;
}

export async function POST(request: Request) {
  try {
    if (!isDatabaseConfigured()) {
      return NextResponse.json(
        {
          success: false,
          message: "Database is not configured. Partner applications require durable storage.",
        },
        { status: 503 }
      );
    }

    const ip = getClientIp(request);
    const ipHash = hashIp(ip);

    const rate = checkRateLimit(`partner:${ipHash}`, 6, 15 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          success: false,
          message: `Too many submissions. Please wait ${rate.retryAfterSeconds} seconds.`,
        },
        { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
      );
    }

    const contentType = request.headers.get("content-type") || "";
    let rawFields: Record<string, unknown> = {};
    const docFiles: File[] = [];
    const photoFiles: File[] = [];

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const payloadRaw = formData.get("payload");
      if (typeof payloadRaw === "string") {
        rawFields = JSON.parse(payloadRaw) as Record<string, unknown>;
      } else {
        rawFields = {
          contactName: formData.get("contactName"),
          roleTitle: formData.get("roleTitle"),
          organizationName: formData.get("organizationName"),
          email: formData.get("email"),
          phone: formData.get("phone"),
          city: formData.get("city"),
          propertyAddress: formData.get("propertyAddress"),
          verticals: formData.getAll("verticals"),
          capacitySummary: formData.get("capacitySummary"),
          websiteUrl: formData.get("websiteUrl"),
          spaceHighlights: formData.get("spaceHighlights"),
          packageSlug: formData.get("packageSlug") || undefined,
          consentAccepted: formData.get("consentAccepted") === "true",
          honeypot: formData.get("honeypot") || undefined,
          formLoadedAt: formData.get("formLoadedAt")
            ? Number(formData.get("formLoadedAt"))
            : undefined,
          turnstileToken: formData.get("turnstileToken") || undefined,
        };
      }

      for (const entry of formData.getAll("documents")) {
        if (entry instanceof File && entry.size > 0) docFiles.push(entry);
      }
      for (const entry of formData.getAll("photos")) {
        if (entry instanceof File && entry.size > 0) photoFiles.push(entry);
      }
    } else {
      rawFields = (await request.json()) as Record<string, unknown>;
    }

    const parsed = partnerApplicationSchema.safeParse(rawFields);
    if (!parsed.success) {
      const firstError = parsed.error.issues[0]?.message || "Invalid partner application fields.";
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
        { success: false, message: "Spam verification failed. Please refresh and try again." },
        { status: 400 }
      );
    }

    if (docFiles.length > MAX_DOCUMENT_FILES) {
      return NextResponse.json(
        { success: false, message: `Maximum ${MAX_DOCUMENT_FILES} compliance documents allowed.` },
        { status: 400 }
      );
    }
    if (photoFiles.length > MAX_PHOTO_FILES) {
      return NextResponse.json(
        { success: false, message: `Maximum ${MAX_PHOTO_FILES} property photos allowed.` },
        { status: 400 }
      );
    }
    if (docFiles.length + photoFiles.length > MAX_TOTAL_UPLOAD_FILES) {
      return NextResponse.json(
        {
          success: false,
          message: `Maximum ${MAX_TOTAL_UPLOAD_FILES} files total per submission.`,
        },
        { status: 400 }
      );
    }

    const referenceId = generateReferenceId("PTR");
    const stagedFiles: StagedUploadRecord[] = [];

    const processUploadGroup = async (
      files: File[],
      validationKind: "PARTNER_DOCUMENT" | "PARTNER_PHOTO",
      category: PrivateDocumentCategory
    ) => {
      for (const file of files) {
        const buffer = Buffer.from(await file.arrayBuffer());
        const validation = validateUploadFile(file.name, file.type, buffer, validationKind);
        if (!validation.ok) {
          throw new Error(validation.error);
        }

        const stored = await storePrivateObject({
          buffer,
          safeName: validation.safeName,
          mimeType: validation.verifiedMime,
          folder: `partner-applications/${referenceId}`,
        });

        const scan = await scanFileBuffer(
          buffer,
          validation.safeName,
          validation.verifiedMime,
          stored.sha256
        );

        if (scan.status === "INFECTED") {
          throw new Error(
            `Security alert: ${validation.safeName} failed malware scan (${scan.details}).`
          );
        }

        stagedFiles.push({
          category,
          originalName: validation.safeName,
          mimeType: validation.verifiedMime,
          sizeBytes: buffer.length,
          storageDriver: stored.storageDriver,
          storageKey: stored.storageKey,
          sha256: stored.sha256,
          scanStatus: scan.status,
          scanEngine: scan.engine,
          scanDetails: scan.details,
          scannedAt: new Date(),
        });
      }
    };

    try {
      await processUploadGroup(docFiles, "PARTNER_DOCUMENT", "PARTNER_KYC");
      await processUploadGroup(photoFiles, "PARTNER_PHOTO", "PARTNER_PHOTO_PRIVATE");
    } catch (uploadErr) {
      return NextResponse.json(
        {
          success: false,
          message:
            uploadErr instanceof Error ? uploadErr.message : "Upload validation or scan failed.",
        },
        { status: 422 }
      );
    }

    const [packagePlan, privacyDoc] = await Promise.all([
      data.packageSlug
        ? prisma.packagePlan.findUnique({
            where: { slug: data.packageSlug },
            select: { id: true, name: true, fee: true },
          })
        : null,
      prisma.legalDocument.findUnique({
        where: { slug: "privacy-policy" },
        select: { version: true },
      }),
    ]);

    const verticalTags = data.verticals.map((v) => getVerticalTag(v));
    // Launch policy: one-time registration fee is shared offline before payment;
    // all applications enter on the "payment pending / contact Tatva" path.
    const initialPaymentStatus = "PENDING" as const;

    const now = new Date();
    const retentionUntil = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);

    // 1. Save PartnerApplication + PrivateFiles atomically in PostgreSQL FIRST
    const application = await prisma.partnerApplication.create({
      data: {
        referenceId,
        packagePlanId: packagePlan?.id ?? null,
        contactName: data.contactName,
        roleTitle: data.roleTitle || null,
        organizationName: data.organizationName,
        email: data.email,
        phone: data.phone,
        citySlug: data.city,
        propertyAddress: data.propertyAddress,
        verticals: data.verticals,
        capacitySummary: data.capacitySummary,
        websiteUrl: data.websiteUrl || null,
        spaceHighlights: data.spaceHighlights || null,
        status: "SUBMITTED",
        statusChangedAt: now,
        submittedAt: now,
        paymentStatus: initialPaymentStatus,
        consentAccepted: true,
        consentTimestamp: now,
        privacyPolicyVersion: privacyDoc?.version ?? "v1.0-placeholder",
        sourceIpHash: ipHash,
        retentionUntil,
        privateDocuments: {
          create: stagedFiles.map((f) => ({
            category: f.category,
            originalName: f.originalName,
            mimeType: f.mimeType,
            sizeBytes: f.sizeBytes,
            storageDriver: f.storageDriver,
            storageKey: f.storageKey,
            sha256: f.sha256,
            scanStatus: f.scanStatus,
            scanEngine: f.scanEngine,
            scanDetails: f.scanDetails,
            scannedAt: f.scannedAt,
            uploadedByEmail: data.email,
            retentionUntil,
          })),
        },
      },
    });

    // 2. Notify partner onboarding team & record delivery outcome
    const emailResult = await sendOperationalEmail({
      routingKey: "PARTNER_APPLICATION",
      subject: `[PARTNER_APPLICATION] ${data.organizationName} (${referenceId})`,
      replyTo: data.email,
      fields: {
        "Reference ID": referenceId,
        "Partner Vertical Tags": verticalTags.join(", "),
        "Contact Name": data.contactName,
        Role: data.roleTitle || "Not specified",
        Organization: data.organizationName,
        Email: data.email,
        Phone: data.phone,
        City: data.city,
        "Property Address": data.propertyAddress,
        "Capacity Summary": data.capacitySummary,
        "Selected Package": packagePlan?.name || "To be discussed",
        "Private Files Uploaded": `${stagedFiles.length} file(s) stored privately (admin access only)`,
        "Website / Link": data.websiteUrl || "None provided",
        Highlights: data.spaceHighlights || "",
      },
    });

    await prisma.partnerApplication.update({
      where: { id: application.id },
      data: {
        emailDelivered: emailResult.delivered,
        emailError: emailResult.error ?? null,
        emailAttemptedAt: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      referenceId,
      verticalTags,
      uploadedFilesCount: stagedFiles.length,
      emailDelivered: emailResult.delivered,
    });
  } catch (err) {
    console.error("Partner application POST error:", err);
    return NextResponse.json(
      { success: false, message: "Unable to submit partner application right now." },
      { status: 500 }
    );
  }
}
