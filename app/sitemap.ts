import type { MetadataRoute } from "next";
import { getActiveCities, getPublishedSpaces } from "@/lib/marketplace-queries";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = "https://tatva-workspaces.vercel.app";
  const now = new Date();

  const staticPaths = [
    "",
    "/virtual-addresses",
    "/coworking-spaces",
    "/meeting-rooms",
    "/private-offices",
    "/cities",
    "/gallery",
    "/blog",
    "/list-your-space",
    "/enquire",
    "/contact",
    "/legal/privacy-policy",
    "/legal/terms-of-use",
    "/legal/partner-agreement",
    "/legal/refund-policy",
  ];

  const [cities, spaces] = await Promise.all([
    getActiveCities(),
    getPublishedSpaces(),
  ]);

  return [
    ...staticPaths.map((p) => ({
      url: `${baseUrl}${p}`,
      lastModified: now,
      changeFrequency: p === "" ? ("daily" as const) : ("weekly" as const),
      priority: p === "" ? 1 : 0.8,
    })),
    ...cities.map((c) => ({
      url: `${baseUrl}/cities/${c.slug}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    ...spaces.map((s) => ({
      url: `${baseUrl}/spaces/${s.slug}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];
}
