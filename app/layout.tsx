import type { Metadata } from "next";
import "./globals.css";
import { AnalyticsScripts } from "@/components/analytics/analytics-scripts";

export const metadata: Metadata = {
  metadataBase: new URL("https://tatva-workspaces.vercel.app"),
  alternates: { canonical: "/" },
  title: "Tatva | Curated Workspaces & Bespoke Interior Architecture",
  description:
    "Discover commercial mailing addresses, coworking spaces, meeting rooms, private offices, and bespoke interior architecture with Tatva.",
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
