"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Tag, Hash, ArrowRight } from "lucide-react";
import {
  ALL_SPACES,
  CITIES,
  CityDefinition,
  EnquiryVertical,
  SpaceListing,
  VERTICALS,
  getVerticalLabel,
  getVerticalTag,
} from "@/lib/spaces";
import { TurnstileWidget } from "@/components/forms/turnstile-widget";
import { trackTatvaEvent } from "@/lib/analytics";

export interface EnquiryFormProps {
  defaultVertical?: EnquiryVertical;
  defaultCity?: string;
  defaultSpaceSlug?: string;
  defaultSpaceName?: string;
  defaultIntent?: "enquiry" | "booking_request";
  lockVertical?: boolean;
  heading?: string;
  subheading?: string;
  cities?: CityDefinition[];
  spaces?: SpaceListing[];
}

interface SubmissionReceipt {
  referenceId: string;
  recordType: "ENQUIRY" | "BOOKING_REQUEST";
  verticalTag: string;
  verticalLabel: string;
  city: string;
  spaceName?: string;
}

export function EnquiryForm({
  defaultVertical = "virtual-addresses",
  defaultCity = "",
  defaultSpaceSlug = "",
  defaultSpaceName = "",
  defaultIntent = "enquiry",
  lockVertical = false,
  heading = "Send Enquiry",
  subheading = "Fields adapt automatically to your selected vertical. Share your requirements and our team will respond with tailored availability (Enquire for pricing).",
  cities = CITIES,
  spaces = ALL_SPACES,
}: EnquiryFormProps) {
  const [vertical, setVertical] = useState<EnquiryVertical>(defaultVertical);
  const [intent, setIntent] = useState<"enquiry" | "booking_request">(defaultIntent);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [city, setCity] = useState(defaultCity);
  const [microMarket, setMicroMarket] = useState("");
  const [spaceSlug, setSpaceSlug] = useState(defaultSpaceSlug);
  const [notes, setNotes] = useState("");

  // Virtual Addresses — kept as SEPARATE provider-confirmed items
  const [needMailingAddress, setNeedMailingAddress] = useState(true);
  const [needRegisteredOffice, setNeedRegisteredOffice] = useState(false);
  const [needGstRegistration, setNeedGstRegistration] = useState(false);
  const [entityType, setEntityType] = useState("Private Limited");
  const [virtualTenure, setVirtualTenure] = useState("12 Months");

  // Coworking fields
  const [seatingType, setSeatingType] = useState("Dedicated Desk");
  const [coworkingSeats, setCoworkingSeats] = useState("4");
  const [moveInDate, setMoveInDate] = useState("");
  const [workSchedule, setWorkSchedule] = useState("Standard Business Hours");

  // Meeting Rooms fields
  const [roomType, setRoomType] = useState("Executive Boardroom");
  const [attendees, setAttendees] = useState("10");
  const [sessionDate, setSessionDate] = useState("");
  const [sessionDuration, setSessionDuration] = useState("Half-Day (4 Hours)");
  const [avAndCatering, setAvAndCatering] = useState("4K Video Conferencing + Refreshments");

  // Private Offices fields
  const [teamSeats, setTeamSeats] = useState("20–35 Seats");
  const [cabinConfig, setCabinConfig] = useState("Open Team Suite + 2 Manager Cabins");
  const [officeTenure, setOfficeTenure] = useState("12 Months");
  const [officeTimeline, setOfficeTimeline] = useState("Within 30 Days");

  // Interior Design fields
  const [designScope, setDesignScope] = useState("Turnkey Design-Build");
  const [approxSqFt, setApproxSqFt] = useState("");
  const [propertyTypology, setPropertyTypology] = useState("Commercial Workplace");

  // Form safety & spam protection
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const formLoadedAtRef = useRef<number>(0);
  const startedTrackedRef = useRef<boolean>(false);

  useEffect(() => {
    formLoadedAtRef.current = Date.now();
  }, []);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [receipt, setReceipt] = useState<SubmissionReceipt | null>(null);

  const selectedSpaceObj = spaces.find((s) => s.slug === spaceSlug) || undefined;
  const resolvedSpaceName = selectedSpaceObj?.name || defaultSpaceName || undefined;

  const matchingSpacesForVertical = spaces.filter(
    (s) => s.vertical === vertical && (!city || s.city === city)
  );

  const trackStartOnce = () => {
    if (!startedTrackedRef.current) {
      startedTrackedRef.current = true;
      trackTatvaEvent("enquiry_start", {
        vertical,
        city: city || "unspecified",
        spaceSlug: spaceSlug || "general",
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (
      vertical === "virtual-addresses" &&
      !needMailingAddress &&
      !needRegisteredOffice &&
      !needGstRegistration
    ) {
      setErrorMsg(
        "Please select at least one virtual address item (Mailing Address, Registered-Office Use, or GST Registration Use)."
      );
      return;
    }

    if (!consentAccepted) {
      setErrorMsg("Please accept the Privacy Notice consent checkbox before submitting.");
      return;
    }

    setIsSubmitting(true);

    const verticalDetails: Record<string, unknown> =
      vertical === "virtual-addresses"
        ? {
            mailingAddressRequested: needMailingAddress,
            registeredOfficeUseRequested: needRegisteredOffice,
            gstRegistrationUseRequested: needGstRegistration,
            providerConfirmationNotice:
              "Mailing address service only; any registered-office or GST-related use is subject to provider acceptance, document verification, and applicable legal requirements.",
            entityType,
            preferredTenure: virtualTenure,
          }
        : vertical === "coworking-spaces"
        ? {
            seatingType,
            seatsRequired: coworkingSeats,
            preferredMoveInDate: moveInDate || "Flexible",
            workSchedule,
          }
        : vertical === "meeting-rooms"
        ? {
            roomType,
            attendeesCount: attendees,
            preferredDate: sessionDate || "Flexible",
            duration: sessionDuration,
            avAndCatering,
          }
        : vertical === "private-offices"
        ? {
            teamSize: teamSeats,
            cabinConfiguration: cabinConfig,
            preferredTenure: officeTenure,
            moveInTimeline: officeTimeline,
          }
        : {
            engagementModel: designScope,
            approximateAreaSqFt: approxSqFt || "To be assessed",
            propertyTypology,
          };

    try {
      const response = await fetch("/api/enquiry", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          vertical,
          intent,
          fullName,
          email,
          phone,
          companyName,
          city,
          microMarket,
          spaceSlug: spaceSlug || undefined,
          spaceName: resolvedSpaceName,
          requestedDate:
            vertical === "meeting-rooms"
              ? sessionDate || undefined
              : vertical === "coworking-spaces"
              ? moveInDate || undefined
              : undefined,
          durationLabel:
            vertical === "meeting-rooms"
              ? sessionDuration
              : vertical === "virtual-addresses"
              ? virtualTenure
              : vertical === "private-offices"
              ? officeTenure
              : undefined,
          seatsOrQuantity:
            vertical === "coworking-spaces"
              ? Number(coworkingSeats) || undefined
              : vertical === "meeting-rooms"
              ? Number(attendees) || undefined
              : undefined,
          verticalDetails,
          notes,
          consentAccepted,
          honeypot,
          formLoadedAt: formLoadedAtRef.current,
          turnstileToken,
        }),
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        setErrorMsg(data.message || "Unable to send request. Please check your details.");
        return;
      }

      if (intent === "booking_request") {
        trackTatvaEvent("booking_request", {
          vertical,
          city: city || "unspecified",
          spaceSlug: spaceSlug || "general",
          referenceId: data.referenceId,
        });
      } else {
        trackTatvaEvent("enquiry_submit", {
          vertical,
          city: city || "unspecified",
          spaceSlug: spaceSlug || "general",
          referenceId: data.referenceId,
        });
      }

      setReceipt({
        referenceId: data.referenceId,
        recordType: data.recordType || "ENQUIRY",
        verticalTag: data.verticalTag,
        verticalLabel: getVerticalLabel(vertical),
        city: cities.find((c) => c.slug === city)?.name || city || "Pan-India",
        spaceName: resolvedSpaceName,
      });
    } catch {
      setErrorMsg("Network error while submitting request. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (receipt) {
    return (
      <div className="bg-[#4A0A00] border border-[#C59B6D]/50 p-8 sm:p-10 shadow-2xl text-center space-y-6">
        <div className="w-16 h-16 mx-auto rounded-full border border-[#C59B6D] flex items-center justify-center text-[#C59B6D]">
          <CheckCircle2 className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <span className="text-[11px] font-mono uppercase tracking-[0.28em] text-[#C59B6D] block">
            {receipt.recordType === "BOOKING_REQUEST"
              ? "Booking Request Confirmed • धन्यवाद"
              : "Enquiry Confirmed • धन्यवाद"}
          </span>
          <h3
            className="text-2xl sm:text-3xl font-normal text-[#F6EAD8]"
            style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
          >
            {receipt.recordType === "BOOKING_REQUEST"
              ? "Your Booking Request Has Been Saved"
              : "Your Enquiry Has Been Saved"}
          </h3>
          <p className="text-sm text-[#F6EAD8]/80 font-light max-w-lg mx-auto leading-relaxed">
            Our concierge team has recorded your brief under the reference ID below and will share availability and pricing on enquiry shortly (Enquire for pricing).
          </p>
        </div>

        <div className="max-w-md mx-auto bg-[#320700] border border-[#F6EAD8]/15 p-5 text-left space-y-3 font-mono text-xs">
          <div className="flex items-center justify-between gap-2 border-b border-[#F6EAD8]/10 pb-2">
            <span className="text-[#F6EAD8]/60 inline-flex items-center gap-1.5">
              <Hash className="w-3.5 h-3.5 text-[#C59B6D]" />
              REFERENCE ID
            </span>
            <span className="text-[#C59B6D] font-semibold">{receipt.referenceId}</span>
          </div>
          <div className="flex items-center justify-between gap-2 border-b border-[#F6EAD8]/10 pb-2">
            <span className="text-[#F6EAD8]/60 inline-flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-[#C59B6D]" />
              VERTICAL TAG
            </span>
            <span className="px-2 py-0.5 bg-[#4A0A00] border border-[#C59B6D]/40 text-[#F6EAD8]">
              {receipt.verticalTag}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#F6EAD8]/60">CITY</span>
            <span className="text-[#F6EAD8]">{receipt.city}</span>
          </div>
          {receipt.spaceName && (
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#F6EAD8]/10">
              <span className="text-[#F6EAD8]/60">SPACE</span>
              <span className="text-[#F6EAD8] text-right">{receipt.spaceName}</span>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => setReceipt(null)}
          className="px-7 py-3 border border-[#F6EAD8]/35 text-xs uppercase tracking-[0.22em] text-[#F6EAD8] hover:bg-[#F6EAD8] hover:text-[#4A0A00] transition-colors cursor-pointer"
        >
          Send Another Enquiry
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      onFocus={trackStartOnce}
      className="bg-[#4A0A00] border border-[#F6EAD8]/20 p-6 sm:p-10 shadow-2xl space-y-6"
    >
      {/* Honeypot anti-spam field */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="tatva-enq-website">Leave empty</label>
        <input
          id="tatva-enq-website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
        />
      </div>

      <div className="border-b border-[#F6EAD8]/15 pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-[0.28em] text-[#C59B6D] block mb-1">
            Tag: {getVerticalTag(vertical)}
          </span>
          <h3
            className="text-2xl sm:text-3xl font-normal text-[#F6EAD8]"
            style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
          >
            {intent === "booking_request" ? "Request Booking" : heading}
          </h3>
        </div>
        <span className="text-[10px] font-mono uppercase tracking-widest text-[#F6EAD8]/65">
          Pricing shared on enquiry
        </span>
      </div>

      <p className="text-xs sm:text-sm text-[#F6EAD8]/75 font-light leading-relaxed">
        {subheading}
      </p>

      {/* Request Mode: Send Enquiry vs Request Booking */}
      <div>
        <span className="block text-[11px] uppercase tracking-[0.2em] text-[#F6EAD8]/75 mb-2">
          Action Type
        </span>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setIntent("enquiry")}
            className={`py-2.5 px-3 text-xs uppercase tracking-[0.18em] border transition-colors cursor-pointer ${
              intent === "enquiry"
                ? "bg-[#C59B6D] text-[#320700] border-[#C59B6D] font-semibold"
                : "bg-[#320700]/70 text-[#F6EAD8]/85 border-[#F6EAD8]/20 hover:border-[#C59B6D]/60"
            }`}
          >
            Send Enquiry
          </button>
          <button
            type="button"
            onClick={() => setIntent("booking_request")}
            className={`py-2.5 px-3 text-xs uppercase tracking-[0.18em] border transition-colors cursor-pointer ${
              intent === "booking_request"
                ? "bg-[#C59B6D] text-[#320700] border-[#C59B6D] font-semibold"
                : "bg-[#320700]/70 text-[#F6EAD8]/85 border-[#F6EAD8]/20 hover:border-[#C59B6D]/60"
            }`}
          >
            Request Booking
          </button>
        </div>
      </div>

      {/* Vertical Selector */}
      <div>
        <span className="block text-[11px] uppercase tracking-[0.2em] text-[#F6EAD8]/75 mb-2">
          Space Vertical *
        </span>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
          {[
            ...VERTICALS.map((v) => ({ slug: v.slug as EnquiryVertical, label: v.shortTitle })),
            { slug: "interior-design" as EnquiryVertical, label: "Interior Design" },
          ].map((opt) => {
            const active = vertical === opt.slug;
            return (
              <button
                key={opt.slug}
                type="button"
                disabled={lockVertical && !active}
                onClick={() => {
                  setVertical(opt.slug);
                  setSpaceSlug("");
                }}
                className={`py-2.5 px-3 text-[11px] uppercase tracking-[0.16em] border text-center transition-colors cursor-pointer ${
                  active
                    ? "bg-[#C59B6D] text-[#320700] border-[#C59B6D] font-semibold"
                    : "bg-[#320700]/70 text-[#F6EAD8]/80 border-[#F6EAD8]/20 hover:border-[#C59B6D]/60 disabled:opacity-40 disabled:cursor-not-allowed"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Common Contact Fields */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div>
          <label
            htmlFor="enq-fullName"
            className="block text-[11px] uppercase tracking-[0.2em] text-[#F6EAD8]/75 mb-2"
          >
            Full Name *
          </label>
          <input
            id="enq-fullName"
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="e.g. Aarav Mehta"
            className="w-full bg-[#320700]/80 border border-[#F6EAD8]/25 text-[#F6EAD8] placeholder-[#F6EAD8]/30 px-4 py-2.5 text-sm focus:outline-none focus:border-[#C59B6D]"
          />
        </div>

        <div>
          <label
            htmlFor="enq-email"
            className="block text-[11px] uppercase tracking-[0.2em] text-[#F6EAD8]/75 mb-2"
          >
            Work Email *
          </label>
          <input
            id="enq-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="aarav@company.in"
            className="w-full bg-[#320700]/80 border border-[#F6EAD8]/25 text-[#F6EAD8] placeholder-[#F6EAD8]/30 px-4 py-2.5 text-sm focus:outline-none focus:border-[#C59B6D]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div>
          <label
            htmlFor="enq-phone"
            className="block text-[11px] uppercase tracking-[0.2em] text-[#F6EAD8]/75 mb-2"
          >
            Phone / WhatsApp *
          </label>
          <input
            id="enq-phone"
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 98200 00000"
            className="w-full bg-[#320700]/80 border border-[#F6EAD8]/25 text-[#F6EAD8] placeholder-[#F6EAD8]/30 px-4 py-2.5 text-sm focus:outline-none focus:border-[#C59B6D]"
          />
        </div>

        <div>
          <label
            htmlFor="enq-company"
            className="block text-[11px] uppercase tracking-[0.2em] text-[#F6EAD8]/75 mb-2"
          >
            Company / Brand Name
          </label>
          <input
            id="enq-company"
            type="text"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            placeholder="e.g. Meridian Advisory LLP"
            className="w-full bg-[#320700]/80 border border-[#F6EAD8]/25 text-[#F6EAD8] placeholder-[#F6EAD8]/30 px-4 py-2.5 text-sm focus:outline-none focus:border-[#C59B6D]"
          />
        </div>
      </div>

      {/* Location & Optional Specific Space */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div>
          <label
            htmlFor="enq-city"
            className="block text-[11px] uppercase tracking-[0.2em] text-[#F6EAD8]/75 mb-2"
          >
            Preferred City *
          </label>
          <select
            id="enq-city"
            required
            value={city}
            onChange={(e) => {
              setCity(e.target.value);
              setSpaceSlug("");
            }}
            className="w-full bg-[#320700] border border-[#F6EAD8]/25 text-[#F6EAD8] px-4 py-2.5 text-sm focus:outline-none focus:border-[#C59B6D]"
          >
            <option value="">Select a city</option>
            {cities.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
            <option value="other">Other Indian City</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="enq-micromarket"
            className="block text-[11px] uppercase tracking-[0.2em] text-[#F6EAD8]/75 mb-2"
          >
            Preferred Micro-Market / Area
          </label>
          <input
            id="enq-micromarket"
            type="text"
            value={microMarket}
            onChange={(e) => setMicroMarket(e.target.value)}
            placeholder="e.g. BKC, Indiranagar, Cyber City"
            className="w-full bg-[#320700]/80 border border-[#F6EAD8]/25 text-[#F6EAD8] placeholder-[#F6EAD8]/30 px-4 py-2.5 text-sm focus:outline-none focus:border-[#C59B6D]"
          />
        </div>
      </div>

      {vertical !== "interior-design" && matchingSpacesForVertical.length > 0 && (
        <div>
          <label
            htmlFor="enq-spaceSlug"
            className="block text-[11px] uppercase tracking-[0.2em] text-[#F6EAD8]/75 mb-2"
          >
            Specific Listed Space (Optional)
          </label>
          <select
            id="enq-spaceSlug"
            value={spaceSlug}
            onChange={(e) => setSpaceSlug(e.target.value)}
            className="w-full bg-[#320700] border border-[#F6EAD8]/25 text-[#F6EAD8] px-4 py-2.5 text-sm focus:outline-none focus:border-[#C59B6D]"
          >
            <option value="">Open to recommendations in this city</option>
            {matchingSpacesForVertical.map((s) => (
              <option key={s.slug} value={s.slug}>
                {s.name} ({s.microMarket})
              </option>
            ))}
          </select>
        </div>
      )}

      {/* VERTICAL-SPECIFIC DYNAMIC FIELDS */}
      <div className="p-5 bg-[#320700]/75 border border-[#C59B6D]/30 space-y-5">
        <div className="text-[11px] font-mono uppercase tracking-[0.24em] text-[#C59B6D]">
          {getVerticalLabel(vertical)} Specifications
        </div>

        {vertical === "virtual-addresses" && (
          <div className="space-y-4">
            <div>
              <span className="block text-[11px] uppercase tracking-[0.18em] text-[#F6EAD8]/80 mb-2">
                Select Use-Case Options (Separate Requests) *
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="flex items-start gap-2.5 p-3 bg-[#4A0A00]/80 border border-[#F6EAD8]/20 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={needMailingAddress}
                    onChange={(e) => setNeedMailingAddress(e.target.checked)}
                    className="mt-0.5 accent-[#C59B6D]"
                  />
                  <span className="text-xs text-[#F6EAD8]">
                    <strong className="block font-medium">Mailing Address</strong>
                    <span className="text-[#F6EAD8]/65 text-[11px]">
                      Commercial mailing &amp; courier service
                    </span>
                  </span>
                </label>

                <label className="flex items-start gap-2.5 p-3 bg-[#4A0A00]/80 border border-[#F6EAD8]/20 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={needRegisteredOffice}
                    onChange={(e) => setNeedRegisteredOffice(e.target.checked)}
                    className="mt-0.5 accent-[#C59B6D]"
                  />
                  <span className="text-xs text-[#F6EAD8]">
                    <strong className="block font-medium">Registered-Office Request</strong>
                    <span className="text-[#F6EAD8]/65 text-[11px]">
                      Subject to provider acceptance &amp; KYC
                    </span>
                  </span>
                </label>

                <label className="flex items-start gap-2.5 p-3 bg-[#4A0A00]/80 border border-[#F6EAD8]/20 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={needGstRegistration}
                    onChange={(e) => setNeedGstRegistration(e.target.checked)}
                    className="mt-0.5 accent-[#C59B6D]"
                  />
                  <span className="text-xs text-[#F6EAD8]">
                    <strong className="block font-medium">GST-Related Request</strong>
                    <span className="text-[#F6EAD8]/65 text-[11px]">
                      Subject to provider acceptance &amp; verification
                    </span>
                  </span>
                </label>
              </div>
              <p className="mt-2.5 text-[11px] text-[#F6EAD8]/70 leading-relaxed">
                <strong className="text-[#C59B6D]">Disclaimer:</strong> Tatva provides a mailing address service only and does not claim registered-office or GST use. Any registered-office or GST-related use is subject to provider acceptance, document verification, and applicable legal requirements.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="enq-entityType"
                  className="block text-[11px] uppercase tracking-[0.18em] text-[#F6EAD8]/75 mb-2"
                >
                  Entity Type
                </label>
                <select
                  id="enq-entityType"
                  value={entityType}
                  onChange={(e) => setEntityType(e.target.value)}
                  className="w-full bg-[#320700] border border-[#F6EAD8]/25 text-[#F6EAD8] px-3 py-2.5 text-sm focus:outline-none focus:border-[#C59B6D]"
                >
                  <option value="Private Limited">Private Limited</option>
                  <option value="LLP">LLP</option>
                  <option value="Sole Proprietorship">Sole Proprietorship</option>
                  <option value="Partnership / OPC / Other">Partnership / OPC / Other</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="enq-virtualTenure"
                  className="block text-[11px] uppercase tracking-[0.18em] text-[#F6EAD8]/75 mb-2"
                >
                  Preferred Tenure
                </label>
                <select
                  id="enq-virtualTenure"
                  value={virtualTenure}
                  onChange={(e) => setVirtualTenure(e.target.value)}
                  className="w-full bg-[#320700] border border-[#F6EAD8]/25 text-[#F6EAD8] px-3 py-2.5 text-sm focus:outline-none focus:border-[#C59B6D]"
                >
                  <option value="6 Months">6 Months</option>
                  <option value="12 Months">12 Months</option>
                  <option value="24 Months">24 Months</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {vertical === "coworking-spaces" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label
                htmlFor="enq-seatingType"
                className="block text-[11px] uppercase tracking-[0.18em] text-[#F6EAD8]/75 mb-2"
              >
                Seating Type *
              </label>
              <select
                id="enq-seatingType"
                value={seatingType}
                onChange={(e) => setSeatingType(e.target.value)}
                className="w-full bg-[#320700] border border-[#F6EAD8]/25 text-[#F6EAD8] px-3 py-2.5 text-sm focus:outline-none focus:border-[#C59B6D]"
              >
                <option value="Hot Desk / Flex">Hot Desk / Flex</option>
                <option value="Dedicated Desk">Dedicated Desk</option>
                <option value="Team Pod (4–12)">Team Pod (4–12)</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="enq-cwSeats"
                className="block text-[11px] uppercase tracking-[0.18em] text-[#F6EAD8]/75 mb-2"
              >
                Seats Needed *
              </label>
              <input
                id="enq-cwSeats"
                type="number"
                min={1}
                max={200}
                required
                value={coworkingSeats}
                onChange={(e) => setCoworkingSeats(e.target.value)}
                className="w-full bg-[#320700]/80 border border-[#F6EAD8]/25 text-[#F6EAD8] px-3 py-2.5 text-sm focus:outline-none focus:border-[#C59B6D]"
              />
            </div>
            <div>
              <label
                htmlFor="enq-moveInDate"
                className="block text-[11px] uppercase tracking-[0.18em] text-[#F6EAD8]/75 mb-2"
              >
                Target Move-In Date
              </label>
              <input
                id="enq-moveInDate"
                type="date"
                value={moveInDate}
                onChange={(e) => setMoveInDate(e.target.value)}
                className="w-full bg-[#320700]/80 border border-[#F6EAD8]/25 text-[#F6EAD8] px-3 py-2.5 text-sm focus:outline-none focus:border-[#C59B6D]"
              />
            </div>
            <div>
              <label
                htmlFor="enq-workSchedule"
                className="block text-[11px] uppercase tracking-[0.18em] text-[#F6EAD8]/75 mb-2"
              >
                Work Schedule
              </label>
              <select
                id="enq-workSchedule"
                value={workSchedule}
                onChange={(e) => setWorkSchedule(e.target.value)}
                className="w-full bg-[#320700] border border-[#F6EAD8]/25 text-[#F6EAD8] px-3 py-2.5 text-sm focus:outline-none focus:border-[#C59B6D]"
              >
                <option value="Standard Business Hours">Standard Business Hours</option>
                <option value="24/7 Access">24/7 Access</option>
                <option value="Hybrid / Part-Time">Hybrid / Part-Time</option>
              </select>
            </div>
          </div>
        )}

        {vertical === "meeting-rooms" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="enq-roomType"
                className="block text-[11px] uppercase tracking-[0.18em] text-[#F6EAD8]/75 mb-2"
              >
                Room Format *
              </label>
              <select
                id="enq-roomType"
                value={roomType}
                onChange={(e) => setRoomType(e.target.value)}
                className="w-full bg-[#320700] border border-[#F6EAD8]/25 text-[#F6EAD8] px-3 py-2.5 text-sm focus:outline-none focus:border-[#C59B6D]"
              >
                <option value="Executive Boardroom">Executive Boardroom</option>
                <option value="Conference / Strategy Room">Conference / Strategy Room</option>
                <option value="Training / Offsite Room">Training / Offsite Room</option>
                <option value="Interview / Huddle Pod">Interview / Huddle Pod</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="enq-attendees"
                className="block text-[11px] uppercase tracking-[0.18em] text-[#F6EAD8]/75 mb-2"
              >
                Attendees Count *
              </label>
              <input
                id="enq-attendees"
                type="number"
                min={2}
                max={100}
                required
                value={attendees}
                onChange={(e) => setAttendees(e.target.value)}
                className="w-full bg-[#320700]/80 border border-[#F6EAD8]/25 text-[#F6EAD8] px-3 py-2.5 text-sm focus:outline-none focus:border-[#C59B6D]"
              />
            </div>
            <div>
              <label
                htmlFor="enq-sessionDate"
                className="block text-[11px] uppercase tracking-[0.18em] text-[#F6EAD8]/75 mb-2"
              >
                Preferred Date
              </label>
              <input
                id="enq-sessionDate"
                type="date"
                value={sessionDate}
                onChange={(e) => setSessionDate(e.target.value)}
                className="w-full bg-[#320700]/80 border border-[#F6EAD8]/25 text-[#F6EAD8] px-3 py-2.5 text-sm focus:outline-none focus:border-[#C59B6D]"
              />
            </div>
            <div>
              <label
                htmlFor="enq-sessionDuration"
                className="block text-[11px] uppercase tracking-[0.18em] text-[#F6EAD8]/75 mb-2"
              >
                Session Duration
              </label>
              <select
                id="enq-sessionDuration"
                value={sessionDuration}
                onChange={(e) => setSessionDuration(e.target.value)}
                className="w-full bg-[#320700] border border-[#F6EAD8]/25 text-[#F6EAD8] px-3 py-2.5 text-sm focus:outline-none focus:border-[#C59B6D]"
              >
                <option value="Hourly (2–3 Hours)">Hourly (2–3 Hours)</option>
                <option value="Half-Day (4 Hours)">Half-Day (4 Hours)</option>
                <option value="Full-Day (8 Hours)">Full-Day (8 Hours)</option>
                <option value="Multi-Day Offsite">Multi-Day Offsite</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label
                htmlFor="enq-av"
                className="block text-[11px] uppercase tracking-[0.18em] text-[#F6EAD8]/75 mb-2"
              >
                AV &amp; Hospitality Needs
              </label>
              <input
                id="enq-av"
                type="text"
                value={avAndCatering}
                onChange={(e) => setAvAndCatering(e.target.value)}
                placeholder="e.g. Dual 4K screens, video conferencing, working lunch"
                className="w-full bg-[#320700]/80 border border-[#F6EAD8]/25 text-[#F6EAD8] px-3 py-2.5 text-sm focus:outline-none focus:border-[#C59B6D]"
              />
            </div>
          </div>
        )}

        {vertical === "private-offices" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="enq-teamSeats"
                className="block text-[11px] uppercase tracking-[0.18em] text-[#F6EAD8]/75 mb-2"
              >
                Team Size (Seats) *
              </label>
              <select
                id="enq-teamSeats"
                value={teamSeats}
                onChange={(e) => setTeamSeats(e.target.value)}
                className="w-full bg-[#320700] border border-[#F6EAD8]/25 text-[#F6EAD8] px-3 py-2.5 text-sm focus:outline-none focus:border-[#C59B6D]"
              >
                <option value="10–20 Seats">10–20 Seats</option>
                <option value="20–35 Seats">20–35 Seats</option>
                <option value="35–60 Seats">35–60 Seats</option>
                <option value="60+ Seats / Full Floor">60+ Seats / Full Floor</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="enq-cabinConfig"
                className="block text-[11px] uppercase tracking-[0.18em] text-[#F6EAD8]/75 mb-2"
              >
                Cabin &amp; Layout Preference
              </label>
              <input
                id="enq-cabinConfig"
                type="text"
                value={cabinConfig}
                onChange={(e) => setCabinConfig(e.target.value)}
                placeholder="e.g. 2 Director Cabins + 1 Huddle Room"
                className="w-full bg-[#320700]/80 border border-[#F6EAD8]/25 text-[#F6EAD8] px-3 py-2.5 text-sm focus:outline-none focus:border-[#C59B6D]"
              />
            </div>
            <div>
              <label
                htmlFor="enq-officeTenure"
                className="block text-[11px] uppercase tracking-[0.18em] text-[#F6EAD8]/75 mb-2"
              >
                Preferred Lease Tenure
              </label>
              <select
                id="enq-officeTenure"
                value={officeTenure}
                onChange={(e) => setOfficeTenure(e.target.value)}
                className="w-full bg-[#320700] border border-[#F6EAD8]/25 text-[#F6EAD8] px-3 py-2.5 text-sm focus:outline-none focus:border-[#C59B6D]"
              >
                <option value="6 Months">6 Months</option>
                <option value="12 Months">12 Months</option>
                <option value="24–36 Months">24–36 Months</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="enq-officeTimeline"
                className="block text-[11px] uppercase tracking-[0.18em] text-[#F6EAD8]/75 mb-2"
              >
                Move-In Timeline
              </label>
              <select
                id="enq-officeTimeline"
                value={officeTimeline}
                onChange={(e) => setOfficeTimeline(e.target.value)}
                className="w-full bg-[#320700] border border-[#F6EAD8]/25 text-[#F6EAD8] px-3 py-2.5 text-sm focus:outline-none focus:border-[#C59B6D]"
              >
                <option value="Immediate">Immediate</option>
                <option value="Within 30 Days">Within 30 Days</option>
                <option value="1–3 Months">1–3 Months</option>
                <option value="3+ Months">3+ Months</option>
              </select>
            </div>
          </div>
        )}

        {vertical === "interior-design" && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="enq-designScope"
                className="block text-[11px] uppercase tracking-[0.18em] text-[#F6EAD8]/75 mb-2"
              >
                Engagement Tier
              </label>
              <select
                id="enq-designScope"
                value={designScope}
                onChange={(e) => setDesignScope(e.target.value)}
                className="w-full bg-[#320700] border border-[#F6EAD8]/25 text-[#F6EAD8] px-3 py-2.5 text-sm focus:outline-none focus:border-[#C59B6D]"
              >
                <option value="Design-Only">Design-Only</option>
                <option value="Design + Execution">Design + Execution</option>
                <option value="Turnkey Design-Build">Turnkey Design-Build</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="enq-typology"
                className="block text-[11px] uppercase tracking-[0.18em] text-[#F6EAD8]/75 mb-2"
              >
                Property Typology
              </label>
              <select
                id="enq-typology"
                value={propertyTypology}
                onChange={(e) => setPropertyTypology(e.target.value)}
                className="w-full bg-[#320700] border border-[#F6EAD8]/25 text-[#F6EAD8] px-3 py-2.5 text-sm focus:outline-none focus:border-[#C59B6D]"
              >
                <option value="Commercial Workplace">Commercial Workplace</option>
                <option value="Private Office / Managed Floor">Private Office / Managed Floor</option>
                <option value="Boutique Retail / Hospitality">Boutique Retail / Hospitality</option>
                <option value="Residential Sanctuary">Residential Sanctuary</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="enq-sqft"
                className="block text-[11px] uppercase tracking-[0.18em] text-[#F6EAD8]/75 mb-2"
              >
                Approx. Area (sq. ft.)
              </label>
              <input
                id="enq-sqft"
                type="text"
                value={approxSqFt}
                onChange={(e) => setApproxSqFt(e.target.value)}
                placeholder="e.g. 3,200 sq. ft."
                className="w-full bg-[#320700]/80 border border-[#F6EAD8]/25 text-[#F6EAD8] px-3 py-2.5 text-sm focus:outline-none focus:border-[#C59B6D]"
              />
            </div>
          </div>
        )}
      </div>

      {/* Additional Notes */}
      <div>
        <label
          htmlFor="enq-notes"
          className="block text-[11px] uppercase tracking-[0.2em] text-[#F6EAD8]/75 mb-2"
        >
          Additional Requirements / Questions
        </label>
        <textarea
          id="enq-notes"
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Share any compliance needs, parking requirements, accessibility preferences, or walkthrough dates..."
          className="w-full bg-[#320700]/80 border border-[#F6EAD8]/25 text-[#F6EAD8] placeholder-[#F6EAD8]/30 px-4 py-2.5 text-sm focus:outline-none focus:border-[#C59B6D] resize-none"
        />
      </div>

      {/* Consent Checkbox & Privacy Notice */}
      <label className="flex items-start gap-3 p-3.5 bg-[#320700]/70 border border-[#F6EAD8]/15 text-xs text-[#F6EAD8]/85 cursor-pointer">
        <input
          type="checkbox"
          required
          checked={consentAccepted}
          onChange={(e) => setConsentAccepted(e.target.checked)}
          className="mt-0.5 accent-[#C59B6D]"
        />
        <span>
          I consent to Tatva saving my submission to process this request and contacting me by email or phone in accordance with the{" "}
          <Link
            href="/legal/privacy-policy"
            target="_blank"
            className="text-[#C59B6D] underline hover:text-[#F6EAD8]"
          >
            Privacy Notice
          </Link>
          . *
        </span>
      </label>

      <TurnstileWidget onToken={setTurnstileToken} />

      {errorMsg && (
        <div
          role="alert"
          className="p-3 bg-red-950/70 border border-red-400/60 text-red-100 text-xs"
        >
          {errorMsg}
        </div>
      )}

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full py-4 px-6 bg-[#C59B6D] text-[#320700] hover:bg-[#F6EAD8] disabled:opacity-70 disabled:cursor-not-allowed uppercase tracking-[0.25em] text-xs font-semibold transition-all duration-300 shadow-md cursor-pointer inline-flex items-center justify-center gap-2"
      >
        <span>
          {isSubmitting
            ? intent === "booking_request"
              ? "Submitting Booking Request..."
              : "Sending Enquiry..."
            : intent === "booking_request"
            ? "Request Booking"
            : "Send Enquiry"}
        </span>
        <ArrowRight className="w-4 h-4" />
      </button>
    </form>
  );
}
