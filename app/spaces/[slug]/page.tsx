import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, MapPin, ShieldCheck, ArrowLeft, Layers } from "lucide-react";
import { getVerticalBySlug } from "@/lib/spaces";
import {
  getActiveCities,
  getActiveCityBySlug,
  getPublishedSpaceBySlug,
  getPublishedSpaces,
} from "@/lib/marketplace-queries";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";
import { SpaceGallery } from "@/components/marketplace/space-gallery";
import { SpaceCard } from "@/components/marketplace/space-card";
import { EnquiryForm } from "@/components/forms/enquiry-form";
import { LazyLocationMap } from "@/components/marketplace/lazy-location-map";
import { PageViewTracker } from "@/components/analytics/page-view-tracker";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const space = await getPublishedSpaceBySlug(slug);
  if (!space) {
    return { title: "Space Not Found | Tatva Workspaces" };
  }
  return {
    title: `${space.name} | Tatva Workspaces`,
    description: space.summary,
    alternates: { canonical: `/spaces/${space.slug}` },
  };
}

const SPEC_LABELS: Record<string, string> = {
  registrationSupport: "Registration Support",
  documentTurnaround: "Documentation",
  mailHandling: "Mail & Courier",
  accessHours: "Operating Hours",
  seatingModes: "Seating Formats",
  connectivity: "Connectivity",
  acoustics: "Acoustics",
  capacity: "Capacity",
  avSetup: "AV & Conferencing",
  catering: "Hospitality & Catering",
  bookingFormats: "Session Formats",
  configuration: "Suite Configuration",
  customisation: "Customisation",
  tenure: "Tenure",
  moveIn: "Move-In Readiness",
};

