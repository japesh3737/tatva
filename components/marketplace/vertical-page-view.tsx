"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Search, Check, MapPin, ArrowRight, ShieldCheck } from "lucide-react";
import { CityDefinition, SpaceListing, VerticalDefinition } from "@/lib/spaces";
import { SpaceCard } from "@/components/marketplace/space-card";
import { EnquiryForm } from "@/components/forms/enquiry-form";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";
import { trackTatvaEvent } from "@/lib/analytics";

export function VerticalPageView({
  vertical,
  spaces,
  cities,
}: {
  vertical: VerticalDefinition;
  spaces: SpaceListing[];
  cities: CityDefinition[];
}) {
  const [selectedCity, setSelectedCity] = useState<string>("all");
  const [query, setQuery] = useState("");

  useEffect(() => {
    trackTatvaEvent("vertical_view", {
      vertical: vertical.slug,
      listingCount: spaces.length,
    });
  }, [vertical.slug, spaces.length]);

  const availableCities = useMemo(() => {
    const citySet = new Set(spaces.map((s) => s.city));
    return cities.filter((c) => citySet.has(c.slug));
  }, [spaces, cities]);

  const filteredSpaces = useMemo(() => {
    return spaces.filter((s) => {
      const matchesCity = selectedCity === "all" || s.city === selectedCity;
      const q = query.trim().toLowerCase();
      const matchesQuery =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.microMarket.toLowerCase().includes(q) ||
        s.cityName.toLowerCase().includes(q) ||
        s.summary.toLowerCase().includes(q);
      return matchesCity && matchesQuery;
    });
  }, [spaces, selectedCity, query]);

  return (
    <div className="min-h-screen bg-[#4A0A00] text-[#F6EAD8] bg-tatva-grain flex flex-col">
      <SiteHeader />

      {/* Hero */}
      <section className="relative border-b border-[#F6EAD8]/15 overflow-hidden">
        <div className="max-w-7xl mx-auto px-6 sm:px-12 py-16 sm:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="flex items-center gap-3 text-[11px] font-mono uppercase tracking-[0.3em] text-[#C59B6D]">
              <span>{vertical.number} {"// VERTICAL"}</span>
              <span>•</span>
              <span>{vertical.hindiTitle}</span>
            </div>

            <h1
              className="text-4xl sm:text-6xl font-normal tracking-tight text-[#F6EAD8] leading-[1.08]"
              style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
            >
              {vertical.title}
            </h1>

            <p className="text-sm sm:text-base uppercase tracking-[0.22em] text-[#C59B6D] font-light">
              {vertical.tagline}
            </p>

            <p className="text-sm sm:text-base text-[#F6EAD8]/80 font-light leading-relaxed max-w-2xl">
              {vertical.description}
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <a
                href="#vertical-enquiry"
                className="px-7 py-3.5 bg-[#C59B6D] text-[#320700] hover:bg-[#F6EAD8] text-xs uppercase tracking-[0.22em] font-semibold transition-colors inline-flex items-center gap-2"
              >
                <span>Send Enquiry</span>
                <ArrowRight className="w-4 h-4" />
              </a>
              {spaces.length > 0 ? (
                <a
                  href="#listings"
                  className="px-7 py-3.5 border border-[#F6EAD8]/30 text-[#F6EAD8] hover:border-[#F6EAD8] text-xs uppercase tracking-[0.22em] transition-colors"
                >
                  Browse {spaces.length} Curated Spaces
                </a>
              ) : (
                <Link
                  href="/list-your-space"
                  className="px-7 py-3.5 border border-[#F6EAD8]/30 text-[#F6EAD8] hover:border-[#F6EAD8] text-xs uppercase tracking-[0.22em] transition-colors"
                >
                  List Your Space
                </Link>
              )}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="relative aspect-[4/3] bg-[#320700] border border-[#C59B6D]/40 overflow-hidden shadow-2xl">
              <Image
                src={vertical.heroImage}
                alt={vertical.title}
                fill
                sizes="(max-width: 1024px) 100vw, 42vw"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#320700]/75 via-transparent to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-[10px] font-mono uppercase tracking-widest text-[#C59B6D]">
                <span>TAG: {vertical.tag}</span>
                <span>ENQUIRE FOR PRICING</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Key Highlights & Ideal For */}
      <section className="py-16 sm:py-20 bg-[#3B0700]/70 border-b border-[#F6EAD8]/15">
        <div className="max-w-7xl mx-auto px-6 sm:px-12 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5 bg-[#4A0A00] border border-[#F6EAD8]/15 p-8 space-y-4">
            <span className="text-[11px] font-mono uppercase tracking-[0.28em] text-[#C59B6D] block">
              Who Uses {vertical.title}
            </span>
            <ul className="space-y-3 text-sm text-[#F6EAD8]/85 font-light">
              {vertical.idealFor.map((item, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <Check className="w-4 h-4 text-[#C59B6D] shrink-0 mt-1" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-5">
            {vertical.keyFeatures.map((feat, idx) => (
              <div
                key={idx}
                className="bg-[#4A0A00] border border-[#F6EAD8]/15 p-6 flex flex-col justify-between"
              >
                <div>
                  <span className="text-xs font-mono text-[#C59B6D] block mb-2">
                    0{idx + 1}
                  </span>
                  <h2 className="text-base font-medium text-[#F6EAD8] mb-2">
                    {feat.title}
                  </h2>
                  <p className="text-xs text-[#F6EAD8]/75 font-light leading-relaxed">
                    {feat.detail}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Filterable Listings */}
      <section id="listings" className="py-20 px-6 sm:px-12 max-w-7xl mx-auto w-full">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div>
            <span className="text-[11px] font-mono uppercase tracking-[0.3em] text-[#C59B6D] block mb-2">
              Curated Locations
            </span>
            <h2
              className="text-3xl sm:text-4xl font-normal text-[#F6EAD8]"
              style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
            >
              Available {vertical.title}
            </h2>
          </div>

          {/* Search input */}
          <div className="relative w-full lg:w-80">
            <label htmlFor="vertical-search" className="sr-only">
              Search city or micro-market
            </label>
            <Search className="w-4 h-4 text-[#C59B6D] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="vertical-search"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search city or micro-market..."
              className="w-full bg-[#320700]/80 border border-[#F6EAD8]/25 text-[#F6EAD8] placeholder-[#F6EAD8]/35 pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:border-[#C59B6D]"
            />
          </div>
        </div>

        {vertical.slug === "virtual-addresses" && (
          <div className="mb-10 p-6 bg-[#320700]/80 border border-[#C59B6D]/40 space-y-4">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-[0.22em] text-[#C59B6D]">
              <ShieldCheck className="w-4 h-4" />
              <span>Mailing Address Service Only — Use-Case Disclaimer</span>
            </div>
            <p className="text-xs text-[#F6EAD8]/85 font-light leading-relaxed">
              Tatva offers a <strong className="text-[#F6EAD8]">commercial mailing address service only</strong> and does not claim or guarantee registered-office or GST registration eligibility. Any registered-office or GST-related use is subject to provider acceptance, document verification, and applicable legal requirements.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-[#F6EAD8]/85 font-light">
              <div className="p-4 bg-[#4A0A00]/80 border border-[#F6EAD8]/15">
                <strong className="text-[#C59B6D] block uppercase tracking-wider font-mono mb-1">
                  1. Mailing Address Service
                </strong>
                <span>
                  Commercial street address for mail &amp; courier receipt and handling as confirmed by the provider.
                </span>
              </div>
              <div className="p-4 bg-[#4A0A00]/80 border border-[#F6EAD8]/15">
                <strong className="text-[#C59B6D] block uppercase tracking-wider font-mono mb-1">
                  2. Registered-Office Request
                </strong>
                <span>
                  Evaluated as a separate request only; not guaranteed and subject to provider acceptance, KYC, and legal rules.
                </span>
              </div>
              <div className="p-4 bg-[#4A0A00]/80 border border-[#F6EAD8]/15">
                <strong className="text-[#C59B6D] block uppercase tracking-wider font-mono mb-1">
                  3. GST-Related Request
                </strong>
                <span>
                  Evaluated as a separate request only; not guaranteed and subject to provider acceptance, verification, and legal rules.
                </span>
              </div>
            </div>
          </div>
        )}

        {/* City Pills */}
        <div className="flex flex-wrap items-center gap-2.5 mb-10">
          <button
            type="button"
            onClick={() => setSelectedCity("all")}
            className={`px-4 py-2 text-xs font-mono uppercase tracking-wider border transition-colors cursor-pointer ${
              selectedCity === "all"
                ? "bg-[#C59B6D] text-[#320700] border-[#C59B6D] font-semibold"
                : "bg-[#320700]/70 text-[#F6EAD8]/80 border-[#F6EAD8]/20 hover:border-[#C59B6D]"
            }`}
          >
            All Cities ({spaces.length})
          </button>
          {availableCities.map((c) => {
            const count = spaces.filter((s) => s.city === c.slug).length;
            const active = selectedCity === c.slug;
            return (
              <button
                key={c.slug}
                type="button"
                onClick={() => setSelectedCity(c.slug)}
                className={`px-4 py-2 text-xs font-mono uppercase tracking-wider border transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                  active
                    ? "bg-[#C59B6D] text-[#320700] border-[#C59B6D] font-semibold"
                    : "bg-[#320700]/70 text-[#F6EAD8]/80 border-[#F6EAD8]/20 hover:border-[#C59B6D]"
                }`}
              >
                <MapPin className="w-3 h-3" />
                <span>
                  {c.name} ({count})
                </span>
              </button>
            );
          })}
        </div>

        {filteredSpaces.length === 0 ? (
          <div className="p-12 bg-[#320700]/70 border border-[#F6EAD8]/15 text-center space-y-5">
            <p className="text-sm text-[#F6EAD8]/80 font-light max-w-xl mx-auto">
              No listed spaces are published in this vertical yet. Send an enquiry below for custom sourcing, or apply to list your commercial space with Tatva.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <a
                href="#vertical-enquiry"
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
            {filteredSpaces.map((space) => (
              <SpaceCard key={space.slug} space={space} />
            ))}
          </div>
        )}

        <div className="mt-10 text-center">
          <Link
            href="/cities"
            className="text-xs font-mono uppercase tracking-[0.24em] text-[#C59B6D] hover:text-[#F6EAD8] transition-colors"
          >
            Browse Full City Directory →
          </Link>
        </div>
      </section>

      {/* Embedded Vertical Enquiry Form */}
      <section
        id="vertical-enquiry"
        className="py-20 bg-[#320700] border-t border-[#F6EAD8]/15 px-6 sm:px-12"
      >
        <div className="max-w-4xl mx-auto">
          <EnquiryForm
            defaultVertical={vertical.slug}
            defaultCity={selectedCity !== "all" ? selectedCity : ""}
            cities={cities}
            spaces={spaces}
            heading={`Send Enquiry — ${vertical.title}`}
            subheading={`Send an enquiry or request a booking for ${vertical.title.toLowerCase()}. Your submission is saved with a tracked reference ID and ${vertical.tag} tag.`}
          />
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
