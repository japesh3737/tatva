import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { MapPin, ArrowUpRight } from "lucide-react";
import { VERTICALS } from "@/lib/spaces";
import { getActiveCities, getPublishedSpaces } from "@/lib/marketplace-queries";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "City Directory | Tatva Workspaces",
  description:
    "Explore curated virtual addresses, coworking spaces, meeting rooms, and private offices across India's commercial corridors.",
  alternates: { canonical: "/cities" },
};

export default async function CitiesDirectoryPage() {
  const [cities, allSpaces] = await Promise.all([
    getActiveCities(),
    getPublishedSpaces(),
  ]);

  return (
    <div className="min-h-screen bg-[#4A0A00] text-[#F6EAD8] bg-tatva-grain flex flex-col">
      <SiteHeader />

      <section className="py-16 sm:py-24 px-6 sm:px-12 border-b border-[#F6EAD8]/15 bg-[#3B0700]/70">
        <div className="max-w-3xl mx-auto text-center space-y-4">
          <span className="inline-block text-[11px] font-mono uppercase tracking-[0.35em] text-[#C59B6D]">
            National Network • शहर निर्देशिका
          </span>
          <h1
            className="text-4xl sm:text-6xl font-normal text-[#F6EAD8]"
            style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
          >
            City Workspace Directory
          </h1>
          <div className="w-16 h-[1px] bg-[#C59B6D]/50 mx-auto" />
          <p className="text-sm sm:text-base text-[#F6EAD8]/80 font-light leading-relaxed">
            Browse admin-approved addresses, coworking floors, executive boardrooms, and private office suites across India&apos;s key commercial corridors.
          </p>
        </div>
      </section>

      <section className="py-16 sm:py-20 px-6 sm:px-12 max-w-7xl mx-auto w-full flex-1">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {cities.map((city) => {
            const citySpaces = allSpaces.filter((s) => s.city === city.slug);
            const activeVerticals = VERTICALS.filter((v) =>
              citySpaces.some((s) => s.vertical === v.slug)
            );

            return (
              <article
                key={city.slug}
                className="group bg-[#320700]/80 border border-[#F6EAD8]/15 hover:border-[#C59B6D]/60 transition-all duration-300 flex flex-col justify-between overflow-hidden shadow-xl"
              >
                <div>
                  <Link
                    href={`/cities/${city.slug}`}
                    className="block relative aspect-[16/10] bg-[#4A0A00] overflow-hidden"
                  >
                    <Image
                      src={city.heroImage}
                      alt={city.name}
                      fill
                      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#320700]/90 via-transparent to-transparent" />
                    <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between">
                      <span className="text-[11px] font-mono uppercase tracking-widest text-[#C59B6D]">
                        {citySpaces.length > 0 ? `${citySpaces.length} Listed Spaces` : "Enquire for Spaces"}
                      </span>
                      <span className="text-[10px] font-mono uppercase tracking-widest text-[#F6EAD8]/80">
                        {city.microMarkets.length} Micro-Markets
                      </span>
                    </div>
                  </Link>

                  <div className="p-6 space-y-4">
                    <div>
                      <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#C59B6D] block mb-1">
                        {city.regionLabel}
                      </span>
                      <h2
                        className="text-2xl sm:text-3xl font-normal text-[#F6EAD8] group-hover:text-[#C59B6D] transition-colors"
                        style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
                      >
                        <Link href={`/cities/${city.slug}`}>{city.name}</Link>
                      </h2>
                    </div>

                    <p className="text-xs sm:text-sm text-[#F6EAD8]/75 font-light leading-relaxed">
                      {city.description}
                    </p>

                    <div className="flex flex-wrap gap-1.5">
                      {city.microMarkets.map((mm) => (
                        <span
                          key={mm}
                          className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#4A0A00] border border-[#F6EAD8]/15 text-[11px] text-[#F6EAD8]/80"
                        >
                          <MapPin className="w-2.5 h-2.5 text-[#C59B6D]" />
                          {mm}
                        </span>
                      ))}
                    </div>

                    <div className="pt-3 border-t border-[#F6EAD8]/10 flex flex-wrap gap-1.5">
                      {activeVerticals.map((v) => (
                        <span
                          key={v.slug}
                          className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 border border-[#C59B6D]/35 text-[#C59B6D]"
                        >
                          {v.shortTitle}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="px-6 pb-6 pt-3 border-t border-[#F6EAD8]/10 flex items-center gap-3">
                  <Link
                    href={`/cities/${city.slug}`}
                    className="flex-1 py-2.5 px-3 border border-[#F6EAD8]/30 text-[#F6EAD8] hover:border-[#F6EAD8] text-[11px] uppercase tracking-[0.2em] text-center transition-colors inline-flex items-center justify-center gap-1.5"
                  >
                    <span>Explore {city.name}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                  <Link
                    href={`/enquire?city=${encodeURIComponent(city.slug)}`}
                    className="flex-1 py-2.5 px-3 bg-[#C59B6D] text-[#320700] hover:bg-[#F6EAD8] text-[11px] uppercase tracking-[0.2em] font-semibold text-center transition-colors"
                  >
                    Send Enquiry
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
