import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CITIES, getCityBySlug, getSpacesByCity } from "@/lib/spaces";
import { CityDirectoryView } from "@/components/marketplace/city-directory-view";

export async function generateStaticParams() {
  return CITIES.map((c) => ({ city: c.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ city: string }>;
}): Promise<Metadata> {
  const { city } = await params;
  const cityObj = getCityBySlug(city);
  if (!cityObj) {
    return { title: "City Not Found | Tatva Workspaces" };
  }
  return {
    title: `Workspaces in ${cityObj.name} | Tatva Workspaces`,
    description: cityObj.description,
  };
}

export default async function CityDetailPage({
  params,
}: {
  params: Promise<{ city: string }>;
}) {
  const { city } = await params;
  const cityObj = getCityBySlug(city);
  if (!cityObj) {
    notFound();
  }

  const spaces = getSpacesByCity(cityObj.slug);
  return <CityDirectoryView city={cityObj} spaces={spaces} />;
}
