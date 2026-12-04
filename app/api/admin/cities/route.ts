import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAdminApi, writeAuditLog } from "@/lib/auth";
import { getClientIp } from "@/lib/security";

const cityPatchSchema = z.object({
  id: z.string().min(1),
  isActive: z.boolean().optional(),
  isLaunchCity: z.boolean().optional(),
  isPlaceholder: z.boolean().optional(),
  tagline: z.string().max(240).optional(),
  newLocalityName: z.string().trim().min(2).max(120).optional(),
});

const cityCreateSchema = z.object({
  slug: z.string().trim().min(2).max(80),
  name: z.string().trim().min(2).max(100),
  state: z.string().trim().min(2).max(100),
  country: z.string().trim().max(100).optional().default("India"),
  regionLabel: z.string().trim().min(2).max(120),
  tagline: z.string().trim().min(2).max(200),
  description: z.string().trim().min(10).max(1000),
  heroImage: z.string().trim().optional(),
  isLaunchCity: z.boolean().optional().default(true),
  isPlaceholder: z.boolean().optional().default(false),
});

export async function GET() {
  const auth = await requireAdminApi("listings:read");
  if (!auth.ok) {
    return NextResponse.json({ success: false, message: auth.message }, { status: auth.status });
  }

  const cities = await prisma.city.findMany({
    include: {
      localities: { orderBy: { sortOrder: "asc" } },
      _count: { select: { listings: true } },
    },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });
  return NextResponse.json({ success: true, items: cities });
}

export async function POST(request: Request) {
  const auth = await requireAdminApi("listings:publish");
  if (!auth.ok) {
    return NextResponse.json({ success: false, message: auth.message }, { status: auth.status });
  }

  const parsed = cityCreateSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, message: parsed.error.issues[0]?.message || "Invalid city." },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const slug = d.slug.toLowerCase().replace(/[^a-z0-9-]+/g, "-");
  const created = await prisma.city.create({
    data: {
      slug,
      name: d.name,
      state: d.state,
      country: d.country,
      regionLabel: d.regionLabel,
      tagline: d.tagline,
      description: d.description,
      heroImage:
        d.heroImage || "/project-photos/turnkey/WhatsApp Image 2026-09-24 at 8.26.16 PM.jpeg",
      isActive: true,
      isLaunchCity: d.isLaunchCity,
      isPlaceholder: d.isPlaceholder,
    },
  });

  await writeAuditLog({
    actor: auth.admin,
    action: "CITY_CREATED",
    entityType: "City",
    entityId: created.id,
    summary: `Created city ${created.name}, ${created.state} (${created.slug})`,
    afterData: created,
    ipAddress: getClientIp(request),
  });

  return NextResponse.json({ success: true, item: created }, { status: 201 });
}

export async function PATCH(request: Request) {
  const auth = await requireAdminApi("listings:publish");
  if (!auth.ok) {
    return NextResponse.json({ success: false, message: auth.message }, { status: auth.status });
  }

  const parsed = cityPatchSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, message: parsed.error.issues[0]?.message || "Invalid city update." },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const existing = await prisma.city.findUnique({ where: { id: d.id } });
  if (!existing) {
    return NextResponse.json({ success: false, message: "City not found." }, { status: 404 });
  }

  if (d.newLocalityName) {
    const locSlug = d.newLocalityName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    await prisma.locality.upsert({
      where: { cityId_slug: { cityId: existing.id, slug: locSlug } },
      update: { isActive: true },
      create: { cityId: existing.id, slug: locSlug, name: d.newLocalityName, isActive: true },
    });
  }

  const updated = await prisma.city.update({
    where: { id: d.id },
    data: {
      ...(d.isActive !== undefined ? { isActive: d.isActive } : {}),
      ...(d.isLaunchCity !== undefined ? { isLaunchCity: d.isLaunchCity } : {}),
      ...(d.isPlaceholder !== undefined ? { isPlaceholder: d.isPlaceholder } : {}),
      ...(d.tagline !== undefined ? { tagline: d.tagline } : {}),
    },
    include: { localities: { orderBy: { sortOrder: "asc" } } },
  });

  await writeAuditLog({
    actor: auth.admin,
    action: "CITY_UPDATED",
    entityType: "City",
    entityId: existing.id,
    summary: `Updated city ${existing.name}`,
    beforeData: {
      isActive: existing.isActive,
      isLaunchCity: existing.isLaunchCity,
      isPlaceholder: existing.isPlaceholder,
    },
    afterData: {
      isActive: updated.isActive,
      isLaunchCity: updated.isLaunchCity,
      isPlaceholder: updated.isPlaceholder,
      addedLocality: d.newLocalityName ?? null,
    },
    ipAddress: getClientIp(request),
  });

  return NextResponse.json({ success: true, item: updated });
}
