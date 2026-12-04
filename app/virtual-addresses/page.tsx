import type { Metadata } from "next";
import { getVerticalBySlug } from "@/lib/spaces";
import { getActiveCities, getPublishedSpaces } from "@/lib/marketplace-queries";
import { VerticalPageView } from "@/components/marketplace/vertical-page-view";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Virtual Addresses (Mailing, Registered Office & GST) | Tatva Workspaces",
  description:
    "Commercial virtual addresses with separate provider-confirmed Mailing Address, MCA/ROC Registered-Office use, and GST Registration use.",
  alternates: { canonical: "/virtual-addresses" },
};

export default async function VirtualAddressesPage() {
  const vertical = getVerticalBySlug("virtual-addresses")!;
  const [spaces, cities] = await Promise.all([
    getPublishedSpaces({ vertical: "virtual-addresses" }),
    getActiveCities(),
  ]);
  return <VerticalPageView vertical={vertical} spaces={spaces} cities={cities} />;
}
