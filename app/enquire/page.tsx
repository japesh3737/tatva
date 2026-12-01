import type { Metadata } from "next";
import { ShieldCheck, Tag, Clock } from "lucide-react";
import { EnquiryVertical, getSpaceBySlug } from "@/lib/spaces";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";
import { EnquiryForm } from "@/components/forms/enquiry-form";

export const metadata: Metadata = {
  title: "Send Enquiry | Tatva Workspaces & Interior Studio",
  description:
    "Send a workspace or interior design enquiry across Virtual Addresses, Coworking Spaces, Meeting Rooms, and Private Offices.",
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
  searchParams: Promise<{ vertical?: string; city?: string; space?: string }>;
}) {
  const params = await searchParams;
  const rawVertical = params.vertical ?? "";
  const defaultVertical: EnquiryVertical = VALID_ENQUIRY_VERTICALS.includes(
    rawVertical as EnquiryVertical
  )
    ? (rawVertical as EnquiryVertical)
    : "virtual-addresses";

  const spaceObj = params.space ? getSpaceBySlug(params.space) : undefined;
  const defaultCity = params.city || spaceObj?.city || "";

  return (
    <div className="min-h-screen bg-[#4A0A00] text-[#F6EAD8] bg-tatva-grain flex flex-col">
      <SiteHeader />

      <main className="flex-1 py-16 sm:py-20 px-6 sm:px-12 max-w-7xl mx-auto w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          {/* Left 5: Concierge Context */}
          <div className="lg:col-span-5 space-y-6">
            <span className="text-[11px] font-mono uppercase tracking-[0.32em] text-[#C59B6D] block">
              Concierge Desk • पूछताछ
            </span>
            <h1
              className="text-4xl sm:text-5xl font-normal text-[#F6EAD8] leading-tight"
              style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
            >
              Send an Enquiry
            </h1>
            <p className="text-sm sm:text-base text-[#F6EAD8]/80 font-light leading-relaxed">
              Select your workspace vertical below. Our form adapts automatically to capture the exact specifications needed so we can respond with verified availability and a custom quote.
            </p>

            <div className="space-y-4 pt-2">
              <div className="p-5 bg-[#320700]/75 border border-[#F6EAD8]/15 flex items-start gap-3">
                <Tag className="w-4 h-4 text-[#C59B6D] shrink-0 mt-1" />
                <div>
                  <div className="text-xs font-mono uppercase tracking-wider text-[#F6EAD8]">
                    Vertical-Tagged Routing
                  </div>
                  <p className="text-xs text-[#F6EAD8]/70 font-light mt-1">
                    Every submission receives a unique reference ID and vertical tag for rapid concierge handling.
                  </p>
                </div>
              </div>

              <div className="p-5 bg-[#320700]/75 border border-[#F6EAD8]/15 flex items-start gap-3">
                <ShieldCheck className="w-4 h-4 text-[#C59B6D] shrink-0 mt-1" />
                <div>
                  <div className="text-xs font-mono uppercase tracking-wider text-[#F6EAD8]">
                    Custom Quotes, No Surprise Rates
                  </div>
                  <p className="text-xs text-[#F6EAD8]/70 font-light mt-1">
                    Pricing is prepared per tenure, seat count, and space configuration—shared directly after your brief is reviewed.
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
                    Our team responds within 1 business day with curated options, walkthrough slots, or compliance checklists.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right 7: Dynamic Enquiry Form */}
          <div className="lg:col-span-7">
            <EnquiryForm
              defaultVertical={defaultVertical}
              defaultCity={defaultCity}
              defaultSpaceSlug={spaceObj?.slug || ""}
              defaultSpaceName={spaceObj?.name || ""}
            />
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
