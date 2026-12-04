import { NextResponse } from "next/server";
import { z } from "zod";
import type { PaymentStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireAdminApi, writeAuditLog } from "@/lib/auth";
import { getClientIp } from "@/lib/security";
import { PAYMENT_TRANSITIONS, isValidTransition } from "@/lib/workflows";

const patchPaymentSchema = z.object({
  status: z.enum([
    "NOT_REQUIRED",
    "PENDING",
    "INITIATED",
    "PAID",
    "FAILED",
    "REFUNDED",
    "MANUALLY_VERIFIED",
  ]),
  manualReference: z.string().trim().max(160).optional(),
  paymentMethod: z.string().trim().max(80).optional(),
  refundAmount: z.union([z.number().nonnegative(), z.string()]).nullable().optional(),
  refundDetails: z.string().max(1000).optional(),
  notes: z.string().max(1000).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi("payments:write");
  if (!auth.ok) {
    return NextResponse.json({ success: false, message: auth.message }, { status: auth.status });
  }

  const { id } = await context.params;
  const existing = await prisma.payment.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ success: false, message: "Payment not found." }, { status: 404 });
  }

  const parsed = patchPaymentSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, message: parsed.error.issues[0]?.message || "Invalid payment update." },
      { status: 400 }
    );
  }

  const d = parsed.data;
  if (!isValidTransition(PAYMENT_TRANSITIONS, existing.status, d.status as PaymentStatus)) {
    return NextResponse.json(
      {
        success: false,
        message: `Invalid payment transition: ${existing.status} → ${d.status}`,
      },
      { status: 400 }
    );
  }

  const nextManualRef = d.manualReference ?? existing.manualReference;
  if (
    (d.status === "PAID" || d.status === "MANUALLY_VERIFIED") &&
    (!nextManualRef || !nextManualRef.trim())
  ) {
    return NextResponse.json(
      {
        success: false,
        message: "Provide a manual payment reference (UTR/NEFT/Cheque ID) before verifying.",
      },
      { status: 400 }
    );
  }

  const isVerified = d.status === "PAID" || d.status === "MANUALLY_VERIFIED";
  const statusChanged = d.status !== existing.status;
  const now = new Date();

  const updated = await prisma.payment.update({
    where: { id },
    data: {
      status: d.status as PaymentStatus,
      ...(statusChanged ? { statusChangedAt: now } : {}),
      manualReference: nextManualRef,
      ...(d.paymentMethod !== undefined ? { paymentMethod: d.paymentMethod } : {}),
      ...(d.notes !== undefined ? { notes: d.notes } : {}),
      ...(d.refundDetails !== undefined ? { refundDetails: d.refundDetails } : {}),
      ...(d.refundAmount !== undefined
        ? {
            refundAmount:
              d.refundAmount !== null && String(d.refundAmount).trim() !== ""
                ? String(Number(d.refundAmount).toFixed(2))
                : null,
          }
        : {}),
      ...(d.status === "REFUNDED" ? { refundedAt: now } : {}),
      verifiedByAdminId: isVerified ? auth.admin.id : existing.verifiedByAdminId,
      verifiedAt: isVerified ? existing.verifiedAt ?? now : existing.verifiedAt,
      paidAt: isVerified ? existing.paidAt ?? now : existing.paidAt,
    },
  });

  if (d.status === "REFUNDED") {
    await prisma.commissionLedger.updateMany({
      where: { paymentId: id },
      data: { status: "REVERSED" },
    });
  }

  if (existing.partnerApplicationId) {
    await prisma.partnerApplication.update({
      where: { id: existing.partnerApplicationId },
      data: { paymentStatus: d.status as PaymentStatus },
    });
  }

  await writeAuditLog({
    actor: auth.admin,
    action: "PAYMENT_STATUS_UPDATED",
    entityType: "Payment",
    entityId: existing.id,
    summary: `Payment ${existing.referenceId}: ${existing.status} -> ${updated.status} (ref: ${updated.manualReference || "none"})`,
    beforeData: { status: existing.status, manualReference: existing.manualReference },
    afterData: { status: updated.status, manualReference: updated.manualReference },
    ipAddress: getClientIp(request),
  });

  return NextResponse.json({ success: true, item: updated });
}
