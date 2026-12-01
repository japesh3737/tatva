import type { Metadata } from "next";
import { getSpacesByVertical, getVerticalBySlug } from "@/lib/spaces";
import { VerticalPageView } from "@/components/marketplace/vertical-page-view";

export const metadata: Metadata = {
  title: "Coworking Spaces | Tatva Workspaces",
  description:
    "Architectural coworking floors with flex desks, dedicated workstations, and team pods across India's prime commercial corridors.",
};

export default function CoworkingSpacesPage() {
  const vertical = getVerticalBySlug("coworking-spaces")!;
  const spaces = getSpacesByVertical("coworking-spaces");
  return <VerticalPageView vertical={vertical} spaces={spaces} />;
}
