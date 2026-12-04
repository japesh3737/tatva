"use client";

import React from "react";
import Link from "next/link";
import { CITIES, VERTICALS } from "@/lib/spaces";

export function SiteFooter() {
  const scrollToTop = () => {
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <footer className="py-16 px-6 sm:px-12 border-t border-[#F6EAD8]/15 bg-[#2A0600] text-[#F6EAD8]">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-[#F6EAD8]/15">
          {/* Brand */}
          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-center gap-3">
              <span
                className="text-3xl font-bold tracking-normal text-[#F6EAD8]"
                style={{
                  fontFamily:
                    "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans Devanagari', 'Mangal', serif",
                }}
              >
                तत्व
              </span>
              <span className="text-xs tracking-[0.35em] text-[#F6EAD8]/80 font-medium uppercase">
                TATVA
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[#F6EAD8]/75 font-light leading-relaxed max-w-sm">
              Curated workspaces and bespoke commercial interior architecture across India&apos;s prime business corridors. All quotes are tailored and shared on enquiry.
            </p>
            <div className="pt-2">
              <Link
                href="/enquire"
                className="inline-block px-5 py-2.5 bg-[#C59B6D] text-[#320700] hover:bg-[#F6EAD8] text-[11px] uppercase tracking-[0.22em] font-semibold transition-colors"
              >
                Send Enquiry
              </Link>
            </div>
          </div>

          {/* Workspace Verticals */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-[11px] uppercase tracking-[0.28em] text-[#C59B6D] font-mono">
              Workspaces
            </h4>
            <ul className="space-y-2 text-xs text-[#F6EAD8]/80 font-light">
              {VERTICALS.map((v) => (
                <li key={v.slug}>
                  <Link href={v.route} className="hover:text-[#C59B6D] transition-colors">
                    {v.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Cities */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-[11px] uppercase tracking-[0.28em] text-[#C59B6D] font-mono">
              Cities
            </h4>
            <ul className="space-y-2 text-xs text-[#F6EAD8]/80 font-light">
              <li>
                <Link href="/cities" className="hover:text-[#C59B6D] transition-colors">
                  All Cities
                </Link>
              </li>
              {CITIES.map((city) => (
                <li key={city.slug}>
                  <Link
                    href={`/cities/${city.slug}`}
                    className="hover:text-[#C59B6D] transition-colors"
                  >
                    {city.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Studio & Partners */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-[11px] uppercase tracking-[0.28em] text-[#C59B6D] font-mono">
              Studio &amp; Partners
            </h4>
            <ul className="space-y-2 text-xs text-[#F6EAD8]/80 font-light">
              <li>
                <Link href="/#interior-design" className="hover:text-[#C59B6D] transition-colors">
                  Tatva Interior Design
                </Link>
              </li>
              <li>
                <Link href="/#pricing" className="hover:text-[#C59B6D] transition-colors">
                  Interior Design Packages
                </Link>
              </li>
              <li>
                <Link href="/gallery" className="hover:text-[#C59B6D] transition-colors">
                  Project Gallery
                </Link>
              </li>
              <li>
                <Link href="/blog" className="hover:text-[#C59B6D] transition-colors">
                  Tatva Journal (Blog)
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-[#C59B6D] transition-colors">
                  Contact Studio
                </Link>
              </li>
              <li>
                <Link href="/list-your-space" className="hover:text-[#C59B6D] transition-colors">
                  List Your Space (Partners)
                </Link>
              </li>
              <li>
                <Link href="/enquire" className="hover:text-[#C59B6D] transition-colors">
                  Send Enquiry
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="space-y-2 text-center sm:text-left">
            <div className="text-[11px] tracking-widest text-[#F6EAD8]/55 uppercase">
              © {new Date().getFullYear()} TATVA • WORKSPACES &amp; INTERIOR ARCHITECTURE. ALL RIGHTS RESERVED.
            </div>
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 text-[11px] text-[#F6EAD8]/65">
              <Link href="/legal/privacy-policy" className="hover:text-[#C59B6D] transition-colors">
                Privacy Notice
              </Link>
              <Link href="/legal/terms-of-use" className="hover:text-[#C59B6D] transition-colors">
                Terms of Use
              </Link>
              <Link href="/legal/partner-agreement" className="hover:text-[#C59B6D] transition-colors">
                Partner Agreement
              </Link>
              <Link href="/legal/refund-policy" className="hover:text-[#C59B6D] transition-colors">
                Refund Policy
              </Link>
              <Link href="/admin" className="hover:text-[#C59B6D] transition-colors font-mono">
                Admin Operations
              </Link>
            </div>
          </div>

          <button
            type="button"
            onClick={scrollToTop}
            className="text-[10px] uppercase tracking-[0.25em] text-[#F6EAD8]/80 hover:text-[#F6EAD8] border border-[#F6EAD8]/20 px-3 py-1.5 transition-colors cursor-pointer"
          >
            Back to Top ↑
          </button>
        </div>
      </div>
    </footer>
  );
}
