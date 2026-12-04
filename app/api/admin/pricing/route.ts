import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAdminApi, writeAuditLog } from "@/lib/auth";
import { getClientIp } from "@/lib/security";

const packagePatchSchema = z.object({
  kind: z.literal("package"),
  id: z.string().min(1),
  name: z.string().trim().min(2).max(120).optional(),
  billingCycle: z.enum(["MONTHLY", "ANNUAL", "ONE_TIME", "CUSTOM"]).optional(),
  fee: z.union([z.number().nonnegative(), z.string()]).nullable().optional(),
  currency: z.string().trim().max(10).optional(),
  taxTreatment: z.string().trim().max(120).nullable().optional(),
  registrationFee: z.boolean().optional(),
  visibility: z.enum(["PUBLIC", "INTERNAL_ONLY", "INVITE_ONLY"]).optional(),
  displayOrder: z.number().int().min(0).max(1000).optional(),
  listingLimit: z.number().int().min(0).max(500).optional(),
  featuredSlots: z.number().int().min(0).max(100).optional(),
  description: z.string().max(1000).optional(),
  eligibilityWording: z.string().max(500).nullable().optional(),
  benefits: z.array(z.string()).optional(),
  isActive: z.boolean().optional(),
  isPlaceholder: z.boolean().optional(),
});

const commissionCreateSchema = z.object({
  kind: z.literal("commission_create"),
  name: z.string().trim().min(2).max(160),
  vertical: z
    .enum([
      "VIRTUAL_ADDRESS",
      "COWORKING",
      "MEETING_ROOM",
      "PRIVATE_OFFICE",
      "INTERIOR_DESIGN",
    ])
    .nullable()
    .optional(),
  partnerId: z.string().nullable().optional(),
  packageTier: z.enum(["FOUNDING", "STANDARD", "PREMIUM"]).nullable().optional(),
  packagePlanId: z.string().nullable().optional(),
  cityId: z.string().nullable().optional(),
  transactionType: z.string().max(60).nullable().optional(),
  basis: z.enum(["GROSS", "NET", "OTHER"]).optional().default("GROSS"),
  rateType: z.enum(["PERCENTAGE", "FIXED"]),
  value: z.union([z.number().nonnegative(), z.string()]),
  currency: z.string().trim().max(10).optional().default("INR"),
  minCommission: z.union([z.number().nonnegative(), z.string()]).nullable().optional(),
  priority: z.number().int().min(1).max(1000).optional().default(50),
  isPlaceholder: z.boolean().optional().default(false),
  notes: z.string().max(1000).optional(),
});

const commissionPatchSchema = z.object({
  kind: z.literal("commission_update"),
  id: z.string().min(1),
  name: z.string().trim().min(2).max(160).optional(),
  basis: z.enum(["GROSS", "NET", "OTHER"]).optional(),
  rateType: z.enum(["PERCENTAGE", "FIXED"]).optional(),
  value: z.union([z.number().nonnegative(), z.string()]).optional(),
  minCommission: z.union([z.number().nonnegative(), z.string()]).nullable().optional(),
  priority: z.number().int().min(1).max(1000).optional(),
  isActive: z.boolean().optional(),
  isPlaceholder: z.boolean().optional(),
  notes: z.string().max(1000).nullable().optional(),
});

export async function GET() {
  const auth = await requireAdminApi("pricing:read");
  if (!auth.ok) {
    return NextResponse.json({ success: false, message: auth.message }, { status: auth.status });
  }

  const [packages, commissionRules] = await Promise.all([
    prisma.packagePlan.findMany({
      include: {
        versions: { orderBy: { versionNumber: "desc" }, take: 5 },
      },
      orderBy: [{ displayOrder: "asc" }, { createdAt: "asc" }],
    }),
    prisma.commissionRule.findMany({
      include: { city: { select: { id: true, name: true } } },
      orderBy: [{ priority: "asc" }, { createdAt: "asc" }],
    }),
  ]);

  return NextResponse.json({ success: true, packages, commissionRules });
}

