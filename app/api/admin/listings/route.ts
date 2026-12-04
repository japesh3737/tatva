import { NextResponse } from "next/server";
import { z } from "zod";
import type { ListingStatus, VerticalType } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireAdminApi, writeAuditLog } from "@/lib/auth";
import { getClientIp } from "@/lib/security";

const createListingSchema = z.object({
  slug: z.string().trim().min(3).max(140),
  title: z.string().trim().min(3).max(200),
  cityId: z.string().min(1),
  localityId: z.string().nullable().optional(),
  partnerId: z.string().nullable().optional(),
  vertical: z.enum(["VIRTUAL_ADDRESS", "COWORKING", "MEETING_ROOM", "PRIVATE_OFFICE"]),
  microMarket: z.string().trim().min(2).max(120),
  addressLine: z.string().trim().min(5).max(300),
  summary: z.string().trim().min(10).max(2000),
  pricingLabel: z.string().trim().max(120).optional().default("Enquire for pricing"),
  baseRate: z.union([z.number().nonnegative(), z.string()]).nullable().optional(),
  currency: z.string().trim().max(10).optional().default("INR"),
  priceUnit: z.string().trim().max(40).optional().default("CUSTOM_QUOTE"),
  capacityLabel: z.string().trim().min(2).max(160),
  availabilityLabel: z.string().trim().min(2).max(160),
  featured: z.boolean().optional().default(false),
  highlights: z.array(z.string()).optional().default([]),
  amenities: z.array(z.string()).optional().default([]),
  publicImages: z.array(z.string()).optional().default([]),
  virtualAddressService: z
    .object({
      mailingAvailable: z.boolean().default(false),
      mailingConfirmed: z.boolean().default(false),
      mailingNotes: z.string().optional(),
      registeredOfficeAvailable: z.boolean().default(false),
      registeredOfficeConfirmed: z.boolean().default(false),
      registeredOfficeNotes: z.string().optional(),
      gstUseAvailable: z.boolean().default(false),
      gstUseConfirmed: z.boolean().default(false),
      gstUseNotes: z.string().optional(),
      mailHandlingRules: z.string().optional(),
      operatingHours: z.string().optional(),
      collectionHours: z.string().optional(),
    })
    .optional(),
});

