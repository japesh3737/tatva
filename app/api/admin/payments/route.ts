import { NextResponse } from "next/server";
import { z } from "zod";
import type { PaymentStatus, VerticalType } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireAdminApi, writeAuditLog } from "@/lib/auth";
import { buildCsv } from "@/lib/csv";
import { generateReferenceId } from "@/lib/notifications";
import {
  computeCommissionFromRule,
  getPaymentGatewayAdapter,
  resolveCommissionRule,
} from "@/lib/payments/gateway";
import { getClientIp } from "@/lib/security";

const createPaymentSchema = z.object({
  partnerApplicationId: z.string().optional(),
  partnerId: z.string().optional(),
  bookingRequestId: z.string().optional(),
  packagePlanId: z.string().optional(),
  vertical: z
    .enum([
      "VIRTUAL_ADDRESS",
      "COWORKING",
      "MEETING_ROOM",
      "PRIVATE_OFFICE",
      "INTERIOR_DESIGN",
    ])
    .optional(),
  amountPaisa: z.number().int().nonnegative(),
  paymentType: z
    .enum(["PARTNER_PACKAGE", "BOOKING", "LISTING_FEE", "OTHER"])
    .default("PARTNER_PACKAGE"),
  paymentMethod: z.string().max(80).optional(),
  manualReference: z.string().max(160).optional(),
  status: z
    .enum([
      "NOT_REQUIRED",
      "PENDING",
      "INITIATED",
      "PAID",
      "FAILED",
      "REFUNDED",
      "MANUALLY_VERIFIED",
    ])
    .default("PENDING"),
  notes: z.string().max(1000).optional(),
});

