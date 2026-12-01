import type { Metadata } from "next";
import { getSpacesByVertical, getVerticalBySlug } from "@/lib/spaces";
import { VerticalPageView } from "@/components/marketplace/vertical-page-view";

export const metadata: Metadata = {
  title: "Private Offices | Tatva Workspaces",
  description:
    "Managed private office suites and customisable enterprise floors with executive cabins and optional Tatva Interior Studio fit-out.",
};

export default function PrivateOfficesPage() {
  const vertical = getVerticalBySlug("private-offices")!;
  const spaces = getSpacesByVertical("private-offices");
  return <VerticalPageView vertical={vertical} spaces={spaces} />;
}
