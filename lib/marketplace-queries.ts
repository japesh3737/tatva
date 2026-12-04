import { prisma, isDatabaseConfigured } from "@/lib/db";
import {
  ALL_SPACES,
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
  };
}>;

function mapDbListingToPublic(row: ListingWithRelations): SpaceListing {
  const verticalSlug = verticalEnumToSlug(row.vertical) as VerticalSlug;
  const va = row.virtualAddressService;

  const virtualAddressCapabilities: VirtualAddressCapabilities | undefined = va
    ? {
        mailingAddressAvailable: va.mailingAddressAvailable,
        mailingAddressConfirmedByProvider: va.mailingAddressConfirmedByProvider,
        mailingNotes: va.mailingNotes ?? undefined,
        registeredOfficeAvailable: va.registeredOfficeAvailable,
        registeredOfficeConfirmedByProvider: va.registeredOfficeConfirmedByProvider,
        registeredOfficeNotes: va.registeredOfficeNotes ?? undefined,
        gstRegistrationAvailable: va.gstRegistrationAvailable,
        gstConfirmedByProvider: va.gstConfirmedByProvider,
        gstNotes: va.gstNotes ?? undefined,
        mailForwardingIncluded: va.mailForwardingIncluded,
        scanAlertsIncluded: va.scanAlertsIncluded,
        nocRentAgreementIncluded: va.nocRentAgreementIncluded,
        utilityBillIncluded: va.utilityBillIncluded,
      }
    : undefined;

  return {
    slug: row.slug,
    name: row.title,
    vertical: verticalSlug,
    city: row.city.slug as CitySlug,
    cityName: row.city.name,
    microMarket: row.microMarket,
    addressLine: row.addressLine,
    summary: row.summary,
    pricingNote: row.pricingLabel,
    capacityLabel: row.capacityLabel,
    availabilityLabel: row.availabilityLabel,
    featured: row.featured,
    isPlaceholder: row.isPlaceholder,
    isPricePlaceholder: row.isPricePlaceholder,
    highlights: Array.isArray(row.highlights) ? (row.highlights as string[]) : [],
    amenities: Array.isArray(row.amenities) ? (row.amenities as string[]) : [],
    specs:
      typeof row.specs === "object" && row.specs !== null
        ? (row.specs as Record<string, string>)
        : {},
    images: Array.isArray(row.publicImages) ? (row.publicImages as string[]) : [],
    virtualAddressCapabilities,
  };
}

/**
 * Only approved and published listings that are not paused or expired show publicly.
 */
function publishedListingWhere(extra?: Prisma.WorkspaceListingWhereInput): Prisma.WorkspaceListingWhereInput {
  const now = new Date();
  return {
    status: "PUBLISHED",
    approvedAt: { not: null },
    OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
    ...extra,
  };
}

export async function getPublishedSpaces(filters?: {
  vertical?: VerticalSlug;
  citySlug?: string;
  featuredOnly?: boolean;
}): Promise<SpaceListing[]> {
  if (!isDatabaseConfigured()) {
    return ALL_SPACES.filter((s) => {
      if (filters?.vertical && s.vertical !== filters.vertical) return false;
      if (filters?.citySlug && s.city !== filters.citySlug) return false;
      if (filters?.featuredOnly && !s.featured) return false;
      return true;
    });
  }

  try {
    const rows = await prisma.workspaceListing.findMany({
      where: publishedListingWhere({
        ...(filters?.vertical ? { vertical: slugToVerticalEnum(filters.vertical) } : {}),
        ...(filters?.citySlug ? { city: { slug: filters.citySlug, isActive: true } } : { city: { isActive: true } }),
        ...(filters?.featuredOnly ? { featured: true } : {}),
      }),
      include: {
        city: true,
        virtualAddressService: true,
        meetingRooms: true,
        spaceUnits: true,
      },
      orderBy: [{ featured: "desc" }, { publishedAt: "desc" }, { createdAt: "desc" }],
    });

    return rows.map(mapDbListingToPublic);
  } catch (err) {
    console.warn("DB unavailable for getPublishedSpaces, falling back safely:", err);
    return ALL_SPACES.filter((s) => {
      if (filters?.vertical && s.vertical !== filters.vertical) return false;
      if (filters?.citySlug && s.city !== filters.citySlug) return false;
      if (filters?.featuredOnly && !s.featured) return false;
      return true;
    });
  }
}

export async function getPublishedSpaceBySlug(slug: string): Promise<SpaceListing | null> {
  if (!isDatabaseConfigured()) {
    return ALL_SPACES.find((s) => s.slug === slug) ?? null;
  }

  try {
    const row = await prisma.workspaceListing.findFirst({
      where: publishedListingWhere({ slug, city: { isActive: true } }),
      include: {
        city: true,
        virtualAddressService: true,
        meetingRooms: true,
        spaceUnits: true,
      },
    });
    return row ? mapDbListingToPublic(row) : null;
  } catch (err) {
    console.warn("DB unavailable for getPublishedSpaceBySlug:", err);
    return ALL_SPACES.find((s) => s.slug === slug) ?? null;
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
