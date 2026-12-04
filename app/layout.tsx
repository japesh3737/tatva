import type { Metadata } from "next";
import "./globals.css";
import { AnalyticsScripts } from "@/components/analytics/analytics-scripts";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://tatvadesign.in";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Tatva | Curated Workspaces & Bespoke Interior Architecture",
  description:
    "Discover provider-confirmed virtual addresses, coworking spaces, meeting rooms, private offices, and bespoke interior architecture with Tatva.",
  keywords: [
    "Tatva",
    "Virtual Addresses",
    "Coworking Spaces",
    "Meeting Rooms",
    "Private Offices",
    "Interior Design Studio",
    "Bespoke Interiors",
    "Turnkey Execution",
    "Ghar Ko Do Naya Roop",
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full antialiased bg-[#4A0A00] text-[#F6EAD8]">
      <body className="min-h-full flex flex-col bg-[#4A0A00] text-[#F6EAD8]">
        <AnalyticsScripts />
        {children}
      </body>
    </html>
  );
}
