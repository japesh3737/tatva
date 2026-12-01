import type { Metadata } from "next";
import { getSpacesByVertical, getVerticalBySlug } from "@/lib/spaces";
import { VerticalPageView } from "@/components/marketplace/vertical-page-view";

export const metadata: Metadata = {
  title: "Virtual Addresses | Tatva Workspaces",
  description:
    "Verified commercial business addresses across Mumbai, Delhi NCR, Bengaluru, and Hyderabad for GST registration, company incorporation, and mail handling.",
};

export default function VirtualAddressesPage() {
  const vertical = getVerticalBySlug("virtual-addresses")!;
  const spaces = getSpacesByVertical("virtual-addresses");
  return <VerticalPageView vertical={vertical} spaces={spaces} />;
}
