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
  quotedAmountPaisa: z.number().int().nonnegative().nullable().optional(),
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

  const updated = await prisma.bookingRequest.update({
    where: { id },
    data: {
      ...(data.status ? { status: data.status as BookingStatus } : {}),
      ...(data.assignedAdminId !== undefined ? { assignedAdminId: data.assignedAdminId } : {}),
      ...(data.quotedAmountPaisa !== undefined
        ? { quotedAmountPaisa: data.quotedAmountPaisa }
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
      quotedAmountPaisa: existing.quotedAmountPaisa,
    },
    afterData: {
      status: updated.status,
      quotedAmountPaisa: updated.quotedAmountPaisa,
    },
    ipAddress: getClientIp(request),
  });

  return NextResponse.json({ success: true, item: updated });
}
