import type { Metadata } from "next";
import { getVerticalBySlug } from "@/lib/spaces";
import { getActiveCities, getPublishedSpaces } from "@/lib/marketplace-queries";
import { VerticalPageView } from "@/components/marketplace/vertical-page-view";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Meeting Rooms | Tatva Workspaces",
  description:
    "Executive boardrooms, client pitch suites, and acoustic conference rooms available on enquiry or booking request for hourly, half-day, and full-day sessions.",
  alternates: { canonical: "/meeting-rooms" },
};

export default async function MeetingRoomsPage() {
  const vertical = getVerticalBySlug("meeting-rooms")!;
  const [spaces, cities] = await Promise.all([
    getPublishedSpaces({ vertical: "meeting-rooms" }),
    getActiveCities(),
  ]);
  return <VerticalPageView vertical={vertical} spaces={spaces} cities={cities} />;
}
