import { NextResponse } from "next/server";
import { z } from "zod";
import type { BookingStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireAdminApi, writeAuditLog } from "@/lib/auth";
import { getClientIp } from "@/lib/security";
import { BOOKING_TRANSITIONS, isValidTransition } from "@/lib/workflows";

const patchBookingSchema = z.object({
  status: z
    .enum([
      "NEW",
      "AVAILABILITY_CHECK",
      "AWAITING_CUSTOMER",
      "CONFIRMED",
      "COMPLETED",
      "CANCELLED",
      "DECLINED",
    ])
    .optional(),
  assignedAdminId: z.string().nullable().optional(),
  quotedAmount: z.union([z.number().nonnegative(), z.string()]).nullable().optional(),
  confirmedValue: z.union([z.number().nonnegative(), z.string()]).nullable().optional(),
  internalNotes: z.string().max(4000).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi("bookings:write");
  if (!auth.ok) {
    return NextResponse.json({ success: false, message: auth.message }, { status: auth.status });
  }

  const { id } = await context.params;
  const existing = await prisma.bookingRequest.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ success: false, message: "Booking request not found." }, { status: 404 });
  }

  const parsed = patchBookingSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, message: parsed.error.issues[0]?.message || "Invalid payload." },
      { status: 400 }
    );
  }

  const data = parsed.data;
  if (
    data.status &&
    !isValidTransition(BOOKING_TRANSITIONS, existing.status, data.status as BookingStatus)
  ) {
    return NextResponse.json(
      {
        success: false,
        message: `Invalid booking transition: ${existing.status} → ${data.status}`,
      },
      { status: 400 }
    );
  }

  const statusChanged = data.status && data.status !== existing.status;

  const toDecimalOrUndefined = (v: number | string | null | undefined) =>
    v === undefined
      ? undefined
      : v === null || String(v).trim() === ""
      ? null
      : String(Number(v).toFixed(2));

  const updated = await prisma.bookingRequest.update({
    where: { id },
    data: {
      ...(data.status ? { status: data.status as BookingStatus } : {}),
      ...(statusChanged ? { statusChangedAt: new Date() } : {}),
      ...(data.assignedAdminId !== undefined ? { assignedAdminId: data.assignedAdminId } : {}),
      ...(toDecimalOrUndefined(data.quotedAmount) !== undefined
        ? { quotedAmount: toDecimalOrUndefined(data.quotedAmount) }
        : {}),
      ...(toDecimalOrUndefined(data.confirmedValue) !== undefined
        ? { confirmedValue: toDecimalOrUndefined(data.confirmedValue) }
        : {}),
      ...(data.internalNotes !== undefined ? { internalNotes: data.internalNotes } : {}),
    },
    include: {
      assignedAdmin: { select: { id: true, name: true, email: true } },
      spaceListing: { select: { id: true, slug: true, title: true } },
    },
  });

  await writeAuditLog({
    actor: auth.admin,
    action: "BOOKING_UPDATED",
    entityType: "BookingRequest",
    entityId: existing.id,
    summary: `Booking ${existing.referenceId}: status ${existing.status} -> ${updated.status}`,
    beforeData: {
      status: existing.status,
      quotedAmount: existing.quotedAmount,
      confirmedValue: existing.confirmedValue,
    },
    afterData: {
      status: updated.status,
      quotedAmount: updated.quotedAmount,
      confirmedValue: updated.confirmedValue,
    },
    ipAddress: getClientIp(request),
  });

  return NextResponse.json({ success: true, item: updated });
}
