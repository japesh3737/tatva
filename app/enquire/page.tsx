import type { Metadata } from "next";
import { ShieldCheck, Tag, Clock } from "lucide-react";
import { EnquiryVertical } from "@/lib/spaces";
import {
  getActiveCities,
  getPublishedSpaceBySlug,
  getPublishedSpaces,
} from "@/lib/marketplace-queries";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";
import { EnquiryForm } from "@/components/forms/enquiry-form";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Send Enquiry or Request Booking | Tatva Workspaces & Interior Studio",
  description:
    "Send a workspace or interior design enquiry or request a booking across Virtual Addresses, Coworking Spaces, Meeting Rooms, and Private Offices.",
  alternates: { canonical: "/enquire" },
};

const VALID_ENQUIRY_VERTICALS: EnquiryVertical[] = [
  "virtual-addresses",
  "coworking-spaces",
  "meeting-rooms",
  "private-offices",
  "interior-design",
];

export default async function EnquirePage({
  searchParams,
}: {
  searchParams: Promise<{ vertical?: string; city?: string; space?: string; intent?: string }>;
}) {
  const params = await searchParams;
  const rawVertical = params.vertical ?? "";
  const defaultVertical: EnquiryVertical = VALID_ENQUIRY_VERTICALS.includes(
    rawVertical as EnquiryVertical
  )
    ? (rawVertical as EnquiryVertical)
    : "virtual-addresses";

  const [spaceObj, cities, spaces] = await Promise.all([
    params.space ? getPublishedSpaceBySlug(params.space) : null,
    getActiveCities(),
    getPublishedSpaces(),
  ]);

  const defaultCity = params.city || spaceObj?.city || "";
  const defaultIntent = params.intent === "booking_request" ? "booking_request" : "enquiry";

  return (
    <div className="min-h-screen bg-[#4A0A00] text-[#F6EAD8] bg-tatva-grain flex flex-col">
      <SiteHeader />

      <main className="flex-1 py-16 sm:py-20 px-6 sm:px-12 max-w-7xl mx-auto w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5 space-y-6">
            <span className="text-[11px] font-mono uppercase tracking-[0.32em] text-[#C59B6D] block">
              Concierge Desk • पूछताछ
            </span>
            <h1
              className="text-4xl sm:text-5xl font-normal text-[#F6EAD8] leading-tight"
              style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
            >
              Send Enquiry or Request Booking
            </h1>
            <p className="text-sm sm:text-base text-[#F6EAD8]/80 font-light leading-relaxed">
              Select your workspace vertical below. Our form adapts automatically and saves your submission directly to our database with a tracked reference ID.
            </p>

            <div className="space-y-4 pt-2">
              <div className="p-5 bg-[#320700]/75 border border-[#F6EAD8]/15 flex items-start gap-3">
                <Tag className="w-4 h-4 text-[#C59B6D] shrink-0 mt-1" />
                <div>
                  <div className="text-xs font-mono uppercase tracking-wider text-[#F6EAD8]">
                    Vertical-Tagged Routing
                  </div>
                  <p className="text-xs text-[#F6EAD8]/70 font-light mt-1">
                    Every submission receives a unique reference ID (`TVA-ENQ-...` or `TVA-BKG-...`) and vertical tag.
                  </p>
                </div>
              </div>

              <div className="p-5 bg-[#320700]/75 border border-[#F6EAD8]/15 flex items-start gap-3">
                <ShieldCheck className="w-4 h-4 text-[#C59B6D] shrink-0 mt-1" />
                <div>
                  <div className="text-xs font-mono uppercase tracking-wider text-[#F6EAD8]">
                    Virtual Address Use-Case Disclaimer
                  </div>
                  <p className="text-xs text-[#F6EAD8]/70 font-light mt-1">
                    Mailing address service only. Mailing, registered-office requests, and GST-related requests stay separate; any registered-office or GST use is subject to provider acceptance, document verification, and applicable legal requirements.
                  </p>
                </div>
              </div>

              <div className="p-5 bg-[#320700]/75 border border-[#F6EAD8]/15 flex items-start gap-3">
                <Clock className="w-4 h-4 text-[#C59B6D] shrink-0 mt-1" />
                <div>
                  <div className="text-xs font-mono uppercase tracking-wider text-[#F6EAD8]">
                    Prompt Human Response
                  </div>
                  <p className="text-xs text-[#F6EAD8]/70 font-light mt-1">
                    Our concierge team reviews availability and replies with curated options or walkthrough schedules.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <EnquiryForm
              defaultVertical={defaultVertical}
              defaultCity={defaultCity}
              defaultSpaceSlug={spaceObj?.slug || ""}
              defaultSpaceName={spaceObj?.name || ""}
              defaultIntent={defaultIntent}
              cities={cities}
              spaces={spaces}
            />
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
