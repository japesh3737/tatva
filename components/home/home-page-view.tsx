"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Building2, MapPin } from "lucide-react";
import { TatvaShowcase } from "@/components/ui/tatva-showcase";
import { PricingSection } from "@/components/ui/pricing-section";
import { ABOUT_TATTVA_CONTENT } from "@/lib/pricing-data";
import { CityDefinition, SpaceListing, VERTICALS } from "@/lib/spaces";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";
import { SpaceCard } from "@/components/marketplace/space-card";
import { EnquiryForm } from "@/components/forms/enquiry-form";

export function HomePageView({
  featuredSpaces,
  allSpaces,
  cities,
}: {
  featuredSpaces: SpaceListing[];
  allSpaces: SpaceListing[];
  cities: CityDefinition[];
}) {
  return (
    <main className="min-h-screen bg-[#4A0A00] text-[#F6EAD8] selection:bg-[#F6EAD8] selection:text-[#4A0A00]">
      {/* 1. SEAMLESS DOOR OPENING & INTERIOR WALKTHROUGH SHOWCASE */}
      <TatvaShowcase
        doorVideoSrc="/door.mp4"
        showcaseVideoSrc="/tatva-showcase.mp4"
        doorScrollDistance={1400}
        walkthroughScrollDistance={3000}
      />

      {/* STICKY MARKETPLACE & STUDIO NAVIGATION */}
      <SiteHeader sticky={true} />

      {/* 2. MAROON-AND-CREAM TATVA HERO */}
      <section
        id="tatva-hero"
        aria-label="Tatva Workspaces & Interior Studio Entrance"
        className="relative w-full min-h-[82vh] flex flex-col justify-between px-6 sm:px-12 py-12 sm:py-16 bg-[#4A0A00] bg-tatva-grain text-[#F6EAD8] border-b border-[#F6EAD8]/15"
      >
        <div className="max-w-5xl mx-auto my-auto text-center flex flex-col items-center py-8 sm:py-14">
          <div
            className="text-7xl sm:text-9xl md:text-[10rem] font-bold tracking-tight text-[#F6EAD8] mb-2 drop-shadow-[0_12px_40px_rgba(0,0,0,0.6)] select-none"
            style={{
              fontFamily:
                "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans Devanagari', 'Mangal', serif",
            }}
          >
            तत्व
          </div>

          <h1 className="text-2xl sm:text-4xl md:text-5xl font-light tracking-[0.45em] text-[#F6EAD8] uppercase pl-[0.45em] mb-4 drop-shadow-[0_4px_16px_rgba(0,0,0,0.5)]">
            TATVA
          </h1>

          <div className="w-20 h-[1px] bg-[#F6EAD8]/40 my-4" />

          <p className="text-sm sm:text-base tracking-[0.28em] uppercase text-[#F6EAD8]/90 font-light max-w-2xl">
            Curated Workspaces &amp; Bespoke Interior Architecture
          </p>

          <p className="text-[11px] sm:text-xs tracking-[0.22em] uppercase text-[#C59B6D] font-light mt-3 max-w-2xl">
            Virtual Addresses • Coworking Spaces • Meeting Rooms • Private Offices • Interior Design
          </p>

          {/* Primary Actions */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/enquire"
              className="px-7 py-3.5 bg-[#C59B6D] text-[#320700] hover:bg-[#F6EAD8] text-xs uppercase tracking-[0.22em] font-semibold transition-colors inline-flex items-center gap-2"
            >
              <span>Send Enquiry</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <a
              href="#marketplace"
              className="px-7 py-3.5 border border-[#F6EAD8]/35 text-[#F6EAD8] hover:border-[#F6EAD8] text-xs uppercase tracking-[0.22em] transition-colors"
            >
              Explore Workspaces
            </a>
            <a
              href="#interior-design"
              className="px-7 py-3.5 border border-[#C59B6D]/45 text-[#C59B6D] hover:bg-[#C59B6D]/10 text-xs uppercase tracking-[0.22em] transition-colors"
            >
              Interior Design Studio ↓
            </a>
          </div>

          {/* Quick Vertical Links */}
          <div className="mt-10 flex flex-wrap items-center justify-center gap-2.5">
            {VERTICALS.map((v) => (
              <Link
                key={v.slug}
                href={v.route}
                className="px-4 py-2 bg-[#320700]/75 border border-[#F6EAD8]/20 hover:border-[#C59B6D] text-[11px] font-mono uppercase tracking-[0.18em] text-[#F6EAD8]/85 hover:text-[#C59B6D] transition-colors"
              >
                {v.title}
              </Link>
            ))}
          </div>
        </div>

        {/* Hero Bottom Anchor */}
        <div className="w-full flex items-center justify-between text-[10px] uppercase tracking-[0.25em] text-[#F6EAD8]/60 pt-6 border-t border-[#F6EAD8]/15">
          <span>01 // WORKSPACE MARKETPLACE &amp; STUDIO</span>
          <span className="hidden sm:inline">
            {cities.map((c) => c.name.toUpperCase()).join(" • ")}
          </span>
          <Link
            href="/list-your-space"
            className="text-[#C59B6D] hover:text-[#F6EAD8] transition-colors"
          >
            List Your Space →
          </Link>
        </div>
      </section>

      <div className="relative z-10 bg-[#4A0A00] bg-tatva-grain">
        {/* 3. FOUR WORKSPACE VERTICALS */}
        <section
          id="marketplace"
          className="section-deferred py-20 sm:py-28 px-6 sm:px-12 max-w-7xl mx-auto"
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
            <div>
              <span className="text-[11px] font-mono uppercase tracking-[0.32em] text-[#C59B6D] block mb-2">
                Workspace Marketplace • कार्यस्थल श्रेणी
              </span>
              <h2
                className="text-3xl sm:text-5xl font-normal text-[#F6EAD8]"
                style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
              >
                Four Curated Workspace Verticals
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-[#F6EAD8]/75 font-light max-w-md leading-relaxed">
              Every space is vetted for architectural quality and operational readiness. Pricing is tailored to your tenure and requirements on enquiry.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {VERTICALS.map((v) => (
              <div
                key={v.slug}
                className="group bg-[#320700]/80 border border-[#F6EAD8]/15 hover:border-[#C59B6D]/60 transition-all duration-300 flex flex-col justify-between overflow-hidden shadow-xl"
              >
                <div>
                  <Link
                    href={v.route}
                    className="block relative aspect-[16/10] bg-[#4A0A00] overflow-hidden"
                  >
                    <Image
                      src={v.heroImage}
                      alt={v.title}
                      fill
                      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#320700]/85 via-transparent to-transparent" />
                    <span className="absolute top-3 left-3 px-2.5 py-1 bg-[#320700]/90 border border-[#C59B6D]/40 text-[10px] font-mono text-[#C59B6D]">
                      {v.number} {"// VERTICAL"}
                    </span>
                  </Link>

                  <div className="p-6 space-y-3">
                    <h3
                      className="text-2xl font-normal text-[#F6EAD8] group-hover:text-[#C59B6D] transition-colors"
                      style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
                    >
                      <Link href={v.route}>{v.title}</Link>
                    </h3>
                    <p className="text-xs text-[#C59B6D] font-light">{v.tagline}</p>
                    <p className="text-xs text-[#F6EAD8]/75 font-light leading-relaxed">
                      {v.description}
                    </p>
                  </div>
                </div>

                <div className="px-6 pb-6 pt-3 border-t border-[#F6EAD8]/10 flex items-center gap-2.5">
                  <Link
                    href={v.route}
                    className="flex-1 py-2.5 px-3 border border-[#F6EAD8]/30 text-[#F6EAD8] hover:border-[#F6EAD8] text-[10px] uppercase tracking-[0.2em] text-center transition-colors inline-flex items-center justify-center gap-1"
                  >
                    <span>Explore</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                  <Link
                    href={`/enquire?vertical=${v.slug}`}
                    className="flex-1 py-2.5 px-3 bg-[#C59B6D] text-[#320700] hover:bg-[#F6EAD8] text-[10px] uppercase tracking-[0.2em] font-semibold text-center transition-colors"
                  >
                    Send Enquiry
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 4. FEATURED SPACES SHOWCASE (Admin-Managed Published Inventory) */}
        <section
          id="featured-spaces"
          className="section-deferred py-20 sm:py-28 bg-[#3B0700]/70 border-t border-[#F6EAD8]/15 px-6 sm:px-12"
        >
          <div className="max-w-7xl mx-auto">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
              <div>
                <span className="text-[11px] font-mono uppercase tracking-[0.32em] text-[#C59B6D] block mb-2">
                  Featured Inventory • चयनित स्थान
                </span>
                <h2
                  className="text-3xl sm:text-5xl font-normal text-[#F6EAD8]"
                  style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
                >
                  Featured Curated Spaces
                </h2>
              </div>
              <Link
                href="/cities"
                className="text-xs font-mono uppercase tracking-[0.22em] text-[#C59B6D] hover:text-[#F6EAD8] transition-colors"
              >
                Explore All Cities →
              </Link>
            </div>

            {featuredSpaces.length === 0 ? (
              <div className="p-10 bg-[#320700]/70 border border-[#F6EAD8]/15 text-center space-y-4">
                <p className="text-sm text-[#F6EAD8]/80 font-light">
                  Published featured spaces appear here once approved and published in Admin. Send an enquiry for curated off-market options.
                </p>
                <Link
                  href="/enquire"
                  className="inline-block px-6 py-3 bg-[#C59B6D] text-[#320700] text-xs uppercase tracking-[0.2em] font-semibold"
                >
                  Send Enquiry
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {featuredSpaces.map((space) => (
                  <SpaceCard key={space.slug} space={space} />
                ))}
              </div>
            )}
          </div>
        </section>

        {/* 5. CITY DIRECTORY PREVIEW */}
        <section
          id="cities"
          className="section-deferred py-20 sm:py-24 px-6 sm:px-12 max-w-7xl mx-auto border-t border-[#F6EAD8]/15"
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <span className="text-[11px] font-mono uppercase tracking-[0.32em] text-[#C59B6D] block mb-2">
                City Directories • प्रमुख शहर
              </span>
              <h2
                className="text-3xl sm:text-4xl font-normal text-[#F6EAD8]"
                style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
              >
                Browse by Commercial Hub
              </h2>
            </div>
            <Link
              href="/cities"
              className="text-xs font-mono uppercase tracking-[0.22em] text-[#C59B6D] hover:text-[#F6EAD8] transition-colors"
            >
              View Full Directory →
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {cities.map((city) => {
              const count = allSpaces.filter((s) => s.city === city.slug).length;
              return (
                <Link
                  key={city.slug}
                  href={`/cities/${city.slug}`}
                  className="group p-6 bg-[#320700]/75 border border-[#F6EAD8]/15 hover:border-[#C59B6D]/60 transition-all flex items-center justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#C59B6D] flex items-center gap-1.5">
                      <MapPin className="w-3 h-3" />
                      <span>{city.regionLabel}</span>
                    </div>
                    <h3
                      className="text-2xl font-normal text-[#F6EAD8] group-hover:text-[#C59B6D] transition-colors"
                      style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
                    >
                      {city.name}
                    </h3>
                    <p className="text-xs text-[#F6EAD8]/70 font-light">{city.tagline}</p>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-lg font-mono text-[#C59B6D] block">
                      {String(count).padStart(2, "0")}
                    </span>
                    <span className="text-[10px] font-mono uppercase tracking-widest text-[#F6EAD8]/60">
                      Spaces
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* 6. PARTNER LANDING CTA BANNER */}
        <section className="py-16 sm:py-20 bg-[#320700] border-y border-[#F6EAD8]/15 px-6 sm:px-12">
          <div className="max-w-7xl mx-auto flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
            <div className="space-y-3 max-w-2xl">
              <span className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.28em] text-[#C59B6D]">
                <Building2 className="w-4 h-4" />
                <span>Partner with Tatva</span>
              </span>
              <h2
                className="text-2xl sm:text-4xl font-normal text-[#F6EAD8]"
                style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
              >
                Own or Operate a Commercial Space?
              </h2>
              <p className="text-sm text-[#F6EAD8]/75 font-light leading-relaxed">
                List your virtual office centre, coworking floor, executive meeting rooms, or private suites with Tatva to receive curated, vertical-tagged corporate enquiries.
              </p>
            </div>
            <Link
              href="/list-your-space"
              className="px-8 py-4 bg-[#C59B6D] text-[#320700] hover:bg-[#F6EAD8] text-xs uppercase tracking-[0.24em] font-semibold transition-colors inline-flex items-center gap-2 shrink-0"
            >
              <span>List Your Space</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </section>

        {/* 7. EXISTING TATVA INTERIOR DESIGN SECTION (PRESERVED) */}
        <div id="interior-design" className="scroll-mt-20">
          <div className="py-12 px-6 sm:px-12 bg-[#3B0700] border-b border-[#F6EAD8]/15">
            <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="text-[11px] font-mono uppercase tracking-[0.32em] text-[#C59B6D] block mb-1">
                  Tatva Interior Architecture Studio • वास्तुकला एवं इंटीरियर
                </span>
                <p className="text-sm text-[#F6EAD8]/80 font-light">
                  Bespoke design-only, coordinated execution, and turnkey commercial &amp; residential interiors.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/gallery"
                  className="px-5 py-2.5 border border-[#F6EAD8]/30 text-[#F6EAD8] hover:border-[#F6EAD8] text-[11px] uppercase tracking-[0.2em] transition-colors"
                >
                  View Portfolio Gallery
                </Link>
                <Link
                  href="/enquire?vertical=interior-design"
                  className="px-5 py-2.5 bg-[#C59B6D] text-[#320700] hover:bg-[#F6EAD8] text-[11px] uppercase tracking-[0.2em] font-semibold transition-colors"
                >
                  Send Enquiry
                </Link>
              </div>
            </div>
          </div>

          {/* STUDIO PHILOSOPHY & ABOUT BLOCK */}
          <section
            id="studio-intro"
            className="section-deferred relative py-28 sm:py-36 px-6 sm:px-12 max-w-7xl mx-auto"
          >
            <div
              aria-hidden="true"
              className="absolute top-12 right-6 sm:right-16 text-[120px] sm:text-[220px] font-bold text-[#F6EAD8]/[0.03] select-none pointer-events-none"
              style={{
                fontFamily:
                  "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans Devanagari', 'Mangal', serif",
              }}
            >
              तत्व
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
              <div className="lg:col-span-5">
                <span className="inline-block text-[11px] uppercase tracking-[0.35em] text-[#C59B6D] font-medium mb-4">
                  About TATTVA • तत्व परिचय
                </span>
                <h2
                  className="text-3xl sm:text-5xl font-normal tracking-tight text-[#F6EAD8] leading-[1.15] mb-6"
                  style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
                >
                  {ABOUT_TATTVA_CONTENT.title}
                </h2>
                <p className="text-xs sm:text-sm tracking-[0.25em] text-[#C59B6D] uppercase font-light">
                  {ABOUT_TATTVA_CONTENT.tagline}
                </p>
              </div>

              <div className="lg:col-span-7 space-y-6 text-[#F6EAD8]/85 font-light text-base sm:text-lg leading-relaxed">
                {ABOUT_TATTVA_CONTENT.paragraphs.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
            </div>
          </section>

          {/* SERVICE HIGHLIGHTS (4 CARDS) */}
          <section
            id="services"
            className="section-deferred py-24 sm:py-32 bg-[#3B0700]/70 border-t border-[#F6EAD8]/15"
          >
            <div className="max-w-7xl mx-auto px-6 sm:px-12">
              <div className="flex flex-col md:flex-row md:items-end justify-between mb-16 gap-6">
                <div>
                  <span className="text-[11px] uppercase tracking-[0.35em] text-[#C59B6D] font-medium block mb-3">
                    Capabilities &amp; Craft
                  </span>
                  <h2 className="text-3xl sm:text-4xl font-light text-[#F6EAD8] tracking-wide">
                    Architectural Disciplines
                  </h2>
                </div>
                <p className="text-xs uppercase tracking-[0.25em] text-[#F6EAD8]/70 max-w-md">
                  From structural conceptualization to bespoke artisan millwork, we manage the entire spatial lifecycle.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
                <div className="group relative bg-[#4A0A00] border border-[#F6EAD8]/15 p-8 transition-all duration-300 hover:border-[#F6EAD8]/50 hover:-translate-y-1 shadow-md">
                  <div className="text-[#C59B6D] text-xs font-mono mb-4 tracking-widest">
                    01 // RESIDENTIAL
                  </div>
                  <h3 className="text-xl font-light text-[#F6EAD8] mb-3">
                    Bespoke Residential Sanctuaries
                  </h3>
                  <p className="text-sm text-[#F6EAD8]/75 font-light leading-relaxed mb-6">
                    Penthouses, ancestral villas, and intimate urban flats designed around natural light, acoustic calm, and heirloom joinery.
                  </p>
                  <div className="pt-4 border-t border-[#F6EAD8]/10 text-[11px] uppercase tracking-[0.2em] text-[#F6EAD8]/60 space-y-1">
                    <div>• Master Suite Spatial Planning</div>
                    <div>• Custom Teakwood Joinery</div>
                    <div>• Integrated Daylighting</div>
                  </div>
                </div>

                <div className="group relative bg-[#4A0A00] border border-[#F6EAD8]/15 p-8 transition-all duration-300 hover:border-[#F6EAD8]/50 hover:-translate-y-1 shadow-md">
                  <div className="text-[#C59B6D] text-xs font-mono mb-4 tracking-widest">
                    02 // COMMERCIAL
                  </div>
                  <h3 className="text-xl font-light text-[#F6EAD8] mb-3">
                    Commercial &amp; Experiential
                  </h3>
                  <p className="text-sm text-[#F6EAD8]/75 font-light leading-relaxed mb-6">
                    Signature flagship boutiques, executive boardrooms, and atmospheric hospitality lounges that communicate prestige.
                  </p>
                  <div className="pt-4 border-t border-[#F6EAD8]/10 text-[11px] uppercase tracking-[0.2em] text-[#F6EAD8]/60 space-y-1">
                    <div>• Flagship Retail Environments</div>
                    <div>• Bespoke Reception Lounges</div>
                    <div>• Brand Identity Translation</div>
                  </div>
                </div>

                <div className="group relative bg-[#4A0A00] border border-[#F6EAD8]/15 p-8 transition-all duration-300 hover:border-[#F6EAD8]/50 hover:-translate-y-1 shadow-md">
                  <div className="text-[#C59B6D] text-xs font-mono mb-4 tracking-widest">
                    03 // TURNKEY
                  </div>
                  <h3 className="text-xl font-light text-[#F6EAD8] mb-3">
                    Turnkey Design-Build Execution
                  </h3>
                  <p className="text-sm text-[#F6EAD8]/75 font-light leading-relaxed mb-6">
                    Single-point accountability from foundation MEP and structural detailing to the final hand-stitched linen curtain.
                  </p>
                  <div className="pt-4 border-t border-[#F6EAD8]/10 text-[11px] uppercase tracking-[0.2em] text-[#F6EAD8]/60 space-y-1">
                    <div>• 3D Photorealistic Previews</div>
                    <div>• Rigorous On-Site Supervision</div>
                    <div>• Guaranteed Turnkey Handover</div>
                  </div>
                </div>

                <div className="group relative bg-[#4A0A00] border border-[#F6EAD8]/15 p-8 transition-all duration-300 hover:border-[#F6EAD8]/50 hover:-translate-y-1 shadow-md">
                  <div className="text-[#C59B6D] text-xs font-mono mb-4 tracking-widest">
                    04 // HERITAGE &amp; CRAFT
                  </div>
                  <h3 className="text-xl font-light text-[#F6EAD8] mb-3">
                    Heritage Restoration &amp; Craft
                  </h3>
                  <p className="text-sm text-[#F6EAD8]/75 font-light leading-relaxed mb-6">
                    Revitalizing historical architectural properties with Indian stone-cutters, brass turners, and master lime plasterers.
                  </p>
                  <div className="pt-4 border-t border-[#F6EAD8]/10 text-[11px] uppercase tracking-[0.2em] text-[#F6EAD8]/60 space-y-1">
                    <div>• Thikri Mirror &amp; Brass Detailing</div>
                    <div>• Breathable Lime-Mortar Walls</div>
                    <div>• Reclaimed Wood Preservation</div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* MATERIAL SYMPHONY */}
          <section
            id="materiality"
            className="section-deferred py-24 sm:py-32 px-6 sm:px-12 max-w-7xl mx-auto border-t border-[#F6EAD8]/15"
          >
            <div className="text-center max-w-2xl mx-auto mb-16">
              <span className="text-[11px] uppercase tracking-[0.35em] text-[#C59B6D] font-medium block mb-3">
                Sensory Palette • स्पर्श
              </span>
              <h2 className="text-3xl sm:text-4xl font-light text-[#F6EAD8] tracking-wide mb-4">
                The Material Symphony
              </h2>
              <p className="text-sm text-[#F6EAD8]/75 font-light leading-relaxed">
                We celebrate living, tactile surfaces that gain character and warmth across decades.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="border border-[#F6EAD8]/20 bg-[#350700] p-6 text-center">
                <div className="w-12 h-12 mx-auto mb-4 rounded-full border border-[#C59B6D]/40 flex items-center justify-center text-[#C59B6D] text-sm font-serif">
                  I
                </div>
                <h4 className="text-lg font-light text-[#F6EAD8] mb-2">
                  Reclaimed Teak &amp; Rosewood
                </h4>
                <p className="text-xs text-[#F6EAD8]/70 leading-relaxed font-light">
                  Seasoned timber salvaged from heritage homes, finished with organic cold-pressed beeswax.
                </p>
              </div>

              <div className="border border-[#F6EAD8]/20 bg-[#350700] p-6 text-center">
                <div className="w-12 h-12 mx-auto mb-4 rounded-full border border-[#C59B6D]/40 flex items-center justify-center text-[#C59B6D] text-sm font-serif">
                  II
                </div>
                <h4 className="text-lg font-light text-[#F6EAD8] mb-2">
                  Chuna &amp; Hydraulic Lime
                </h4>
                <p className="text-xs text-[#F6EAD8]/70 leading-relaxed font-light">
                  Hand-troweled multi-coat lime plaster offering breathable, naturally antimicrobial wall finishes.
                </p>
              </div>

              <div className="border border-[#F6EAD8]/20 bg-[#350700] p-6 text-center">
                <div className="w-12 h-12 mx-auto mb-4 rounded-full border border-[#C59B6D]/40 flex items-center justify-center text-[#C59B6D] text-sm font-serif">
                  III
                </div>
                <h4 className="text-lg font-light text-[#F6EAD8] mb-2">
                  Chiseled Indian Stones
                </h4>
                <p className="text-xs text-[#F6EAD8]/70 leading-relaxed font-light">
                  Rough-sawn Dholpur sandstone, honed Jaisalmer yellow stone, and textured Kadappa black slabs.
                </p>
              </div>

              <div className="border border-[#F6EAD8]/20 bg-[#350700] p-6 text-center">
                <div className="w-12 h-12 mx-auto mb-4 rounded-full border border-[#C59B6D]/40 flex items-center justify-center text-[#C59B6D] text-sm font-serif">
                  IV
                </div>
                <h4 className="text-lg font-light text-[#F6EAD8] mb-2">
                  Hand-Turned Brass Hardware
                </h4>
                <p className="text-xs text-[#F6EAD8]/70 leading-relaxed font-light">
                  Raw, unlacquered brass handles and joinery forged by generational metalsmiths in Moradabad.
                </p>
              </div>
            </div>
          </section>

          {/* PACKAGES & PRICING */}
          <PricingSection />
        </div>

        {/* 8. CONTACT & UNIFIED ENQUIRY SECTION */}
        <section
          id="contact"
          className="section-deferred py-24 sm:py-32 bg-[#320700] border-t border-[#F6EAD8]/15"
        >
          <div className="max-w-7xl mx-auto px-6 sm:px-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16">
              <div className="lg:col-span-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-3 mb-6">
                    <span
                      className="text-4xl font-bold tracking-normal text-[#F6EAD8]"
                      style={{
                        fontFamily:
                          "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans Devanagari', 'Mangal', serif",
                      }}
                    >
                      तत्व
                    </span>
                    <span className="text-xs tracking-[0.35em] text-[#F6EAD8]/80 font-medium uppercase">
                      TATVA STUDIO &amp; MARKETPLACE
                    </span>
                  </div>

                  <h3 className="text-2xl sm:text-3xl font-light text-[#F6EAD8] leading-tight mb-4">
                    Begin the Dialogue
                  </h3>
                  <p className="text-sm text-[#F6EAD8]/80 font-light leading-relaxed mb-8">
                    Whether you need a virtual business address, coworking seats, an executive boardroom, a managed private office, or bespoke interior architecture—send an enquiry or request a booking and our team will share tailored options.
                  </p>

                  <div className="space-y-4 text-xs tracking-wider uppercase text-[#F6EAD8]/75">
                    <div>
                      <span className="text-[#C59B6D] block font-semibold mb-1">
                        Studio Headquarters
                      </span>
                      <p className="normal-case font-light text-sm text-[#F6EAD8]/90">
                        Level 4, The Art Guild House, Phoenix Market City, Kurla West, Mumbai 400070
                      </p>
                    </div>

                    <div>
                      <span className="text-[#C59B6D] block font-semibold mb-1">
                        Regional Studios
                      </span>
                      <p className="normal-case font-light text-sm text-[#F6EAD8]/90">
                        Golf Course Road (Gurugram) • 12th Main Indiranagar (Bengaluru)
                      </p>
                    </div>

                    <div>
                      <span className="text-[#C59B6D] block font-semibold mb-1">
                        Direct Enquiries
                      </span>
                      <p className="normal-case font-light text-sm text-[#F6EAD8]/90">
                        concierge@tatvadesign.in • +91 (022) 6820 9000
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-8 pt-8 border-t border-[#F6EAD8]/15">
                  <p className="text-[11px] uppercase tracking-[0.25em] text-[#C59B6D]">
                    Ghar Ko Do Naya Roop • Workspaces &amp; Interiors Nationwide
                  </p>
                </div>
              </div>

              <div className="lg:col-span-7">
                <EnquiryForm
                  defaultVertical="virtual-addresses"
                  cities={cities}
                  spaces={allSpaces}
                />
              </div>
            </div>
          </div>
        </section>

        {/* 9. FOOTER */}
        <SiteFooter />
      </div>
    </main>
  );
}
