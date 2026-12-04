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
  priority: z.number().int().min(1).max(1000).optional().default(100),
  propertyId: z.string().nullable().optional(),
  listingId: z.string().nullable().optional(),
  cityId: z.string().nullable().optional(),
  packagePlanId: z.string().nullable().optional(),
  discountPercent: z.union([z.number().min(0).max(100), z.string()]).nullable().optional(),
  discountFlat: z.union([z.number().nonnegative(), z.string()]).nullable().optional(),
  endsAt: z.string().nullable().optional(),
  isPlaceholder: z.boolean().optional().default(false),
  notes: z.string().max(1000).optional(),
});

const patchPromoSchema = z.object({
  id: z.string().min(1),
  isActive: z.boolean().optional(),
  status: z.enum(["ACTIVE", "PAUSED", "ENDED"]).optional(),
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
    orderBy: [{ priority: "asc" }, { createdAt: "desc" }],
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
      priority: d.priority,
      propertyId: d.propertyId ?? null,
      listingId: d.listingId ?? null,
      cityId: d.cityId ?? null,
      packagePlanId: d.packagePlanId ?? null,
      discountPercent:
        d.discountPercent !== null &&
        d.discountPercent !== undefined &&
        String(d.discountPercent).trim() !== ""
          ? String(Number(d.discountPercent).toFixed(2))
          : null,
      discountFlat:
        d.discountFlat !== null &&
        d.discountFlat !== undefined &&
        String(d.discountFlat).trim() !== ""
          ? String(Number(d.discountFlat).toFixed(2))
          : null,
      endsAt: d.endsAt ? new Date(d.endsAt) : null,
      status: "ACTIVE",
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

  const nextActive = d.isActive ?? existing.isActive;
  const nextStatus = d.status ?? (nextActive ? "ACTIVE" : "PAUSED");

  const updated = await prisma.promotion.update({
    where: { id: d.id },
    data: {
      isActive: nextActive,
      status: nextStatus,
      ...(d.isPlaceholder !== undefined ? { isPlaceholder: d.isPlaceholder } : {}),
      ...(d.endsAt !== undefined ? { endsAt: d.endsAt ? new Date(d.endsAt) : null } : {}),
    },
  });

  await writeAuditLog({
    actor: auth.admin,
    action: "PROMOTION_UPDATED",
    entityType: "Promotion",
    entityId: existing.id,
    summary: `Updated promotion "${existing.title}" (status=${updated.status})`,
    beforeData: existing,
    afterData: updated,
    ipAddress: getClientIp(request),
  });

  return NextResponse.json({ success: true, item: updated });
}
