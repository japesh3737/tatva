import { prisma, isDatabaseConfigured } from "@/lib/db";
import {
  CITIES,
  CityDefinition,
  CitySlug,
  SpaceListing,
  VerticalSlug,
  VirtualAddressCapabilities,
} from "@/lib/spaces";
import { slugToVerticalEnum, verticalEnumToSlug } from "@/lib/validation";
import type { Prisma } from "@prisma/client";

type ListingWithRelations = Prisma.WorkspaceListingGetPayload<{
  include: {
    city: true;
    virtualAddressService: true;
    meetingRooms: true;
    spaceUnits: true;
    publicMedia: true;
  };
}>;

function formatPublicPriceLabel(
  baseRate: Prisma.Decimal | null,
  currency: string,
  priceUnit: string,
  pricingLabel: string
): string {
  if (baseRate === null || baseRate === undefined) {
    return "Enquire for pricing";
  }
  const formatted = Number(baseRate).toLocaleString("en-IN");
  const symbol = currency === "INR" ? "₹" : `${currency} `;
  return `${symbol}${formatted} / ${priceUnit.replace(/_/g, " ").toLowerCase()}` || pricingLabel;
}

function mapDbListingToPublic(row: ListingWithRelations): SpaceListing {
  const verticalSlug = verticalEnumToSlug(row.vertical) as VerticalSlug;
  const va = row.virtualAddressService;

  const virtualAddressCapabilities: VirtualAddressCapabilities | undefined = va
    ? {
        mailingAddressAvailable: va.mailingAvailable,
        mailingAddressConfirmedByProvider: va.mailingConfirmed,
        mailingNotes: va.mailingNotes ?? undefined,
        registeredOfficeAvailable: va.registeredOfficeAvailable,
        registeredOfficeConfirmedByProvider: va.registeredOfficeConfirmed,
        registeredOfficeNotes: va.registeredOfficeNotes ?? undefined,
        gstRegistrationAvailable: va.gstUseAvailable,
        gstConfirmedByProvider: va.gstUseConfirmed,
        gstNotes: va.gstUseNotes ?? undefined,
        mailHandlingRules: va.mailHandlingRules ?? undefined,
        operatingHours: va.operatingHours ?? undefined,
        collectionHours: va.collectionHours ?? undefined,
      }
    : undefined;

  const publicImages = row.publicMedia
    .slice()
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((m) => m.storageKey);

  return {
    slug: row.slug,
    name: row.title,
    vertical: verticalSlug,
    city: row.city.slug as CitySlug,
    cityName: row.city.name,
    microMarket: row.microMarket,
    addressLine: row.addressLine,
    summary: row.summary,
    pricingNote: formatPublicPriceLabel(
      row.baseRate,
      row.currency,
      row.priceUnit,
      row.pricingLabel
    ),
    capacityLabel: row.capacityLabel,
    availabilityLabel: row.availabilityLabel,
    featured: row.featured,
    isPricePlaceholder: row.baseRate === null,
    highlights: Array.isArray(row.highlights) ? (row.highlights as string[]) : [],
    amenities: Array.isArray(row.amenities) ? (row.amenities as string[]) : [],
    specs:
      typeof row.specs === "object" && row.specs !== null
        ? (row.specs as Record<string, string>)
        : {},
    images: publicImages,
    virtualAddressCapabilities,
  };
}

/**
 * Reusable public-access guard:
 * ONLY listings with status PUBLISHED (not paused, not deleted, not expired)
 * may ever be returned by public queries.
 */
export function buildPublishedListingWhere(
  extra?: Prisma.WorkspaceListingWhereInput
): Prisma.WorkspaceListingWhereInput {
  const now = new Date();
  return {
    status: "PUBLISHED",
    deletedAt: null,
    OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
    city: { isActive: true },
    ...extra,
  };
}

export async function getPublishedSpaces(filters?: {
  vertical?: VerticalSlug;
  citySlug?: string;
  featuredOnly?: boolean;
}): Promise<SpaceListing[]> {
  if (!isDatabaseConfigured()) {
    return [];
  }

  try {
    const rows = await prisma.workspaceListing.findMany({
      where: buildPublishedListingWhere({
        ...(filters?.vertical ? { vertical: slugToVerticalEnum(filters.vertical) } : {}),
        ...(filters?.citySlug ? { city: { slug: filters.citySlug, isActive: true } } : {}),
        ...(filters?.featuredOnly ? { featured: true } : {}),
      }),
      include: {
        city: true,
        virtualAddressService: true,
        meetingRooms: true,
        spaceUnits: true,
        publicMedia: true,
      },
      orderBy: [{ featured: "desc" }, { publishedAt: "desc" }, { createdAt: "desc" }],
    });

    return rows.map(mapDbListingToPublic);
  } catch (err) {
    console.warn("DB unavailable for getPublishedSpaces:", err);
    return [];
  }
}

export async function getPublishedSpaceBySlug(slug: string): Promise<SpaceListing | null> {
  if (!isDatabaseConfigured()) {
    return null;
  }

  try {
    const row = await prisma.workspaceListing.findFirst({
      where: buildPublishedListingWhere({ slug }),
      include: {
        city: true,
        virtualAddressService: true,
        meetingRooms: true,
        spaceUnits: true,
        publicMedia: true,
      },
    });
    return row ? mapDbListingToPublic(row) : null;
  } catch (err) {
    console.warn("DB unavailable for getPublishedSpaceBySlug:", err);
    return null;
  }
}

export async function getActiveCities(): Promise<CityDefinition[]> {
  if (!isDatabaseConfigured()) {
    return CITIES;
  }

  try {
    const cities = await prisma.city.findMany({
      where: { isActive: true },
      include: {
        localities: {
          where: { isActive: true },
          orderBy: { sortOrder: "asc" },
        },
      },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    });

    if (cities.length === 0) return CITIES;

    return cities.map((c) => ({
      slug: c.slug as CitySlug,
      name: c.name,
      state: c.state,
      country: c.country,
      regionLabel: c.regionLabel,
      tagline: c.tagline,
      description: c.description,
      microMarkets: c.localities.map((l) => l.name),
      heroImage: c.heroImage,
      isPlaceholder: c.isPlaceholder,
      isLaunchCity: c.isLaunchCity,
    }));
  } catch (err) {
    console.warn("DB unavailable for getActiveCities:", err);
    return CITIES;
  }
}

export async function getActiveCityBySlug(slug: string): Promise<CityDefinition | null> {
  const cities = await getActiveCities();
  return cities.find((c) => c.slug === slug) ?? null;
}

export async function getLegalDocumentBySlug(slug: string) {
  if (!isDatabaseConfigured()) return null;
  try {
    return await prisma.legalDocument.findUnique({ where: { slug } });
  } catch {
    return null;
  }
}
