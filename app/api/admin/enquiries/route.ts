import { NextResponse } from "next/server";
import type { EnquiryStatus, VerticalType } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireAdminApi } from "@/lib/auth";
import { buildCsv } from "@/lib/csv";

export async function GET(request: Request) {
  const auth = await requireAdminApi("enquiries:read");
  if (!auth.ok) {
    return NextResponse.json({ success: false, message: auth.message }, { status: auth.status });
  }

  const url = new URL(request.url);
  const status = url.searchParams.get("status")?.trim() || "";
  const vertical = url.searchParams.get("vertical")?.trim() || "";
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

  const rows = await prisma.enquiry.findMany({
    where: {
      deletedAt: null,
      ...(status ? { status: status as EnquiryStatus } : {}),
      ...(vertical ? { vertical: vertical as VerticalType } : {}),
      ...(q
        ? {
            OR: [
              { referenceId: { contains: q, mode: "insensitive" } },
              { fullName: { contains: q, mode: "insensitive" } },
              { email: { contains: q, mode: "insensitive" } },
              { companyName: { contains: q, mode: "insensitive" } },
              { spaceName: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    include: {
      assignedAdmin: { select: { id: true, name: true, email: true } },
      spaceListing: { select: { id: true, slug: true, title: true } },
      candidateProperties: {
        include: {
          listing: { select: { id: true, slug: true, title: true, microMarket: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: format === "csv" ? 2000 : 200,
  });

  if (format === "csv") {
    const csv = buildCsv(
      [
        "Reference ID",
        "Status",
        "Status Changed At",
        "Vertical",
        "Source Page",
        "Full Name",
        "Email",
        "Phone",
        "Company",
        "City",
        "Micro-Market",
        "Space",
        "Assigned To",
        "Email Delivered",
        "Created At",
      ],
      rows.map((r) => [
        r.referenceId,
        r.status,
        r.statusChangedAt,
        r.vertical,
        r.sourcePage,
        r.fullName,
        r.email,
        r.phone,
        r.companyName || "",
        r.citySlug || "",
        r.microMarket || "",
        r.spaceName || "",
        r.assignedAdmin?.email || "",
        r.emailDelivered ? "Yes" : "No",
        r.createdAt,
      ])
    );
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="tatva-enquiries-${new Date().toISOString().slice(0, 10)}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  }

  return NextResponse.json({ success: true, items: rows });
}
