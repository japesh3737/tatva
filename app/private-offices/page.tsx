import type { Metadata } from "next";
import { getVerticalBySlug } from "@/lib/spaces";
import { getActiveCities, getPublishedSpaces } from "@/lib/marketplace-queries";
import { VerticalPageView } from "@/components/marketplace/vertical-page-view";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Private Offices | Tatva Workspaces",
  description:
    "Managed private office suites and customisable enterprise floors with executive cabins and optional Tatva Interior Studio fit-out.",
  alternates: { canonical: "/private-offices" },
};

export default async function PrivateOfficesPage() {
  const vertical = getVerticalBySlug("private-offices")!;
  const [spaces, cities] = await Promise.all([
    getPublishedSpaces({ vertical: "private-offices" }),
    getActiveCities(),
  ]);
  return <VerticalPageView vertical={vertical} spaces={spaces} cities={cities} />;
}
