"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";

const NAV_LINKS = [
  { href: "/virtual-addresses", label: "Virtual Addresses" },
  { href: "/coworking-spaces", label: "Coworking" },
  { href: "/meeting-rooms", label: "Meeting Rooms" },
  { href: "/private-offices", label: "Private Offices" },
  { href: "/cities", label: "Cities" },
  { href: "/#interior-design", label: "Interior Design" },
  { href: "/gallery", label: "Gallery" },
  { href: "/blog", label: "Blog" },
  { href: "/list-your-space", label: "List Your Space" },
];

export function SiteHeader({
  sticky = true,
  className = "",
}: {
  sticky?: boolean;
  className?: string;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header
      className={`${
        sticky ? "sticky top-0 z-50 bg-[#3B0700]/92 backdrop-blur-md border-b border-[#F6EAD8]/15" : "relative z-40"
      } w-full px-5 sm:px-10 py-4 ${className}`}
    >
      <div className="max-w-[1560px] mx-auto flex items-center justify-between gap-4">
        {/* Brand Wordmark */}
        <Link
          href="/"
          className="flex flex-col items-start leading-none group shrink-0"
          onClick={() => setMobileOpen(false)}
        >
          <span
            className="text-2xl sm:text-3xl font-bold tracking-normal text-[#F6EAD8] drop-shadow-md"
            style={{
              fontFamily:
                "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans Devanagari', 'Mangal', serif",
            }}
          >
            तत्व
          </span>
          <span className="text-[10px] tracking-[0.35em] text-[#F6EAD8]/80 font-medium mt-1 uppercase">
            TATVA
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav
          aria-label="Primary Navigation"
          className="hidden xl:flex items-center gap-6 text-[11px] tracking-[0.2em] text-[#F6EAD8]/80 font-medium uppercase"
        >
          {NAV_LINKS.map((item) => {
            const isActive =
              item.href !== "/#interior-design" &&
              (pathname === item.href || pathname?.startsWith(`${item.href}/`));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`whitespace-nowrap transition-colors hover:text-[#F6EAD8] ${
                  isActive ? "text-[#C59B6D]" : ""
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            href="/enquire"
            className="inline-flex items-center justify-center px-4 py-2 text-[10px] sm:text-[11px] uppercase tracking-[0.2em] font-semibold bg-[#C59B6D] text-[#320700] hover:bg-[#F6EAD8] transition-all duration-300 whitespace-nowrap"
          >
            Send Enquiry
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileOpen}
            className="xl:hidden p-2 border border-[#F6EAD8]/25 text-[#F6EAD8] hover:border-[#C59B6D] hover:text-[#C59B6D] transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Drawer */}
      {mobileOpen && (
        <div className="xl:hidden mt-4 pt-4 border-t border-[#F6EAD8]/15 bg-[#320700]/98 p-4 space-y-2">
          <nav className="flex flex-col space-y-1">
            {NAV_LINKS.map((item) => {
              const isActive =
                item.href !== "/#interior-design" &&
                (pathname === item.href || pathname?.startsWith(`${item.href}/`));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`py-2.5 px-3 text-xs uppercase tracking-[0.22em] border-b border-[#F6EAD8]/10 transition-colors ${
                    isActive
                      ? "text-[#C59B6D] bg-[#4A0A00]/60"
                      : "text-[#F6EAD8]/85 hover:text-[#F6EAD8] hover:bg-[#4A0A00]/40"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/enquire"
              onClick={() => setMobileOpen(false)}
              className="mt-3 py-3 px-4 text-center text-xs uppercase tracking-[0.24em] font-semibold bg-[#C59B6D] text-[#320700] hover:bg-[#F6EAD8] transition-colors"
            >
              Send Enquiry
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
