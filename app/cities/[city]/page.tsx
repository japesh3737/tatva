import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getActiveCities,
  getActiveCityBySlug,
  getPublishedSpaces,
} from "@/lib/marketplace-queries";
import { CityDirectoryView } from "@/components/marketplace/city-directory-view";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ city: string }>;
}): Promise<Metadata> {
  const { city } = await params;
  const cityObj = await getActiveCityBySlug(city);
  if (!cityObj) {
    return { title: "City Not Found | Tatva Workspaces" };
  }
  return {
    title: `Workspaces in ${cityObj.name} | Tatva Workspaces`,
    description: cityObj.description,
    alternates: { canonical: `/cities/${cityObj.slug}` },
  };
}

export default async function CityDetailPage({
  params,
}: {
  params: Promise<{ city: string }>;
}) {
  const { city } = await params;
  const [cityObj, allCities, spaces] = await Promise.all([
    getActiveCityBySlug(city),
    getActiveCities(),
    getPublishedSpaces({ citySlug: city }),
  ]);

  if (!cityObj) {
    notFound();
  }

  return <CityDirectoryView city={cityObj} spaces={spaces} cities={allCities} />;
}