export default async function SpaceDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const space = await getPublishedSpaceBySlug(slug);
  if (!space) {
    notFound();
  }

  const vertical = getVerticalBySlug(space.vertical)!;
  const [city, allCities, allPublished] = await Promise.all([
    getActiveCityBySlug(space.city),
    getActiveCities(),
    getPublishedSpaces(),
  ]);

  const relatedSpaces = allPublished
    .filter(
      (s) =>
        s.slug !== space.slug &&
        (s.city === space.city || s.vertical === space.vertical)
    )
    .slice(0, 3);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Place",
    name: space.name,
    description: space.summary,
    address: {
      "@type": "PostalAddress",
      streetAddress: space.addressLine,
      addressLocality: space.cityName,
      addressCountry: "IN",
    },
  };

  const va = space.virtualAddressCapabilities;

  return (
    <div className="min-h-screen bg-[#4A0A00] text-[#F6EAD8] bg-tatva-grain flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <PageViewTracker
        event="listing_view"
        params={{
          listingSlug: space.slug,
          vertical: space.vertical,
          city: space.city,
        }}
      />
      <SiteHeader />

      {/* Breadcrumbs */}
      <div className="border-b border-[#F6EAD8]/15 bg-[#3B0700]/70">
        <div className="max-w-7xl mx-auto px-6 sm:px-12 py-4 flex flex-wrap items-center gap-2 text-xs font-mono text-[#F6EAD8]/70">
          <Link href="/" className="hover:text-[#C59B6D] transition-colors">
            Home
          </Link>
          <span>/</span>
          <Link href={vertical.route} className="hover:text-[#C59B6D] transition-colors">
            {vertical.title}
          </Link>
          <span>/</span>
          {city ? (
            <Link href={`/cities/${city.slug}`} className="hover:text-[#C59B6D] transition-colors">
              {city.name}
            </Link>
          ) : (
            <span>{space.cityName}</span>
          )}
          <span>/</span>
          <span className="text-[#C59B6D] truncate">{space.name}</span>
        </div>
      </div>

      {/* Main Content */}
      <section className="py-12 sm:py-16 px-6 sm:px-12 max-w-7xl mx-auto w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          {/* Left 7: Gallery & Details */}
          <div className="lg:col-span-7 space-y-10">
            <div>
              <div className="flex flex-wrap items-center gap-3 mb-3">
                <Link
                  href={vertical.route}
                  className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#320700] border border-[#C59B6D]/45 text-[10px] font-mono uppercase tracking-widest text-[#C59B6D]"
                >
                  <Layers className="w-3 h-3" />
                  <span>{vertical.title}</span>
                </Link>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#320700] border border-[#F6EAD8]/20 text-[10px] font-mono uppercase tracking-widest text-[#F6EAD8]/85">
                  <MapPin className="w-3 h-3 text-[#C59B6D]" />
                  <span>
                    {space.microMarket}, {space.cityName}
                  </span>
                </span>
                {space.isPlaceholder && (
                  <span className="px-3 py-1 bg-[#320700] border border-[#F6EAD8]/25 text-[10px] font-mono uppercase tracking-widest text-[#F6EAD8]/75">
                    Sample Placeholder Listing
                  </span>
                )}
              </div>

              <h1
                className="text-3xl sm:text-5xl font-normal text-[#F6EAD8] mb-3"
                style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
              >
                {space.name}
              </h1>

              <p className="text-xs sm:text-sm font-mono text-[#F6EAD8]/65">{space.addressLine}</p>
            </div>

            <SpaceGallery images={space.images} title={space.name} />

            {/* Overview */}
            <div className="bg-[#3B0700]/75 border border-[#F6EAD8]/15 p-6 sm:p-8 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#F6EAD8]/15 pb-4">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-[0.25em] text-[#C59B6D] block">
                    Capacity &amp; Format
                  </span>
                  <div className="text-base font-medium text-[#F6EAD8] mt-0.5">
                    {space.capacityLabel}
                  </div>
                </div>
                <div className="sm:text-right">
                  <span className="text-[10px] font-mono uppercase tracking-[0.25em] text-[#C59B6D] block">
                    Pricing
                  </span>
                  <div className="text-sm font-mono text-[#F6EAD8] mt-0.5">{space.pricingNote}</div>
                </div>
              </div>

              <p className="text-sm sm:text-base text-[#F6EAD8]/85 font-light leading-relaxed">
                {space.summary}
              </p>

              <div className="p-4 bg-[#320700]/80 border-l-2 border-[#C59B6D] flex items-start gap-3 text-xs text-[#F6EAD8]/85 font-light">
                <ShieldCheck className="w-4 h-4 text-[#C59B6D] shrink-0 mt-0.5" />
                <span>
                  {space.availabilityLabel}. Enquire for pricing — final commercial terms and availability are shared directly after reviewing your enquiry or booking request.
                </span>
              </div>
            </div>

            {/* Mailing Address Service & Use-Case Disclaimer */}
            {va && (
              <div className="bg-[#320700]/80 border border-[#C59B6D]/40 p-6 sm:p-8 space-y-4">
                <h2 className="text-xs font-mono uppercase tracking-[0.25em] text-[#C59B6D]">
                  Mailing Address Service Only — Use-Case Disclaimer
                </h2>
                <p className="text-xs text-[#F6EAD8]/80 font-light leading-relaxed">
                  Tatva presents a commercial mailing address service only and does not claim registered-office or GST use. Any registered-office or GST-related use is subject to provider acceptance, document verification, and applicable legal requirements.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <div className="p-4 bg-[#4A0A00] border border-[#F6EAD8]/15 space-y-1.5">
                    <div className="font-medium text-[#F6EAD8]">Mailing Address Service</div>
                    <div className="font-mono text-[10px] text-[#C59B6D] uppercase">
                      {va.mailingAddressConfirmedByProvider
                        ? "Provider Confirmed"
                        : va.mailingAddressAvailable
                        ? "Pending Provider Confirmation"
                        : "Not Offered"}
                    </div>
                    {va.mailingNotes && (
                      <p className="text-[#F6EAD8]/70 font-light">{va.mailingNotes}</p>
                    )}
                  </div>

                  <div className="p-4 bg-[#4A0A00] border border-[#F6EAD8]/15 space-y-1.5">
                    <div className="font-medium text-[#F6EAD8]">Registered-Office Request</div>
                    <div className="font-mono text-[10px] text-[#C59B6D] uppercase">
                      {va.registeredOfficeConfirmedByProvider
                        ? "Subject to KYC & Law"
                        : va.registeredOfficeAvailable
                        ? "Request Basis Only"
                        : "Not Offered"}
                    </div>
                    {va.registeredOfficeNotes && (
                      <p className="text-[#F6EAD8]/70 font-light">{va.registeredOfficeNotes}</p>
                    )}
                  </div>

                  <div className="p-4 bg-[#4A0A00] border border-[#F6EAD8]/15 space-y-1.5">
                    <div className="font-medium text-[#F6EAD8]">GST-Related Request</div>
                    <div className="font-mono text-[10px] text-[#C59B6D] uppercase">
                      {va.gstConfirmedByProvider
                        ? "Subject to KYC & Law"
                        : va.gstRegistrationAvailable
                        ? "Request Basis Only"
                        : "Not Offered"}
                    </div>
                    {va.gstNotes && <p className="text-[#F6EAD8]/70 font-light">{va.gstNotes}</p>}
                  </div>
                </div>
              </div>
            )}

            {/* Key Highlights & Specifications */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="bg-[#320700]/70 border border-[#F6EAD8]/15 p-6 space-y-4">
                <h2 className="text-xs font-mono uppercase tracking-[0.25em] text-[#C59B6D]">
                  Key Highlights
                </h2>
                <ul className="space-y-2.5 text-sm text-[#F6EAD8]/85 font-light">
                  {space.highlights.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-[#C59B6D] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="bg-[#320700]/70 border border-[#F6EAD8]/15 p-6 space-y-4">
                <h2 className="text-xs font-mono uppercase tracking-[0.25em] text-[#C59B6D]">
                  Amenities Included
                </h2>
                <div className="flex flex-wrap gap-2">
                  {space.amenities.map((amenity, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 bg-[#4A0A00] border border-[#F6EAD8]/15 text-xs text-[#F6EAD8]/85"
                    >
                      {amenity}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Specifications Table */}
            <div className="bg-[#320700]/70 border border-[#F6EAD8]/15 p-6 sm:p-8 space-y-4">
              <h2 className="text-xs font-mono uppercase tracking-[0.25em] text-[#C59B6D]">
                Space Specifications
              </h2>
              <dl className="divide-y divide-[#F6EAD8]/10">
                {Object.entries(space.specs).map(([key, value]) => (
                  <div
                    key={key}
                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs sm:text-sm"
                  >
                    <dt className="font-mono uppercase tracking-wider text-[#F6EAD8]/60">
                      {SPEC_LABELS[key] || key}
                    </dt>
                    <dd className="text-[#F6EAD8] font-light sm:text-right">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>

            {/* Lazy-loaded Map (Only loads when user clicks "Load Map") */}
            <LazyLocationMap
              addressLine={space.addressLine}
              cityName={space.cityName}
              spaceName={space.name}
            />

            <div className="pt-2">
              <Link
                href={vertical.route}
                className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.22em] text-[#C59B6D] hover:text-[#F6EAD8] transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to All {vertical.title}</span>
              </Link>
            </div>
          </div>

          {/* Right 5: Sticky Space Enquiry / Booking Request Form */}
          <div className="lg:col-span-5 lg:sticky lg:top-24">
            <EnquiryForm
              defaultVertical={space.vertical}
              defaultCity={space.city}
              defaultSpaceSlug={space.slug}
              defaultSpaceName={space.name}
              cities={allCities}
              spaces={allPublished}
              heading="Send Enquiry"
              subheading={`Send an enquiry or request a booking for ${space.name}. Our team will confirm availability and share tailored terms.`}
            />
          </div>
        </div>
      </section>

      {/* Related Spaces */}
      {relatedSpaces.length > 0 && (
        <section className="py-16 sm:py-20 bg-[#3B0700]/70 border-t border-[#F6EAD8]/15 px-6 sm:px-12">
          <div className="max-w-7xl mx-auto">
            <div className="flex items-end justify-between gap-4 mb-10">
              <div>
                <span className="text-[11px] font-mono uppercase tracking-[0.28em] text-[#C59B6D] block mb-1">
                  Explore More
                </span>
                <h2
                  className="text-2xl sm:text-4xl font-normal text-[#F6EAD8]"
                  style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
                >
                  Similar Curated Spaces
                </h2>
              </div>
              <Link
                href="/cities"
                className="text-xs font-mono uppercase tracking-[0.2em] text-[#C59B6D] hover:text-[#F6EAD8]"
              >
                All Cities →
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {relatedSpaces.map((item) => (
                <SpaceCard key={item.slug} space={item} />
              ))}
            </div>
          </div>
        </section>
      )}

      <SiteFooter />
    </div>
  );
}