export async function GET(request: Request) {
  const auth = await requireAdminApi("payments:read");
  if (!auth.ok) {
    return NextResponse.json({ success: false, message: auth.message }, { status: auth.status });
  }

  const url = new URL(request.url);
  const status = url.searchParams.get("status")?.trim() || "";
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

  const [items, ledgers] = await Promise.all([
    prisma.payment.findMany({
      where: status ? { status: status as PaymentStatus } : undefined,
      include: {
        partner: { select: { id: true, code: true, organizationName: true } },
        partnerApplication: { select: { id: true, referenceId: true, organizationName: true } },
        bookingRequest: { select: { id: true, referenceId: true, customerName: true } },
        packagePlan: { select: { id: true, name: true, tier: true } },
        recordedByAdmin: { select: { id: true, name: true, email: true } },
        verifiedByAdmin: { select: { id: true, name: true, email: true } },
        commissionLedgers: true,
      },
      orderBy: { createdAt: "desc" },
      take: format === "csv" ? 2000 : 200,
    }),
    prisma.commissionLedger.findMany({
      include: {
        payment: { select: { referenceId: true, status: true } },
        commissionRule: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
  ]);

  if (format === "csv") {
    const csv = buildCsv(
      [
        "Reference ID",
        "Status",
        "Type",
        "Amount INR",
        "Gateway",
        "Manual Reference",
        "Method",
        "Package",
        "Verified By",
        "Created At",
      ],
      items.map((p) => [
        p.referenceId,
        p.status,
        p.paymentType,
        (p.amountPaisa / 100).toFixed(2),
        p.gatewayProvider,
        p.manualReference || "",
        p.paymentMethod || "",
        p.packagePlan?.name || "",
        p.verifiedByAdmin?.email || "",
        p.createdAt,
      ])
    );
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="tatva-payments-${new Date().toISOString().slice(0, 10)}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  }

  return NextResponse.json({ success: true, items, ledgers });
}

export async function POST(request: Request) {
  const auth = await requireAdminApi("payments:write");
  if (!auth.ok) {
    return NextResponse.json({ success: false, message: auth.message }, { status: auth.status });
  }

  const parsed = createPaymentSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, message: parsed.error.issues[0]?.message || "Invalid payment payload." },
      { status: 400 }
    );
  }

  const d = parsed.data;
  if (
    (d.status === "PAID" || d.status === "MANUALLY_VERIFIED") &&
    (!d.manualReference || !d.manualReference.trim())
  ) {
    return NextResponse.json(
      {
        success: false,
        message: "A manual bank/UTR/cheque reference is required to mark a payment as Paid or Manually Verified.",
      },
      { status: 400 }
    );
  }

  const pkg = d.packagePlanId
    ? await prisma.packagePlan.findUnique({ where: { id: d.packagePlanId } })
    : null;

  const rule = await resolveCommissionRule({
    vertical: (d.vertical as VerticalType | undefined) ?? null,
    packageTier: pkg?.tier ?? null,
  });

  const commissionCalc = computeCommissionFromRule(d.amountPaisa, rule);
  const referenceId = generateReferenceId("PAY");
  const gateway = getPaymentGatewayAdapter();
  const order = await gateway.createOrder({
    referenceId,
    amountPaisa: d.amountPaisa,
    currency: "INR",
    customerEmail: auth.admin.email,
    notes: d.notes,
  });

  const isVerified = d.status === "PAID" || d.status === "MANUALLY_VERIFIED";
  const now = new Date();

  const payment = await prisma.payment.create({
    data: {
      referenceId,
      partnerApplicationId: d.partnerApplicationId ?? null,
      partnerId: d.partnerId ?? null,
      bookingRequestId: d.bookingRequestId ?? null,
      packagePlanId: pkg?.id ?? null,
      commissionRuleId: commissionCalc.ruleId,
      appliedPackageSnapshot: pkg
        ? {
            id: pkg.id,
            slug: pkg.slug,
            name: pkg.name,
            tier: pkg.tier,
            priceInrPaisa: pkg.priceInrPaisa,
            billingCycle: pkg.billingCycle,
            isPlaceholder: pkg.isPlaceholder,
          }
        : undefined,
      appliedCommissionSnapshot: commissionCalc.appliedRuleSnapshot,
      amountPaisa: d.amountPaisa,
      currency: "INR",
      paymentType: d.paymentType,
      gatewayProvider: order.provider,
      gatewayOrderId: order.gatewayOrderId,
      manualReference: d.manualReference?.trim() || null,
      paymentMethod: d.paymentMethod?.trim() || "BANK_TRANSFER_MANUAL",
      status: d.status as PaymentStatus,
      recordedByAdminId: auth.admin.id,
      verifiedByAdminId: isVerified ? auth.admin.id : null,
      verifiedAt: isVerified ? now : null,
      paidAt: isVerified ? now : null,
      notes: d.notes ?? null,
      commissionLedgers: {
        create: {
          commissionRuleId: commissionCalc.ruleId,
          appliedRuleSnapshot: commissionCalc.appliedRuleSnapshot,
          grossAmountPaisa: d.amountPaisa,
          commissionAmountPaisa: commissionCalc.commissionAmountPaisa,
          netPartnerAmountPaisa: commissionCalc.netPartnerAmountPaisa,
          currency: "INR",
          status: isVerified ? "ACCRUED" : "ACCRUED",
        },
      },
    },
    include: {
      commissionLedgers: true,
    },
  });

  if (d.partnerApplicationId) {
    await prisma.partnerApplication.update({
      where: { id: d.partnerApplicationId },
      data: { paymentStatus: d.status as PaymentStatus },
    });
  }

  await writeAuditLog({
    actor: auth.admin,
    action: "PAYMENT_RECORDED",
    entityType: "Payment",
    entityId: payment.id,
    summary: `Recorded payment ${payment.referenceId} (${payment.status}, INR ${(payment.amountPaisa / 100).toFixed(2)})`,
    afterData: {
      referenceId: payment.referenceId,
      status: payment.status,
      amountPaisa: payment.amountPaisa,
      appliedCommissionSnapshot: commissionCalc.appliedRuleSnapshot,
    },
    ipAddress: getClientIp(request),
  });

  return NextResponse.json({ success: true, item: payment }, { status: 201 });
}
