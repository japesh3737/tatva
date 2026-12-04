import { NextResponse } from "next/server";
import type { PartnerApplicationStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireAdminApi } from "@/lib/auth";
import { buildCsv } from "@/lib/csv";

export async function GET(request: Request) {
  const auth = await requireAdminApi("applications:read");
  if (!auth.ok) {
    return NextResponse.json({ success: false, message: auth.message }, { status: auth.status });
  }

  const url = new URL(request.url);
  const status = url.searchParams.get("status")?.trim() || "";
  const city = url.searchParams.get("city")?.trim() || "";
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

  const rows = await prisma.partnerApplication.findMany({
    where: {
      deletedAt: null,
      ...(status ? { status: status as PartnerApplicationStatus } : {}),
      ...(city ? { citySlug: city } : {}),
      ...(q
        ? {
            OR: [
              { referenceId: { contains: q, mode: "insensitive" } },
              { organizationName: { contains: q, mode: "insensitive" } },
              { contactName: { contains: q, mode: "insensitive" } },
              { email: { contains: q, mode: "insensitive" } },
              { propertyAddress: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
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
    orderBy: { createdAt: "desc" },
    take: format === "csv" ? 2000 : 200,
  });

  if (format === "csv") {
    const csv = buildCsv(
      [
        "Reference ID",
        "Status",
        "Status Changed At",
        "Payment Status",
        "Organization",
        "Contact Name",
        "Role",
        "Email",
        "Phone",
        "City",
        "Address",
        "Verticals",
        "Capacity",
        "Package",
        "Files Count",
        "Email Delivered",
        "Submitted At",
      ],
      rows.map((r) => [
        r.referenceId,
        r.status,
        r.statusChangedAt,
        r.paymentStatus,
        r.organizationName,
        r.contactName,
        r.roleTitle || "",
        r.email,
        r.phone,
        r.citySlug,
        r.propertyAddress,
        Array.isArray(r.verticals) ? (r.verticals as string[]).join("; ") : "",
        r.capacitySummary,
        r.packagePlan?.name || "",
        r.privateDocuments.length,
        r.emailDelivered ? "Yes" : "No",
        r.submittedAt,
      ])
    );
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="tatva-partner-applications-${new Date().toISOString().slice(0, 10)}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  }

  return NextResponse.json({ success: true, items: rows });
}
