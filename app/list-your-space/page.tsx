import type { Metadata } from "next";
import Link from "next/link";
import { Building2, Check, Sparkles, ArrowRight } from "lucide-react";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";
import { PartnerApplicationForm } from "@/components/forms/partner-application-form";
import { VERTICALS } from "@/lib/spaces";
import { getActiveCities } from "@/lib/marketplace-queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "List Your Space | Tatva Partner Network",
  description:
    "Partner with Tatva to showcase your virtual offices, coworking floors, executive meeting rooms, and private office suites to curated corporate and founder demand.",
  alternates: { canonical: "/list-your-space" },
};

const PARTNER_STEPS = [
  {
    num: "01",
    title: "Submit Application & Private Files",
    description:
      "Share your address, capacity, available verticals, and upload private KYC documents and property photos.",
  },
  {
    num: "02",
    title: "Concierge & Security Review",
    description:
      "Uploaded files are scanned and stored privately; our onboarding team verifies compliance and property details.",
  },
  {
    num: "03",
    title: "Admin Approval & Publishing",
    description:
      "Listings go live only after admin review and approval across Tatva's vertical and city directories.",
  },
  {
    num: "04",
    title: "Receive Qualified Enquiries",
    description:
      "Every incoming enquiry and booking request carries a tracked reference ID and vertical-specific brief.",
  },
];

const PARTNER_BENEFITS = [
  "Curated demand across Virtual Addresses, Coworking, Meeting Rooms, and Private Offices",
  "Structured vertical-tagged enquiries with seat counts, dates, and entity requirements upfront",
  "Private, non-public handling of KYC documents and compliance records",
  "Optional interior design & turnkey upgrade support from Tatva Architecture Studio",
];

export default async function ListYourSpacePage() {
  const cities = await getActiveCities();

  return (
    <div className="min-h-screen bg-[#4A0A00] text-[#F6EAD8] bg-tatva-grain flex flex-col">
      <SiteHeader />

      {/* Partner Hero */}
      <section className="border-b border-[#F6EAD8]/15 bg-[#3B0700]/70">
        <div className="max-w-7xl mx-auto px-6 sm:px-12 py-16 sm:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <span className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.3em] text-[#C59B6D]">
              <Building2 className="w-4 h-4" />
              <span>Tatva Supply Network • साझेदार</span>
            </span>

            <h1
              className="text-4xl sm:text-6xl font-normal text-[#F6EAD8] leading-[1.08]"
              style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
            >
              List Your Space with Tatva
            </h1>

            <p className="text-sm sm:text-base text-[#F6EAD8]/80 font-light leading-relaxed max-w-2xl">
              Whether you operate a Grade-A business centre, a boutique coworking floor, an executive boardroom, or a commercial floor plate ready for private suites—partner with Tatva to connect with high-intent founders and enterprise teams.
            </p>

            <ul className="space-y-2.5 text-xs sm:text-sm text-[#F6EAD8]/85 font-light">
              {PARTNER_BENEFITS.map((benefit, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#C59B6D] shrink-0 mt-0.5" />
                  <span>{benefit}</span>
                </li>
              ))}
            </ul>

            <div className="p-4 bg-[#320700]/85 border border-[#C59B6D]/45 text-xs text-[#F6EAD8]/85 leading-relaxed space-y-1">
              <strong className="text-[#C59B6D] uppercase tracking-wider font-mono block">
                Registration Fee &amp; Offline Onboarding Path
              </strong>
              <p>
                A <strong className="text-[#F6EAD8]">one-time registration fee</strong> applies for approved space onboarding. No online payment is collected on this site — your application starts on the <strong className="text-[#F6EAD8]">Payment Pending / Contact Tatva</strong> path, and the exact amount and package are shared by Tatva before any payment.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <a
                href="#partner-application"
                className="px-7 py-3.5 bg-[#C59B6D] text-[#320700] hover:bg-[#F6EAD8] text-xs uppercase tracking-[0.22em] font-semibold transition-colors inline-flex items-center gap-2"
              >
                <span>Apply to List Your Space</span>
                <ArrowRight className="w-4 h-4" />
              </a>
              <Link
                href="/#interior-design"
                className="px-7 py-3.5 border border-[#F6EAD8]/30 text-[#F6EAD8] hover:border-[#F6EAD8] text-xs uppercase tracking-[0.22em] transition-colors"
              >
                Need Space Fit-Out? Explore Tatva Studio
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="bg-[#320700] border border-[#C59B6D]/40 p-8 space-y-6 shadow-2xl">
              <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-[0.25em] text-[#C59B6D]">
                <Sparkles className="w-4 h-4" />
                <span>Supported Verticals</span>
              </div>

              <div className="space-y-4">
                {VERTICALS.map((v) => (
                  <div
                    key={v.slug}
                    className="p-4 bg-[#4A0A00]/80 border border-[#F6EAD8]/15 flex items-start justify-between gap-4"
                  >
                    <div>
                      <div className="text-xs font-mono text-[#C59B6D] mb-0.5">
                        {v.number} {"//"} {v.tag}
                      </div>
                      <div className="text-sm font-medium text-[#F6EAD8]">{v.title}</div>
                      <p className="text-xs text-[#F6EAD8]/70 font-light mt-1">{v.tagline}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How Onboarding Works */}
      <section className="py-16 sm:py-20 px-6 sm:px-12 max-w-7xl mx-auto w-full">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-[11px] font-mono uppercase tracking-[0.3em] text-[#C59B6D] block mb-2">
            Verified Onboarding Flow
          </span>
          <h2
            className="text-3xl sm:text-4xl font-normal text-[#F6EAD8]"
            style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
          >
            How Partner Onboarding Works
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {PARTNER_STEPS.map((step) => (
            <div
              key={step.num}
              className="bg-[#320700]/75 border border-[#F6EAD8]/15 p-6 space-y-3"
            >
              <span className="text-2xl font-mono text-[#C59B6D] block">{step.num}</span>
              <h3 className="text-base font-medium text-[#F6EAD8]">{step.title}</h3>
              <p className="text-xs text-[#F6EAD8]/75 font-light leading-relaxed">
                {step.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Partner Application Form */}
      <section
        id="partner-application"
        className="py-16 sm:py-24 bg-[#320700] border-t border-[#F6EAD8]/15 px-6 sm:px-12"
      >
        <div className="max-w-4xl mx-auto">
          <PartnerApplicationForm cities={cities} />
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