export async function GET(request: Request) {
  const auth = await requireAdminApi("listings:read");
  if (!auth.ok) {
    return NextResponse.json({ success: false, message: auth.message }, { status: auth.status });
  }

  const url = new URL(request.url);
  const status = url.searchParams.get("status")?.trim() || "";
  const vertical = url.searchParams.get("vertical")?.trim() || "";
  const q = url.searchParams.get("q")?.trim() || "";

  const [items, cities, partners] = await Promise.all([
    prisma.workspaceListing.findMany({
      where: {
        deletedAt: null,
        ...(status ? { status: status as ListingStatus } : {}),
        ...(vertical ? { vertical: vertical as VerticalType } : {}),
        ...(q
          ? {
              OR: [
                { title: { contains: q, mode: "insensitive" } },
                { slug: { contains: q, mode: "insensitive" } },
                { microMarket: { contains: q, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      include: {
        city: { select: { id: true, slug: true, name: true } },
        partner: { select: { id: true, code: true, organizationName: true } },
        virtualAddressService: true,
        meetingRooms: true,
        spaceUnits: true,
        publicMedia: { orderBy: { sortOrder: "asc" } },
      },
      orderBy: [{ featured: "desc" }, { updatedAt: "desc" }],
    }),
    prisma.city.findMany({
      include: { localities: { orderBy: { sortOrder: "asc" } } },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.partner.findMany({
      select: { id: true, code: true, organizationName: true, status: true },
      orderBy: { organizationName: "asc" },
    }),
  ]);

  return NextResponse.json({ success: true, items, cities, partners });
}

export async function POST(request: Request) {
  const auth = await requireAdminApi("listings:write");
  if (!auth.ok) {
    return NextResponse.json({ success: false, message: auth.message }, { status: auth.status });
  }

  const parsed = createListingSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, message: parsed.error.issues[0]?.message || "Invalid listing payload." },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const cleanSlug = data.slug
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");

  const now = new Date();
  const baseRateDecimal =
    data.baseRate !== null && data.baseRate !== undefined && String(data.baseRate).trim() !== ""
      ? String(Number(data.baseRate).toFixed(2))
      : null;

  const property = await prisma.property.create({
    data: {
      partnerId: data.partnerId ?? null,
      cityId: data.cityId,
      localityId: data.localityId ?? null,
      name: data.title,
      slug: `${cleanSlug}-prop-${Date.now().toString().slice(-4)}`,
      addressLine: data.addressLine,
      workspaceType: data.vertical,
      description: data.summary,
      highlights: data.highlights,
      amenities: data.amenities,
      status: "DRAFT",
      statusChangedAt: now,
      lastUpdatedAt: now,
      featured: data.featured,
    },
  });

  const imagesToCreate =
    data.publicImages.length > 0
      ? data.publicImages
      : ["/project-photos/turnkey/WhatsApp Image 2026-09-24 at 8.26.16 PM.jpeg"];

  const created = await prisma.workspaceListing.create({
    data: {
      slug: cleanSlug,
      title: data.title,
      propertyId: property.id,
      cityId: data.cityId,
      localityId: data.localityId ?? null,
      partnerId: data.partnerId ?? null,
      vertical: data.vertical,
      microMarket: data.microMarket,
      addressLine: data.addressLine,
      summary: data.summary,
      pricingLabel: data.pricingLabel,
      baseRate: baseRateDecimal,
      currency: data.currency,
      priceUnit: data.priceUnit,
      capacityLabel: data.capacityLabel,
      availabilityLabel: data.availabilityLabel,
      featured: data.featured,
      highlights: data.highlights,
      amenities: data.amenities,
      status: "DRAFT",
      statusChangedAt: now,
      lastUpdatedAt: now,
      publicMedia: {
        create: imagesToCreate.map((key, idx) => ({
          propertyId: property.id,
          kind: "LISTING_PHOTO",
          storageKey: key,
          sortOrder: idx,
        })),
      },
      ...(data.vertical === "VIRTUAL_ADDRESS" && data.virtualAddressService
        ? {
            virtualAddressService: {
              create: {
                propertyId: property.id,
                ...data.virtualAddressService,
                mailingConfirmedBy: data.virtualAddressService.mailingConfirmed
                  ? auth.admin.email
                  : null,
                mailingConfirmedAt: data.virtualAddressService.mailingConfirmed ? now : null,
                registeredOfficeConfirmedBy: data.virtualAddressService.registeredOfficeConfirmed
                  ? auth.admin.email
                  : null,
                registeredOfficeConfirmedAt: data.virtualAddressService.registeredOfficeConfirmed
                  ? now
                  : null,
                gstUseConfirmedBy: data.virtualAddressService.gstUseConfirmed
                  ? auth.admin.email
                  : null,
                gstUseConfirmedAt: data.virtualAddressService.gstUseConfirmed ? now : null,
              },
            },
          }
        : {}),
    },
    include: {
      city: { select: { id: true, slug: true, name: true } },
      partner: { select: { id: true, code: true, organizationName: true } },
      virtualAddressService: true,
      publicMedia: true,
    },
  });

  await writeAuditLog({
    actor: auth.admin,
    action: "LISTING_CREATED",
    entityType: "WorkspaceListing",
    entityId: created.id,
    summary: `Created listing "${created.title}" (${created.vertical}) in DRAFT`,
    afterData: { slug: created.slug, vertical: created.vertical, status: created.status },
    ipAddress: getClientIp(request),
  });

  return NextResponse.json({ success: true, item: created }, { status: 201 });
}
