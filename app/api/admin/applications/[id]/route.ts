import { NextResponse } from "next/server";
import { z } from "zod";
import type { PartnerApplicationStatus, PaymentStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireAdminApi, writeAuditLog } from "@/lib/auth";
import { getClientIp } from "@/lib/security";
import {
  PARTNER_APPLICATION_TRANSITIONS,
  PAYMENT_TRANSITIONS,
  isValidTransition,
} from "@/lib/workflows";

const patchSchema = z.object({
  status: z
    .enum([
      "DRAFT",
      "SUBMITTED",
      "UNDER_REVIEW",
      "MORE_INFO_REQUIRED",
      "APPROVED",
      "REJECTED",
      "ON_HOLD",
    ])
    .optional(),
  paymentStatus: z
    .enum([
      "NOT_REQUIRED",
      "PENDING",
      "INITIATED",
      "PAID",
      "FAILED",
      "REFUNDED",
      "MANUALLY_VERIFIED",
    ])
    .optional(),
  assignedAdminId: z.string().nullable().optional(),
  reviewNotes: z.string().max(4000).optional(),
  requestedInfoNote: z.string().max(2000).optional(),
  createPartnerOnApprove: z.boolean().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi("applications:write");
  if (!auth.ok) {
    return NextResponse.json({ success: false, message: auth.message }, { status: auth.status });
  }

  const { id } = await context.params;
  const existing = await prisma.partnerApplication.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ success: false, message: "Application not found." }, { status: 404 });
  }

  const parsed = patchSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, message: parsed.error.issues[0]?.message || "Invalid payload." },
      { status: 400 }
    );
  }

  const data = parsed.data;
  if (
    data.status &&
    !isValidTransition(
      PARTNER_APPLICATION_TRANSITIONS,
      existing.status,
      data.status as PartnerApplicationStatus
    )
  ) {
    return NextResponse.json(
      {
        success: false,
        message: `Invalid application status transition: ${existing.status} → ${data.status}`,
      },
      { status: 400 }
    );
  }

  if (
    data.paymentStatus &&
    !isValidTransition(
      PAYMENT_TRANSITIONS,
      existing.paymentStatus,
      data.paymentStatus as PaymentStatus
    )
  ) {
    return NextResponse.json(
      {
        success: false,
        message: `Invalid payment status transition: ${existing.paymentStatus} → ${data.paymentStatus}`,
      },
      { status: 400 }
    );
  }

  let partnerId = existing.partnerId;
  if (data.status === "APPROVED" && !partnerId && data.createPartnerOnApprove !== false) {
    const cityRow = await prisma.city.findUnique({
      where: { slug: existing.citySlug },
      select: { id: true },
    });
    const code = `PTR-${existing.referenceId.split("-").pop()}-${Date.now().toString().slice(-4)}`;
    const partner = await prisma.partner.create({
      data: {
        code,
        organizationName: existing.organizationName,
        primaryContactName: existing.contactName,
        email: existing.email,
        phone: existing.phone,
        roleTitle: existing.roleTitle,
        cityId: cityRow?.id ?? null,
        addressLine: existing.propertyAddress,
        websiteUrl: existing.websiteUrl,
        verificationStatus: "VERIFIED",
        status: "ACTIVE",
      },
    });
    partnerId = partner.id;
  }

  const now = new Date();
  const statusChanged = data.status && data.status !== existing.status;

  const updated = await prisma.partnerApplication.update({
    where: { id },
    data: {
      ...(data.status ? { status: data.status as PartnerApplicationStatus } : {}),
      ...(statusChanged ? { statusChangedAt: now } : {}),
      ...(data.paymentStatus ? { paymentStatus: data.paymentStatus as PaymentStatus } : {}),
      ...(data.assignedAdminId !== undefined ? { assignedAdminId: data.assignedAdminId } : {}),
      ...(data.reviewNotes !== undefined ? { reviewNotes: data.reviewNotes } : {}),
      ...(data.requestedInfoNote !== undefined
        ? { requestedInfoNote: data.requestedInfoNote }
        : {}),
      partnerId,
    },
    include: {
      assignedAdmin: { select: { id: true, name: true, email: true } },
      packagePlan: { select: { id: true, name: true, tier: true } },
      privateDocuments: {
        select: {
          id: true,
          category: true,
          originalName: true,
          mimeType: true,
          sizeBytes: true,
          scanStatus: true,
          scanEngine: true,
          createdAt: true,
        },
      },
    },
  });

  await writeAuditLog({
    actor: auth.admin,
    action: "PARTNER_APPLICATION_UPDATED",
    entityType: "PartnerApplication",
    entityId: existing.id,
    summary: `Updated ${existing.referenceId}: status ${existing.status} -> ${updated.status}, payment ${existing.paymentStatus} -> ${updated.paymentStatus}`,
    beforeData: {
      status: existing.status,
      paymentStatus: existing.paymentStatus,
      assignedAdminId: existing.assignedAdminId,
    },
    afterData: {
      status: updated.status,
      paymentStatus: updated.paymentStatus,
      assignedAdminId: updated.assignedAdminId,
      partnerId: updated.partnerId,
    },
    ipAddress: getClientIp(request),
  });

  return NextResponse.json({ success: true, item: updated });
}
