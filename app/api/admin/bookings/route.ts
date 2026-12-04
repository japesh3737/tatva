import { NextResponse } from "next/server";
import { z } from "zod";
import type { BookingStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireAdminApi, writeAuditLog } from "@/lib/auth";
import { buildCsv } from "@/lib/csv";
import { generateReferenceId } from "@/lib/notifications";
import { getClientIp } from "@/lib/security";

const createBookingSchema = z.object({
  enquiryId: z.string().optional(),
  spaceListingId: z.string().optional(),
  customerName: z.string().trim().min(2),
  customerEmail: z.string().trim().email(),
  customerPhone: z.string().trim().min(5),
  companyName: z.string().optional(),
  vertical: z.enum([
    "VIRTUAL_ADDRESS",
    "COWORKING",
    "MEETING_ROOM",
    "PRIVATE_OFFICE",
    "INTERIOR_DESIGN",
  ]),
  requestedDate: z.string().optional(),
  durationLabel: z.string().optional(),
  seatsOrQuantity: z.number().int().positive().optional(),
  quotedAmountPaisa: z.number().int().nonnegative().optional(),
  notes: z.string().optional(),
});

export async function GET(request: Request) {
  const auth = await requireAdminApi("bookings:read");
  if (!auth.ok) {
    return NextResponse.json({ success: false, message: auth.message }, { status: auth.status });
  }

  const url = new URL(request.url);
  const status = url.searchParams.get("status")?.trim() || "";
  const q = url.searchParams.get("q")?.trim() || "";
  const format = url.searchParams.get("format")?.trim() || "json";

  if (format === "csv") {
    const exportAuth = await requireAdminApi("export:csv");
    if (!exportAuth.ok) {
      return NextResponse.json(
        { success: false, message: exportAuth.message },
        { status: exportAuth.status }
      );
    }
  }

  const rows = await prisma.bookingRequest.findMany({
    where: {
      ...(status ? { status: status as BookingStatus } : {}),
      ...(q
        ? {
            OR: [
              { referenceId: { contains: q, mode: "insensitive" } },
              { customerName: { contains: q, mode: "insensitive" } },
              { customerEmail: { contains: q, mode: "insensitive" } },
              { companyName: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    include: {
      assignedAdmin: { select: { id: true, name: true, email: true } },
      spaceListing: { select: { id: true, slug: true, title: true } },
    },
    orderBy: { createdAt: "desc" },
    take: format === "csv" ? 2000 : 200,
  });

  if (format === "csv") {
    const csv = buildCsv(
      [
        "Reference ID",
        "Status",
        "Vertical",
        "Customer Name",
        "Email",
        "Phone",
        "Company",
        "Listing",
        "Requested Date",
        "Duration",
        "Quoted INR",
        "Created At",
      ],
      rows.map((r) => [
        r.referenceId,
        r.status,
        r.vertical,
        r.customerName,
        r.customerEmail,
        r.customerPhone,
        r.companyName || "",
        r.spaceListing?.title || "",
        r.requestedDate || "",
        r.durationLabel || "",
        r.quotedAmountPaisa !== null ? (r.quotedAmountPaisa / 100).toFixed(2) : "",
        r.createdAt,
      ])
    );
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="tatva-bookings-${new Date().toISOString().slice(0, 10)}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  }

  return NextResponse.json({ success: true, items: rows });
}

export async function POST(request: Request) {
  const auth = await requireAdminApi("bookings:write");
  if (!auth.ok) {
    return NextResponse.json({ success: false, message: auth.message }, { status: auth.status });
  }

  const parsed = createBookingSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, message: parsed.error.issues[0]?.message || "Invalid booking payload." },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const referenceId = generateReferenceId("BKG");
  const created = await prisma.bookingRequest.create({
    data: {
      referenceId,
      enquiryId: d.enquiryId ?? null,
      spaceListingId: d.spaceListingId ?? null,
      customerName: d.customerName,
      customerEmail: d.customerEmail,
      customerPhone: d.customerPhone,
      companyName: d.companyName ?? null,
      vertical: d.vertical,
      requestedDate: d.requestedDate ? new Date(d.requestedDate) : null,
      durationLabel: d.durationLabel ?? null,
      seatsOrQuantity: d.seatsOrQuantity ?? null,
      quotedAmountPaisa: d.quotedAmountPaisa ?? null,
      notes: d.notes ?? null,
      consentAccepted: true,
      consentTimestamp: new Date(),
      status: "NEW",
      assignedAdminId: auth.admin.id,
    },
  });

  await writeAuditLog({
    actor: auth.admin,
    action: "BOOKING_CREATED_FROM_ADMIN",
    entityType: "BookingRequest",
    entityId: created.id,
    summary: `Created booking request ${created.referenceId} for ${created.customerName}`,
    afterData: created,
    ipAddress: getClientIp(request),
  });

  return NextResponse.json({ success: true, item: created }, { status: 201 });
}