export async function PATCH(request: Request) {
  const auth = await requireAdminApi("pricing:write");
  if (!auth.ok) {
    return NextResponse.json({ success: false, message: auth.message }, { status: auth.status });
  }

  const body = await request.json();
  if (body?.kind === "package") {
    const parsed = packagePatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: parsed.error.issues[0]?.message || "Invalid package update." },
        { status: 400 }
      );
    }
    const d = parsed.data;
    const existing = await prisma.packagePlan.findUnique({ where: { id: d.id } });
    if (!existing) {
      return NextResponse.json({ success: false, message: "Package not found." }, { status: 404 });
    }

    const nextFee =
      d.fee === undefined
        ? undefined
        : d.fee === null || String(d.fee).trim() === ""
        ? null
        : String(Number(d.fee).toFixed(2));

    const nextVersion = existing.currentVersion + 1;

    const updated = await prisma.packagePlan.update({
      where: { id: d.id },
      data: {
        ...(d.name !== undefined ? { name: d.name } : {}),
        ...(d.billingCycle !== undefined ? { billingCycle: d.billingCycle } : {}),
        ...(nextFee !== undefined ? { fee: nextFee } : {}),
        ...(d.currency !== undefined ? { currency: d.currency } : {}),
        ...(d.taxTreatment !== undefined ? { taxTreatment: d.taxTreatment } : {}),
        ...(d.registrationFee !== undefined ? { registrationFee: d.registrationFee } : {}),
        ...(d.visibility !== undefined ? { visibility: d.visibility } : {}),
        ...(d.displayOrder !== undefined ? { displayOrder: d.displayOrder } : {}),
        ...(d.listingLimit !== undefined ? { listingLimit: d.listingLimit } : {}),
        ...(d.featuredSlots !== undefined ? { featuredSlots: d.featuredSlots } : {}),
        ...(d.description !== undefined ? { description: d.description } : {}),
        ...(d.eligibilityWording !== undefined
          ? { eligibilityWording: d.eligibilityWording }
          : {}),
        ...(d.benefits !== undefined ? { benefits: d.benefits } : {}),
        ...(d.isActive !== undefined ? { isActive: d.isActive } : {}),
        ...(d.isPlaceholder !== undefined ? { isPlaceholder: d.isPlaceholder } : {}),
        currentVersion: nextVersion,
      },
    });

    // Preserve version history on every package change
    await prisma.partnerPackageVersion.create({
      data: {
        packagePlanId: updated.id,
        versionNumber: nextVersion,
        name: updated.name,
        fee: updated.fee,
        currency: updated.currency,
        taxTreatment: updated.taxTreatment,
        benefits: updated.benefits ?? [],
        snapshot: updated,
        changedBy: auth.admin.email,
      },
    });

    await writeAuditLog({
      actor: auth.admin,
      action: "PACKAGE_UPDATED",
      entityType: "PackagePlan",
      entityId: existing.id,
      summary: `Updated package ${updated.name} v${nextVersion} (fee=${updated.fee ?? "null"}, active=${updated.isActive})`,
      beforeData: existing,
      afterData: updated,
      ipAddress: getClientIp(request),
    });
    return NextResponse.json({ success: true, item: updated });
  }

  if (body?.kind === "commission_create") {
    const parsed = commissionCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: parsed.error.issues[0]?.message || "Invalid rule." },
        { status: 400 }
      );
    }
    const d = parsed.data;
    const created = await prisma.commissionRule.create({
      data: {
        name: d.name,
        vertical: d.vertical ?? null,
        partnerId: d.partnerId ?? null,
        packageTier: d.packageTier ?? null,
        packagePlanId: d.packagePlanId ?? null,
        cityId: d.cityId ?? null,
        transactionType: d.transactionType ?? null,
        basis: d.basis,
        rateType: d.rateType,
        value: String(Number(d.value).toFixed(4)),
        currency: d.currency,
        minCommission:
          d.minCommission !== null &&
          d.minCommission !== undefined &&
          String(d.minCommission).trim() !== ""
            ? String(Number(d.minCommission).toFixed(2))
            : null,
        priority: d.priority,
        isActive: true,
        isPlaceholder: d.isPlaceholder,
        notes: d.notes ?? null,
      },
    });
    await writeAuditLog({
      actor: auth.admin,
      action: "COMMISSION_RULE_CREATED",
      entityType: "CommissionRule",
      entityId: created.id,
      summary: `Created commission rule "${created.name}" (${created.rateType} ${created.value})`,
      afterData: created,
      ipAddress: getClientIp(request),
    });
    return NextResponse.json({ success: true, item: created }, { status: 201 });
  }

  if (body?.kind === "commission_update") {
    const parsed = commissionPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: parsed.error.issues[0]?.message || "Invalid rule update." },
        { status: 400 }
      );
    }
    const d = parsed.data;
    const existing = await prisma.commissionRule.findUnique({ where: { id: d.id } });
    if (!existing) {
      return NextResponse.json({ success: false, message: "Rule not found." }, { status: 404 });
    }
    const updated = await prisma.commissionRule.update({
      where: { id: d.id },
      data: {
        ...(d.name !== undefined ? { name: d.name } : {}),
        ...(d.basis !== undefined ? { basis: d.basis } : {}),
        ...(d.rateType !== undefined ? { rateType: d.rateType } : {}),
        ...(d.value !== undefined ? { value: String(Number(d.value).toFixed(4)) } : {}),
        ...(d.minCommission !== undefined
          ? {
              minCommission:
                d.minCommission !== null && String(d.minCommission).trim() !== ""
                  ? String(Number(d.minCommission).toFixed(2))
                  : null,
            }
          : {}),
        ...(d.priority !== undefined ? { priority: d.priority } : {}),
        ...(d.isActive !== undefined ? { isActive: d.isActive } : {}),
        ...(d.isPlaceholder !== undefined ? { isPlaceholder: d.isPlaceholder } : {}),
        ...(d.notes !== undefined ? { notes: d.notes } : {}),
      },
    });
    await writeAuditLog({
      actor: auth.admin,
      action: "COMMISSION_RULE_UPDATED",
      entityType: "CommissionRule",
      entityId: existing.id,
      summary: `Updated commission rule "${updated.name}"`,
      beforeData: existing,
      afterData: updated,
      ipAddress: getClientIp(request),
    });
    return NextResponse.json({ success: true, item: updated });
  }

  return NextResponse.json(
    { success: false, message: "Unknown pricing action kind." },
    { status: 400 }
  );
}
