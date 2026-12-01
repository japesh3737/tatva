import type { Metadata } from "next";
import { getSpacesByVertical, getVerticalBySlug } from "@/lib/spaces";
import { VerticalPageView } from "@/components/marketplace/vertical-page-view";

export const metadata: Metadata = {
  title: "Meeting Rooms | Tatva Workspaces",
  description:
    "Executive boardrooms, client pitch suites, and acoustic conference rooms available on enquiry for hourly, half-day, and full-day sessions.",
};

export default function MeetingRoomsPage() {
  const vertical = getVerticalBySlug("meeting-rooms")!;
  const spaces = getSpacesByVertical("meeting-rooms");
  return <VerticalPageView vertical={vertical} spaces={spaces} />;
}
