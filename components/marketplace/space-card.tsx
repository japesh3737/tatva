import React from "react";
import Image from "next/image";
import Link from "next/link";
import { MapPin, ArrowUpRight, Check } from "lucide-react";
import { SpaceListing, getVerticalBySlug } from "@/lib/spaces";

export function SpaceCard({ space }: { space: SpaceListing }) {
  const vertical = getVerticalBySlug(space.vertical);
  const enquiryHref = `/enquire?vertical=${encodeURIComponent(space.vertical)}&city=${encodeURIComponent(space.city)}&space=${encodeURIComponent(space.slug)}`;
  const va = space.virtualAddressCapabilities;

  return (
    <article className="group bg-[#4A0A00] border border-[#F6EAD8]/15 hover:border-[#C59B6D]/60 transition-all duration-300 flex flex-col justify-between shadow-xl overflow-hidden">
      <div>
        {/* Image */}
        <Link
          href={`/spaces/${space.slug}`}
          className="block relative aspect-[16/10] bg-[#320700] overflow-hidden"
        >
          <Image
            src={space.images[0] || "/project-photos/turnkey/WhatsApp Image 2026-09-24 at 8.26.16 PM.jpeg"}
            alt={space.name}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#320700]/80 via-transparent to-black/20" />

          <div className="absolute top-3 left-3 flex flex-wrap gap-2">
            <span className="px-2.5 py-1 bg-[#320700]/90 border border-[#C59B6D]/45 text-[10px] font-mono uppercase tracking-widest text-[#C59B6D] backdrop-blur-sm">
              {vertical?.shortTitle ?? space.vertical}
            </span>
            {space.isPlaceholder && (
              <span className="px-2 py-1 bg-[#320700]/90 border border-[#F6EAD8]/25 text-[9px] font-mono uppercase tracking-wider text-[#F6EAD8]/80">
                Sample Placeholder
              </span>
            )}
          </div>

          <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[#F6EAD8] bg-[#320700]/80 px-2.5 py-1 border border-[#F6EAD8]/15 backdrop-blur-sm">
              <MapPin className="w-3 h-3 text-[#C59B6D]" />
              {space.cityName}
            </span>
            <span className="text-[10px] font-mono uppercase tracking-wider text-[#C59B6D] bg-[#320700]/85 px-2.5 py-1 border border-[#C59B6D]/30 backdrop-blur-sm">
              {space.pricingNote}
            </span>
          </div>
        </Link>

        {/* Body */}
        <div className="p-6 space-y-4">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#C59B6D] mb-1">
              {space.microMarket}
            </div>
            <h3
              className="text-xl font-normal text-[#F6EAD8] group-hover:text-[#C59B6D] transition-colors leading-snug"
              style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
            >
              <Link href={`/spaces/${space.slug}`}>{space.name}</Link>
            </h3>
          </div>

          <p className="text-xs sm:text-sm text-[#F6EAD8]/75 font-light leading-relaxed line-clamp-3">
            {space.summary}
          </p>

          {va && (
            <div className="p-3 bg-[#320700]/75 border border-[#C59B6D]/25 space-y-1.5 text-[11px]">
              <div className="font-mono uppercase tracking-wider text-[#C59B6D] text-[10px]">
                Mailing Address Service (Subject to Verification)
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#F6EAD8]/80">Mailing Address</span>
                <span className="font-mono text-[10px] text-[#C59B6D]">
                  {va.mailingAddressConfirmedByProvider
                    ? "Available"
                    : va.mailingAddressAvailable
                    ? "Pending Confirmation"
                    : "Not Offered"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#F6EAD8]/80">Registered-Office Request</span>
                <span className="font-mono text-[10px] text-[#C59B6D]">
                  {va.registeredOfficeConfirmedByProvider
                    ? "Subject to KYC & Law"
                    : va.registeredOfficeAvailable
                    ? "Request Basis Only"
                    : "Not Offered"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#F6EAD8]/80">GST-Related Request</span>
                <span className="font-mono text-[10px] text-[#C59B6D]">
                  {va.gstConfirmedByProvider
                    ? "Subject to KYC & Law"
                    : va.gstRegistrationAvailable
                    ? "Request Basis Only"
                    : "Not Offered"}
                </span>
              </div>
            </div>
          )}

          <div className="pt-3 border-t border-[#F6EAD8]/10 space-y-2">
            <div className="text-[11px] font-mono uppercase tracking-wider text-[#F6EAD8]/85">
              {space.capacityLabel}
            </div>
            <ul className="space-y-1.5">
              {space.highlights.slice(0, 3).map((item, idx) => (
                <li key={idx} className="flex items-start gap-2 text-xs text-[#F6EAD8]/75 font-light">
                  <Check className="w-3.5 h-3.5 text-[#C59B6D] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Footer CTAs */}
      <div className="px-6 pb-6 pt-3 border-t border-[#F6EAD8]/10 flex items-center gap-3">
        <Link
          href={`/spaces/${space.slug}`}
          className="flex-1 py-2.5 px-3 border border-[#F6EAD8]/30 text-[#F6EAD8] hover:border-[#F6EAD8] hover:bg-[#F6EAD8]/10 text-[11px] uppercase tracking-[0.2em] font-medium text-center transition-colors inline-flex items-center justify-center gap-1.5"
        >
          <span>View Details</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
        <Link
          href={enquiryHref}
          className="flex-1 py-2.5 px-3 bg-[#C59B6D] text-[#320700] hover:bg-[#F6EAD8] text-[11px] uppercase tracking-[0.2em] font-semibold text-center transition-colors"
        >
          Send Enquiry
        </Link>
      </div>
    </article>
  );
}
