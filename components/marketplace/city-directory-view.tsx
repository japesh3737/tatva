"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, MapPin } from "lucide-react";
import {
  CityDefinition,
  SpaceListing,
  VERTICALS,
  VerticalSlug,
} from "@/lib/spaces";
import { SpaceCard } from "@/components/marketplace/space-card";
import { EnquiryForm } from "@/components/forms/enquiry-form";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";
import { trackTatvaEvent } from "@/lib/analytics";

export function CityDirectoryView({
  city,
  spaces,
  cities,
}: {
  city: CityDefinition;
  spaces: SpaceListing[];
  cities: CityDefinition[];
}) {
  const [selectedVertical, setSelectedVertical] = useState<VerticalSlug | "all">("all");

  useEffect(() => {
    trackTatvaEvent("city_view", {
      city: city.slug,
      cityName: city.name,
      listingCount: spaces.length,
    });
  }, [city.slug, city.name, spaces.length]);

  const filtered = useMemo(() => {
    if (selectedVertical === "all") return spaces;
    return spaces.filter((s) => s.vertical === selectedVertical);
  }, [spaces, selectedVertical]);

  return (
    <div className="min-h-screen bg-[#4A0A00] text-[#F6EAD8] bg-tatva-grain flex flex-col">
      <SiteHeader />

      {/* City Hero */}
      <section className="border-b border-[#F6EAD8]/15 bg-[#3B0700]/70">
        <div className="max-w-7xl mx-auto px-6 sm:px-12 py-16 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <Link
              href="/cities"
              className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.22em] text-[#C59B6D] hover:text-[#F6EAD8] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>All Cities Directory</span>
            </Link>

            <div className="text-[11px] font-mono uppercase tracking-[0.28em] text-[#C59B6D]">
              {city.regionLabel}
            </div>

            <h1
              className="text-4xl sm:text-6xl font-normal text-[#F6EAD8]"
              style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
            >
              Workspaces in {city.name}
            </h1>

            <p className="text-sm sm:text-base text-[#F6EAD8]/80 font-light leading-relaxed max-w-2xl">
              {city.description}
            </p>

            <div className="flex flex-wrap gap-2 pt-1">
              {city.microMarkets.map((mm) => (
                <span
                  key={mm}
                  className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#4A0A00] border border-[#F6EAD8]/20 text-xs text-[#F6EAD8]/85"
                >
                  <MapPin className="w-3 h-3 text-[#C59B6D]" />
                  {mm}
                </span>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="relative aspect-[16/10] bg-[#320700] border border-[#C59B6D]/40 overflow-hidden shadow-2xl">
              <Image
                src={city.heroImage}
                alt={`Workspaces in ${city.name}`}
                fill
                sizes="(max-width: 1024px) 100vw, 42vw"
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Listings Filterable by Vertical */}
      <section className="py-16 sm:py-20 px-6 sm:px-12 max-w-7xl mx-auto w-full">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-10">
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => setSelectedVertical("all")}
              className={`px-4 py-2 text-xs font-mono uppercase tracking-wider border transition-colors cursor-pointer ${
                selectedVertical === "all"
                  ? "bg-[#C59B6D] text-[#320700] border-[#C59B6D] font-semibold"
                  : "bg-[#320700]/70 text-[#F6EAD8]/80 border-[#F6EAD8]/20 hover:border-[#C59B6D]"
              }`}
            >
              All Verticals ({spaces.length})
            </button>
            {VERTICALS.map((v) => {
              const count = spaces.filter((s) => s.vertical === v.slug).length;
              const active = selectedVertical === v.slug;
              return (
                <button
                  key={v.slug}
                  type="button"
                  onClick={() => setSelectedVertical(v.slug)}
                  className={`px-4 py-2 text-xs font-mono uppercase tracking-wider border transition-colors cursor-pointer ${
                    active
                      ? "bg-[#C59B6D] text-[#320700] border-[#C59B6D] font-semibold"
                      : "bg-[#320700]/70 text-[#F6EAD8]/80 border-[#F6EAD8]/20 hover:border-[#C59B6D]"
                  }`}
                >
                  {v.shortTitle} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-12 bg-[#320700]/70 border border-[#F6EAD8]/15 text-center space-y-5">
            <p className="text-sm text-[#F6EAD8]/80 font-light max-w-xl mx-auto">
              No published listings in this vertical for {city.name} yet. Send an enquiry below for custom sourcing, or partner with Tatva to list a space in {city.name}.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <a
                href="#city-enquiry"
                className="inline-block px-6 py-3 bg-[#C59B6D] text-[#320700] hover:bg-[#F6EAD8] text-xs uppercase tracking-[0.2em] font-semibold transition-colors"
              >
                Send Enquiry
              </a>
              <Link
                href="/list-your-space"
                className="inline-block px-6 py-3 border border-[#F6EAD8]/30 text-[#F6EAD8] hover:border-[#F6EAD8] text-xs uppercase tracking-[0.2em] transition-colors"
              >
                List Your Space
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filtered.map((space) => (
              <SpaceCard key={space.slug} space={space} />
            ))}
          </div>
        )}
      </section>

      {/* City Enquiry Section */}
      <section
        id="city-enquiry"
        className="py-20 bg-[#320700] border-t border-[#F6EAD8]/15 px-6 sm:px-12"
      >
        <div className="max-w-4xl mx-auto">
          <EnquiryForm
            defaultCity={city.slug}
            defaultVertical={selectedVertical === "all" ? "private-offices" : selectedVertical}
            cities={cities}
            spaces={spaces}
            heading={`Send Enquiry for ${city.name}`}
            subheading={`Looking for virtual addresses, coworking seats, meeting rooms, or private offices in ${city.name}? Tell us your micro-market and requirements.`}
          />
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
