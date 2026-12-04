import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAdminApi, writeAuditLog } from "@/lib/auth";
import { getClientIp } from "@/lib/security";

const createPromoSchema = z.object({
  title: z.string().trim().min(2).max(160),
  code: z.string().trim().max(40).optional(),
  promoType: z.enum(["FEATURED_PLACEMENT", "DISCOUNT", "LAUNCH_OFFER"]).default("FEATURED_PLACEMENT"),
  placementSlot: z.enum(["HOMEPAGE_FEATURED", "VERTICAL_TOP", "CITY_TOP"]).default("HOMEPAGE_FEATURED"),
  listingId: z.string().nullable().optional(),
  cityId: z.string().nullable().optional(),
  packagePlanId: z.string().nullable().optional(),
  discountPercent: z.number().int().min(0).max(100).nullable().optional(),
  endsAt: z.string().nullable().optional(),
  isPlaceholder: z.boolean().optional().default(true),
  notes: z.string().max(1000).optional(),
});

const patchPromoSchema = z.object({
  id: z.string().min(1),
  isActive: z.boolean().optional(),
  isPlaceholder: z.boolean().optional(),
  endsAt: z.string().nullable().optional(),
});

export async function GET() {
  const auth = await requireAdminApi("promotions:read");
  if (!auth.ok) {
    return NextResponse.json({ success: false, message: auth.message }, { status: auth.status });
  }

  const items = await prisma.promotion.findMany({
    include: {
      listing: { select: { id: true, title: true, slug: true, featured: true } },
      city: { select: { id: true, name: true } },
      packagePlan: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ success: true, items });
}

export async function POST(request: Request) {
  const auth = await requireAdminApi("promotions:write");
  if (!auth.ok) {
    return NextResponse.json({ success: false, message: auth.message }, { status: auth.status });
  }

  const parsed = createPromoSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, message: parsed.error.issues[0]?.message || "Invalid promotion." },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const created = await prisma.promotion.create({
    data: {
      title: d.title,
      code: d.code?.trim() || null,
      promoType: d.promoType,
      placementSlot: d.placementSlot,
      listingId: d.listingId ?? null,
      cityId: d.cityId ?? null,
      packagePlanId: d.packagePlanId ?? null,
      discountPercent: d.discountPercent ?? null,
      endsAt: d.endsAt ? new Date(d.endsAt) : null,
      isActive: true,
      isPlaceholder: d.isPlaceholder,
      notes: d.notes ?? null,
    },
  });

  if (d.listingId && d.promoType === "FEATURED_PLACEMENT") {
    await prisma.workspaceListing.update({
      where: { id: d.listingId },
      data: { featured: true, featuredUntil: d.endsAt ? new Date(d.endsAt) : null },
    });
  }

  await writeAuditLog({
    actor: auth.admin,
    action: "PROMOTION_CREATED",
    entityType: "Promotion",
    entityId: created.id,
    summary: `Created promotion "${created.title}" (${created.promoType})`,
    afterData: created,
    ipAddress: getClientIp(request),
  });

  return NextResponse.json({ success: true, item: created }, { status: 201 });
}

export async function PATCH(request: Request) {
  const auth = await requireAdminApi("promotions:write");
  if (!auth.ok) {
    return NextResponse.json({ success: false, message: auth.message }, { status: auth.status });
  }

  const parsed = patchPromoSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ success: false, message: "Invalid promotion update." }, { status: 400 });
  }

  const d = parsed.data;
  const existing = await prisma.promotion.findUnique({ where: { id: d.id } });
  if (!existing) {
    return NextResponse.json({ success: false, message: "Promotion not found." }, { status: 404 });
  }

  const updated = await prisma.promotion.update({
    where: { id: d.id },
    data: {
      ...(d.isActive !== undefined ? { isActive: d.isActive } : {}),
      ...(d.isPlaceholder !== undefined ? { isPlaceholder: d.isPlaceholder } : {}),
      ...(d.endsAt !== undefined ? { endsAt: d.endsAt ? new Date(d.endsAt) : null } : {}),
    },
  });

  await writeAuditLog({
    actor: auth.admin,
    action: "PROMOTION_UPDATED",
    entityType: "Promotion",
    entityId: existing.id,
    summary: `Updated promotion "${existing.title}" (isActive=${updated.isActive})`,
    beforeData: existing,
    afterData: updated,
    ipAddress: getClientIp(request),
  });

  return NextResponse.json({ success: true, item: updated });
}
