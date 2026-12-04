import type { Metadata } from "next";
import { HomePageView } from "@/components/home/home-page-view";
import { getActiveCities, getPublishedSpaces } from "@/lib/marketplace-queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Tatva | Curated Workspaces & Bespoke Interior Architecture",
  description:
    "Discover commercial mailing addresses, coworking spaces, executive meeting rooms, private offices, and bespoke interior architecture with Tatva.",
  alternates: { canonical: "/" },
};

export default async function HomePage() {
  const [featuredSpaces, allSpaces, cities] = await Promise.all([
    getPublishedSpaces({ featuredOnly: true }),
    getPublishedSpaces(),
    getActiveCities(),
  ]);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Tatva Workspaces & Interior Architecture",
    url: process.env.NEXT_PUBLIC_SITE_URL || "https://tatva-workspaces.vercel.app",
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer service",
      email: "concierge@tatvadesign.in",
      availableLanguage: ["English", "Hindi"],
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <HomePageView
        featuredSpaces={featuredSpaces.slice(0, 6)}
        allSpaces={allSpaces}
        cities={cities}
      />
    </>
  );
}
