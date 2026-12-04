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
  priceInrPaisa: z.number().int().nonnegative().nullable().optional(),
  listingLimit: z.number().int().min(0).max(500).optional(),
  featuredSlots: z.number().int().min(0).max(100).optional(),
  description: z.string().max(1000).optional(),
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
  packageTier: z.enum(["FOUNDING", "STANDARD", "PREMIUM"]).nullable().optional(),
  cityId: z.string().nullable().optional(),
  rateType: z.enum(["PERCENTAGE", "FLAT_INR"]),
  rateBasisPoints: z.number().int().min(0).max(10000).nullable().optional(),
  flatAmountPaisa: z.number().int().nonnegative().nullable().optional(),
  minCommissionPaisa: z.number().int().nonnegative().nullable().optional(),
  priority: z.number().int().min(1).max(1000).optional().default(50),
  isPlaceholder: z.boolean().optional().default(false),
  notes: z.string().max(1000).optional(),
});

const commissionPatchSchema = z.object({
  kind: z.literal("commission_update"),
  id: z.string().min(1),
  name: z.string().trim().min(2).max(160).optional(),
  rateType: z.enum(["PERCENTAGE", "FLAT_INR"]).optional(),
  rateBasisPoints: z.number().int().min(0).max(10000).nullable().optional(),
  flatAmountPaisa: z.number().int().nonnegative().nullable().optional(),
  minCommissionPaisa: z.number().int().nonnegative().nullable().optional(),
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
    prisma.packagePlan.findMany({ orderBy: { createdAt: "asc" } }),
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
    const updated = await prisma.packagePlan.update({
      where: { id: d.id },
      data: {
        ...(d.name !== undefined ? { name: d.name } : {}),
        ...(d.billingCycle !== undefined ? { billingCycle: d.billingCycle } : {}),
        ...(d.priceInrPaisa !== undefined ? { priceInrPaisa: d.priceInrPaisa } : {}),
        ...(d.listingLimit !== undefined ? { listingLimit: d.listingLimit } : {}),
        ...(d.featuredSlots !== undefined ? { featuredSlots: d.featuredSlots } : {}),
        ...(d.description !== undefined ? { description: d.description } : {}),
        ...(d.benefits !== undefined ? { benefits: d.benefits } : {}),
        ...(d.isActive !== undefined ? { isActive: d.isActive } : {}),
        ...(d.isPlaceholder !== undefined ? { isPlaceholder: d.isPlaceholder } : {}),
      },
    });
    await writeAuditLog({
      actor: auth.admin,
      action: "PACKAGE_UPDATED",
      entityType: "PackagePlan",
      entityId: existing.id,
      summary: `Updated package ${updated.name} (priceInrPaisa=${updated.priceInrPaisa}, placeholder=${updated.isPlaceholder})`,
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
        packageTier: d.packageTier ?? null,
        cityId: d.cityId ?? null,
        rateType: d.rateType,
        rateBasisPoints: d.rateBasisPoints ?? null,
        flatAmountPaisa: d.flatAmountPaisa ?? null,
        minCommissionPaisa: d.minCommissionPaisa ?? null,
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
      summary: `Created commission rule "${created.name}"`,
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
        ...(d.rateType !== undefined ? { rateType: d.rateType } : {}),
        ...(d.rateBasisPoints !== undefined ? { rateBasisPoints: d.rateBasisPoints } : {}),
        ...(d.flatAmountPaisa !== undefined ? { flatAmountPaisa: d.flatAmountPaisa } : {}),
        ...(d.minCommissionPaisa !== undefined
          ? { minCommissionPaisa: d.minCommissionPaisa }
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

  return NextResponse.json({ success: false, message: "Unknown pricing action kind." }, { status: 400 });
}
