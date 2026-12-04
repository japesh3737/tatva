import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdminApi } from "@/lib/auth";

export async function GET() {
  const auth = await requireAdminApi("overview:read");
  if (!auth.ok) {
    return NextResponse.json({ success: false, message: auth.message }, { status: auth.status });
  }

  const [
    appCounts,
    listingCounts,
    enquiryCounts,
    bookingCounts,
    paymentCounts,
    verifiedPaymentsSum,
    placeholderCounts,
    recentAudit,
  ] = await Promise.all([
    prisma.partnerApplication.groupBy({ by: ["status"], _count: true }),
    prisma.workspaceListing.groupBy({ by: ["status"], _count: true }),
    prisma.enquiry.groupBy({ by: ["status"], _count: true }),
    prisma.bookingRequest.groupBy({ by: ["status"], _count: true }),
    prisma.payment.groupBy({ by: ["status"], _count: true }),
    prisma.payment.aggregate({
      where: { status: { in: ["PAID", "MANUALLY_VERIFIED"] } },
      _sum: { amount: true },
    }),
    Promise.all([
      prisma.city.count({ where: { isPlaceholder: true } }),
      prisma.packagePlan.count({ where: { isPlaceholder: true } }),
      prisma.commissionRule.count({ where: { isPlaceholder: true } }),
      prisma.workspaceListing.count({ where: { baseRate: null } }),
      prisma.legalDocument.count({ where: { isPlaceholder: true } }),
      prisma.virtualAddressService.count({
        where: {
          OR: [
            { mailingAvailable: true, mailingConfirmed: false },
            { registeredOfficeAvailable: true, registeredOfficeConfirmed: false },
            { gstUseAvailable: true, gstUseConfirmed: false },
          ],
        },
      }),
    ]),
    prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 15,
    }),
  ]);

  const toMap = (rows: Array<{ status: string; _count: number }>) =>
    Object.fromEntries(rows.map((r) => [r.status, r._count]));

  return NextResponse.json({
    success: true,
    counts: {
      applications: toMap(appCounts),
      listings: toMap(listingCounts),
      enquiries: toMap(enquiryCounts),
      bookings: toMap(bookingCounts),
      payments: toMap(paymentCounts),
      verifiedRevenueInr: verifiedPaymentsSum._sum.amount
        ? Number(verifiedPaymentsSum._sum.amount).toFixed(2)
        : "0.00",
    },
    placeholdersPendingBusinessSignOff: {
      cities: placeholderCounts[0],
      packages: placeholderCounts[1],
      commissionRules: placeholderCounts[2],
      listings: placeholderCounts[3],
      legalDocuments: placeholderCounts[4],
      virtualAddressServices: placeholderCounts[5],
    },
    recentAudit,
  });
}
