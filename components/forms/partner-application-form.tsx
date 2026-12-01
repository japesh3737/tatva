"use client";

import React, { useState } from "react";
import { CheckCircle2, Hash, ArrowRight, FileText } from "lucide-react";
import { CITIES, VERTICALS, VerticalSlug } from "@/lib/spaces";

interface PartnerReceipt {
  referenceId: string;
  organizationName: string;
  verticalTags: string[];
}

export function PartnerApplicationForm() {
  const [contactName, setContactName] = useState("");
  const [roleTitle, setRoleTitle] = useState("");
  const [organizationName, setOrganizationName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("mumbai");
  const [propertyAddress, setPropertyAddress] = useState("");
  const [selectedVerticals, setSelectedVerticals] = useState<VerticalSlug[]>([
    "private-offices",
  ]);
  const [capacitySummary, setCapacitySummary] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [spaceHighlights, setSpaceHighlights] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [receipt, setReceipt] = useState<PartnerReceipt | null>(null);

  const toggleVertical = (slug: VerticalSlug) => {
    setSelectedVerticals((prev) =>
      prev.includes(slug) ? prev.filter((item) => item !== slug) : [...prev, slug]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedVerticals.length === 0) {
      setErrorMsg("Please select at least one space vertical you can offer.");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg("");

    try {
      const response = await fetch("/api/partner", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          contactName,
          roleTitle,
          organizationName,
          email,
          phone,
          city,
          propertyAddress,
          verticals: selectedVerticals,
          capacitySummary,
          websiteUrl,
          spaceHighlights,
        }),
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        setErrorMsg(data.message || "Unable to submit partner application.");
        return;
      }

      setReceipt({
        referenceId: data.referenceId,
        organizationName,
        verticalTags: data.verticalTags,
      });
    } catch {
      setErrorMsg("Network error while submitting application. Please try again.");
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
            Partner Application Received
          </span>
          <h3
            className="text-2xl sm:text-3xl font-normal text-[#F6EAD8]"
            style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
          >
            Thank You for Applying to Partner with Tatva
          </h3>
          <p className="text-sm text-[#F6EAD8]/80 font-light max-w-lg mx-auto leading-relaxed">
            Our supply &amp; onboarding team reviews every property manually. We will reach out to collect floor plans, photography, and compliance documents during verification.
          </p>
        </div>

        <div className="max-w-md mx-auto bg-[#320700] border border-[#F6EAD8]/15 p-5 text-left space-y-3 font-mono text-xs">
          <div className="flex items-center justify-between gap-2 border-b border-[#F6EAD8]/10 pb-2">
            <span className="text-[#F6EAD8]/60 inline-flex items-center gap-1.5">
              <Hash className="w-3.5 h-3.5 text-[#C59B6D]" />
              PARTNER REF
            </span>
            <span className="text-[#C59B6D] font-semibold">{receipt.referenceId}</span>
          </div>
          <div className="flex items-center justify-between gap-2 border-b border-[#F6EAD8]/10 pb-2">
            <span className="text-[#F6EAD8]/60">ORGANIZATION</span>
            <span className="text-[#F6EAD8] text-right">{receipt.organizationName}</span>
          </div>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {receipt.verticalTags.map((tag) => (
              <span
                key={tag}
                className="px-2 py-0.5 bg-[#4A0A00] border border-[#C59B6D]/40 text-[#C59B6D] text-[10px]"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setReceipt(null)}
          className="px-7 py-3 border border-[#F6EAD8]/35 text-xs uppercase tracking-[0.22em] text-[#F6EAD8] hover:bg-[#F6EAD8] hover:text-[#4A0A00] transition-colors cursor-pointer"
        >
          Submit Another Property
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-[#4A0A00] border border-[#F6EAD8]/20 p-6 sm:p-10 shadow-2xl space-y-6"
    >
      <div className="border-b border-[#F6EAD8]/15 pb-4">
        <span className="text-[11px] font-mono uppercase tracking-[0.28em] text-[#C59B6D] block mb-1">
          V1 Partner Onboarding • Text Application
        </span>
        <h3
          className="text-2xl sm:text-3xl font-normal text-[#F6EAD8]"
          style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
        >
          Partner Space Application
        </h3>
      </div>

      <div className="p-4 bg-[#320700]/80 border-l-2 border-[#C59B6D] flex items-start gap-3 text-xs text-[#F6EAD8]/80 font-light">
        <FileText className="w-4 h-4 text-[#C59B6D] shrink-0 mt-0.5" />
        <span>
          Phase 1/2 onboarding starts with text details only. Floor plans, ownership/lease documents, and KYC files are requested directly by our onboarding team after initial verification.
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div>
          <label className="block text-[11px] uppercase tracking-[0.2em] text-[#F6EAD8]/75 mb-2">
            Contact Person Name *
          </label>
          <input
            type="text"
            required
            value={contactName}
            onChange={(e) => setContactName(e.target.value)}
            placeholder="e.g. Rohan Deshmukh"
            className="w-full bg-[#320700]/80 border border-[#F6EAD8]/25 text-[#F6EAD8] placeholder-[#F6EAD8]/30 px-4 py-2.5 text-sm focus:outline-none focus:border-[#C59B6D]"
          />
        </div>
        <div>
          <label className="block text-[11px] uppercase tracking-[0.2em] text-[#F6EAD8]/75 mb-2">
            Role / Designation *
          </label>
          <input
            type="text"
            required
            value={roleTitle}
            onChange={(e) => setRoleTitle(e.target.value)}
            placeholder="e.g. Property Owner / Center Head"
            className="w-full bg-[#320700]/80 border border-[#F6EAD8]/25 text-[#F6EAD8] placeholder-[#F6EAD8]/30 px-4 py-2.5 text-sm focus:outline-none focus:border-[#C59B6D]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div>
          <label className="block text-[11px] uppercase tracking-[0.2em] text-[#F6EAD8]/75 mb-2">
            Space / Organization Brand Name *
          </label>
          <input
            type="text"
            required
            value={organizationName}
            onChange={(e) => setOrganizationName(e.target.value)}
            placeholder="e.g. Solstice Workspaces Pvt. Ltd."
            className="w-full bg-[#320700]/80 border border-[#F6EAD8]/25 text-[#F6EAD8] placeholder-[#F6EAD8]/30 px-4 py-2.5 text-sm focus:outline-none focus:border-[#C59B6D]"
          />
        </div>
        <div>
          <label className="block text-[11px] uppercase tracking-[0.2em] text-[#F6EAD8]/75 mb-2">
            Work Email *
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="rohan@solstice.in"
            className="w-full bg-[#320700]/80 border border-[#F6EAD8]/25 text-[#F6EAD8] placeholder-[#F6EAD8]/30 px-4 py-2.5 text-sm focus:outline-none focus:border-[#C59B6D]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div>
          <label className="block text-[11px] uppercase tracking-[0.2em] text-[#F6EAD8]/75 mb-2">
            Phone / WhatsApp *
          </label>
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 98200 00000"
            className="w-full bg-[#320700]/80 border border-[#F6EAD8]/25 text-[#F6EAD8] placeholder-[#F6EAD8]/30 px-4 py-2.5 text-sm focus:outline-none focus:border-[#C59B6D]"
          />
        </div>
        <div>
          <label className="block text-[11px] uppercase tracking-[0.2em] text-[#F6EAD8]/75 mb-2">
            City *
          </label>
          <select
            required
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="w-full bg-[#320700] border border-[#F6EAD8]/25 text-[#F6EAD8] px-4 py-2.5 text-sm focus:outline-none focus:border-[#C59B6D]"
          >
            {CITIES.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
            <option value="other">Other City</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block text-[11px] uppercase tracking-[0.2em] text-[#F6EAD8]/75 mb-2">
          Micro-Market &amp; Property Address *
        </label>
        <input
          type="text"
          required
          value={propertyAddress}
          onChange={(e) => setPropertyAddress(e.target.value)}
          placeholder="Building name, street, micro-market, and pin code"
          className="w-full bg-[#320700]/80 border border-[#F6EAD8]/25 text-[#F6EAD8] placeholder-[#F6EAD8]/30 px-4 py-2.5 text-sm focus:outline-none focus:border-[#C59B6D]"
        />
      </div>

      <div>
        <label className="block text-[11px] uppercase tracking-[0.2em] text-[#F6EAD8]/75 mb-2">
          Space Verticals Available *
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {VERTICALS.map((v) => {
            const checked = selectedVerticals.includes(v.slug);
            return (
              <button
                key={v.slug}
                type="button"
                onClick={() => toggleVertical(v.slug)}
                className={`py-2.5 px-3 border text-left text-xs transition-colors cursor-pointer ${
                  checked
                    ? "bg-[#C59B6D] text-[#320700] border-[#C59B6D] font-semibold"
                    : "bg-[#320700]/70 text-[#F6EAD8]/80 border-[#F6EAD8]/20 hover:border-[#C59B6D]/60"
                }`}
              >
                {v.title}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div>
          <label className="block text-[11px] uppercase tracking-[0.2em] text-[#F6EAD8]/75 mb-2">
            Total Capacity / Area (Sq. Ft. or Seats) *
          </label>
          <input
            type="text"
            required
            value={capacitySummary}
            onChange={(e) => setCapacitySummary(e.target.value)}
            placeholder="e.g. 6,500 sq. ft. / 90 seats + 2 boardrooms"
            className="w-full bg-[#320700]/80 border border-[#F6EAD8]/25 text-[#F6EAD8] placeholder-[#F6EAD8]/30 px-4 py-2.5 text-sm focus:outline-none focus:border-[#C59B6D]"
          />
        </div>
        <div>
          <label className="block text-[11px] uppercase tracking-[0.2em] text-[#F6EAD8]/75 mb-2">
            Website or Photo Link (Optional)
          </label>
          <input
            type="text"
            value={websiteUrl}
            onChange={(e) => setWebsiteUrl(e.target.value)}
            placeholder="https://..."
            className="w-full bg-[#320700]/80 border border-[#F6EAD8]/25 text-[#F6EAD8] placeholder-[#F6EAD8]/30 px-4 py-2.5 text-sm focus:outline-none focus:border-[#C59B6D]"
          />
        </div>
      </div>

      <div>
        <label className="block text-[11px] uppercase tracking-[0.2em] text-[#F6EAD8]/75 mb-2">
          Space Highlights, Amenities &amp; Commercial Readiness
        </label>
        <textarea
          rows={3}
          value={spaceHighlights}
          onChange={(e) => setSpaceHighlights(e.target.value)}
          placeholder="Describe GST/ROC documentation readiness, parking, metro access, interior condition, or interest in Tatva Studio upgrades..."
          className="w-full bg-[#320700]/80 border border-[#F6EAD8]/25 text-[#F6EAD8] placeholder-[#F6EAD8]/30 px-4 py-2.5 text-sm focus:outline-none focus:border-[#C59B6D] resize-none"
        />
      </div>

      {errorMsg && (
        <div className="p-3 bg-red-950/60 border border-red-400/50 text-red-200 text-xs">
          {errorMsg}
        </div>
      )}

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full py-4 px-6 bg-[#C59B6D] text-[#320700] hover:bg-[#F6EAD8] disabled:opacity-70 disabled:cursor-not-allowed uppercase tracking-[0.25em] text-xs font-semibold transition-all duration-300 shadow-md cursor-pointer inline-flex items-center justify-center gap-2"
      >
        <span>{isSubmitting ? "Submitting Application..." : "Submit Partner Application"}</span>
        <ArrowRight className="w-4 h-4" />
      </button>
    </form>
  );
}
