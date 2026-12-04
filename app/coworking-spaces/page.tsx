import type { Metadata } from "next";
import { getVerticalBySlug } from "@/lib/spaces";
import { getActiveCities, getPublishedSpaces } from "@/lib/marketplace-queries";
import { VerticalPageView } from "@/components/marketplace/vertical-page-view";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Coworking Spaces | Tatva Workspaces",
  description:
    "Architectural coworking floors with flex desks, dedicated workstations, and team pods across India's prime commercial corridors.",
  alternates: { canonical: "/coworking-spaces" },
};

export default async function CoworkingSpacesPage() {
  const vertical = getVerticalBySlug("coworking-spaces")!;
  const [spaces, cities] = await Promise.all([
    getPublishedSpaces({ vertical: "coworking-spaces" }),
    getActiveCities(),
  ]);
  return <VerticalPageView vertical={vertical} spaces={spaces} cities={cities} />;
}
