"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Hash, ArrowRight, ShieldCheck, Upload } from "lucide-react";
import { CITIES, CityDefinition, VERTICALS, VerticalSlug } from "@/lib/spaces";
import { TurnstileWidget } from "@/components/forms/turnstile-widget";
import { trackTatvaEvent } from "@/lib/analytics";

interface PartnerReceipt {
  referenceId: string;
  organizationName: string;
  verticalTags: string[];
  uploadedFilesCount: number;
}

export function PartnerApplicationForm({
  cities = CITIES,
}: {
  cities?: CityDefinition[];
}) {
  const [contactName, setContactName] = useState("");
  const [roleTitle, setRoleTitle] = useState("");
  const [organizationName, setOrganizationName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState(cities[0]?.slug || "mumbai");
  const [propertyAddress, setPropertyAddress] = useState("");
  const [selectedVerticals, setSelectedVerticals] = useState<VerticalSlug[]>([
    "private-offices",
  ]);
  const [capacitySummary, setCapacitySummary] = useState("");
  const [packageSlug, setPackageSlug] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [spaceHighlights, setSpaceHighlights] = useState("");

  // Private file uploads (never exposed publicly)
  const [documentFiles, setDocumentFiles] = useState<File[]>([]);
  const [photoFiles, setPhotoFiles] = useState<File[]>([]);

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
  const [receipt, setReceipt] = useState<PartnerReceipt | null>(null);

  const trackStartOnce = () => {
    if (!startedTrackedRef.current) {
      startedTrackedRef.current = true;
      trackTatvaEvent("partner_application_start", { city });
    }
  };

  const toggleVertical = (slug: VerticalSlug) => {
    setSelectedVerticals((prev) =>
      prev.includes(slug) ? prev.filter((item) => item !== slug) : [...prev, slug]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (selectedVerticals.length === 0) {
      setErrorMsg("Please select at least one space vertical you can offer.");
      return;
    }

    if (documentFiles.length > 5) {
      setErrorMsg("Maximum 5 compliance documents allowed.");
      return;
    }
    if (photoFiles.length > 8) {
      setErrorMsg("Maximum 8 property photos allowed.");
      return;
    }
    if (documentFiles.length + photoFiles.length > 10) {
      setErrorMsg("Maximum 10 files total per submission.");
      return;
    }

    if (!consentAccepted) {
      setErrorMsg("Please accept the Privacy Notice and Partner Agreement consent checkbox.");
      return;
    }

    setIsSubmitting(true);

    try {
      const formData = new FormData();
      formData.set(
        "payload",
        JSON.stringify({
          contactName,
          roleTitle,
          organizationName,
          email,
          phone,
          city,
          propertyAddress,
          verticals: selectedVerticals,
          capacitySummary,
          packageSlug: packageSlug || undefined,
          websiteUrl,
          spaceHighlights,
          consentAccepted,
          honeypot,
          formLoadedAt: formLoadedAtRef.current,
          turnstileToken,
        })
      );

      for (const doc of documentFiles) {
        formData.append("documents", doc);
      }
      for (const photo of photoFiles) {
        formData.append("photos", photo);
      }

      const response = await fetch("/api/partner", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        setErrorMsg(data.message || "Unable to submit partner application.");
        return;
      }

      trackTatvaEvent("partner_application_submit", {
        city,
        referenceId: data.referenceId,
        verticalCount: selectedVerticals.length,
      });

      setReceipt({
        referenceId: data.referenceId,
        organizationName,
        verticalTags: data.verticalTags,
        uploadedFilesCount: data.uploadedFilesCount ?? 0,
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
            Partner Application Saved
          </span>
          <h3
            className="text-2xl sm:text-3xl font-normal text-[#F6EAD8]"
            style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
          >
            Thank You for Applying to Partner with Tatva
          </h3>
          <p className="text-sm text-[#F6EAD8]/80 font-light max-w-lg mx-auto leading-relaxed">
            Your application has been saved under the <strong className="text-[#F6EAD8]">Payment Pending / Contact Tatva</strong> path and routed to our onboarding team. A one-time registration fee applies — Tatva will share the applicable amount and package with you before any payment.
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
            <span className="text-[#F6EAD8]/60">PAYMENT PATH</span>
            <span className="text-[#C59B6D]">Payment Pending / Contact Tatva</span>
          </div>
          <div className="flex items-center justify-between gap-2 border-b border-[#F6EAD8]/10 pb-2">
            <span className="text-[#F6EAD8]/60">ORGANIZATION</span>
            <span className="text-[#F6EAD8] text-right">{receipt.organizationName}</span>
          </div>
          <div className="flex items-center justify-between gap-2 border-b border-[#F6EAD8]/10 pb-2">
            <span className="text-[#F6EAD8]/60">PRIVATE FILES</span>
            <span className="text-[#F6EAD8]">{receipt.uploadedFilesCount} stored &amp; scanned</span>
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
      onFocus={trackStartOnce}
      className="bg-[#4A0A00] border border-[#F6EAD8]/20 p-6 sm:p-10 shadow-2xl space-y-6"
    >
      {/* Honeypot */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="ptr-honeypot">Leave empty</label>
        <input
          id="ptr-honeypot"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
        />
      </div>

      <div className="border-b border-[#F6EAD8]/15 pb-4">
        <span className="text-[11px] font-mono uppercase tracking-[0.28em] text-[#C59B6D] block mb-1">
          Partner Onboarding • Private Document &amp; Photo Intake
        </span>
        <h3
          className="text-2xl sm:text-3xl font-normal text-[#F6EAD8]"
          style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
        >
          Partner Space Application
        </h3>
      </div>

      <div className="p-4 bg-[#320700]/80 border-l-2 border-[#C59B6D] flex items-start gap-3 text-xs text-[#F6EAD8]/80 font-light">
        <ShieldCheck className="w-4 h-4 text-[#C59B6D] shrink-0 mt-0.5" />
        <span>
          Uploaded compliance documents and property photos are scanned for malware and saved to private storage (never reachable from a public URL). Listings go live only after admin review and approval.
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div>
          <label
            htmlFor="ptr-contactName"
            className="block text-[11px] uppercase tracking-[0.2em] text-[#F6EAD8]/75 mb-2"
          >
            Contact Person Name *
          </label>
          <input
            id="ptr-contactName"
            type="text"
            required
            value={contactName}
            onChange={(e) => setContactName(e.target.value)}
            placeholder="e.g. Rohan Deshmukh"
            className="w-full bg-[#320700]/80 border border-[#F6EAD8]/25 text-[#F6EAD8] placeholder-[#F6EAD8]/30 px-4 py-2.5 text-sm focus:outline-none focus:border-[#C59B6D]"
          />
        </div>
        <div>
          <label
            htmlFor="ptr-roleTitle"
            className="block text-[11px] uppercase tracking-[0.2em] text-[#F6EAD8]/75 mb-2"
          >
            Role / Designation *
          </label>
          <input
            id="ptr-roleTitle"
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
          <label
            htmlFor="ptr-orgName"
            className="block text-[11px] uppercase tracking-[0.2em] text-[#F6EAD8]/75 mb-2"
          >
            Space / Organization Brand Name *
          </label>
          <input
            id="ptr-orgName"
            type="text"
            required
            value={organizationName}
            onChange={(e) => setOrganizationName(e.target.value)}
            placeholder="e.g. Solstice Workspaces Pvt. Ltd."
            className="w-full bg-[#320700]/80 border border-[#F6EAD8]/25 text-[#F6EAD8] placeholder-[#F6EAD8]/30 px-4 py-2.5 text-sm focus:outline-none focus:border-[#C59B6D]"
          />
        </div>
        <div>
          <label
            htmlFor="ptr-email"
            className="block text-[11px] uppercase tracking-[0.2em] text-[#F6EAD8]/75 mb-2"
          >
            Work Email *
          </label>
          <input
            id="ptr-email"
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
          <label
            htmlFor="ptr-phone"
            className="block text-[11px] uppercase tracking-[0.2em] text-[#F6EAD8]/75 mb-2"
          >
            Phone / WhatsApp *
          </label>
          <input
            id="ptr-phone"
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
            htmlFor="ptr-city"
            className="block text-[11px] uppercase tracking-[0.2em] text-[#F6EAD8]/75 mb-2"
          >
            City *
          </label>
          <select
            id="ptr-city"
            required
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="w-full bg-[#320700] border border-[#F6EAD8]/25 text-[#F6EAD8] px-4 py-2.5 text-sm focus:outline-none focus:border-[#C59B6D]"
          >
            {cities.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
            <option value="other">Other City</option>
          </select>
        </div>
      </div>

      <div>
        <label
          htmlFor="ptr-address"
          className="block text-[11px] uppercase tracking-[0.2em] text-[#F6EAD8]/75 mb-2"
        >
          Micro-Market &amp; Property Address *
        </label>
        <input
          id="ptr-address"
          type="text"
          required
          value={propertyAddress}
          onChange={(e) => setPropertyAddress(e.target.value)}
          placeholder="Building name, street, micro-market, and pin code"
          className="w-full bg-[#320700]/80 border border-[#F6EAD8]/25 text-[#F6EAD8] placeholder-[#F6EAD8]/30 px-4 py-2.5 text-sm focus:outline-none focus:border-[#C59B6D]"
        />
      </div>

      <div>
        <span className="block text-[11px] uppercase tracking-[0.2em] text-[#F6EAD8]/75 mb-2">
          Space Verticals Available *
        </span>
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

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div>
          <label
            htmlFor="ptr-capacity"
            className="block text-[11px] uppercase tracking-[0.2em] text-[#F6EAD8]/75 mb-2"
          >
            Total Capacity / Area *
          </label>
          <input
            id="ptr-capacity"
            type="text"
            required
            value={capacitySummary}
            onChange={(e) => setCapacitySummary(e.target.value)}
            placeholder="e.g. 6,500 sq. ft. / 90 seats"
            className="w-full bg-[#320700]/80 border border-[#F6EAD8]/25 text-[#F6EAD8] placeholder-[#F6EAD8]/30 px-4 py-2.5 text-sm focus:outline-none focus:border-[#C59B6D]"
          />
        </div>
        <div>
          <label
            htmlFor="ptr-package"
            className="block text-[11px] uppercase tracking-[0.2em] text-[#F6EAD8]/75 mb-2"
          >
            Preferred Partner Package
          </label>
          <select
            id="ptr-package"
            value={packageSlug}
            onChange={(e) => setPackageSlug(e.target.value)}
            className="w-full bg-[#320700] border border-[#F6EAD8]/25 text-[#F6EAD8] px-4 py-2.5 text-sm focus:outline-none focus:border-[#C59B6D]"
          >
            <option value="">Share Package &amp; Fee with Me (Enquire)</option>
            <option value="founding">Founding Partner (Fee shared by Tatva)</option>
            <option value="standard">Standard Partner (Fee shared by Tatva)</option>
            <option value="premium">Premium Partner (Fee shared by Tatva)</option>
          </select>
        </div>
        <div>
          <label
            htmlFor="ptr-website"
            className="block text-[11px] uppercase tracking-[0.2em] text-[#F6EAD8]/75 mb-2"
          >
            Website Link (Optional)
          </label>
          <input
            id="ptr-website"
            type="url"
            value={websiteUrl}
            onChange={(e) => setWebsiteUrl(e.target.value)}
            placeholder="https://..."
            className="w-full bg-[#320700]/80 border border-[#F6EAD8]/25 text-[#F6EAD8] placeholder-[#F6EAD8]/30 px-4 py-2.5 text-sm focus:outline-none focus:border-[#C59B6D]"
          />
        </div>
      </div>

      {/* Private File Uploads */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 p-5 bg-[#320700]/75 border border-[#C59B6D]/30">
        <div>
          <label
            htmlFor="ptr-documents"
            className="flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-[#C59B6D] mb-2"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Compliance / KYC Docs (Private, Max 5)</span>
          </label>
          <input
            id="ptr-documents"
            type="file"
            multiple
            accept=".pdf,.png,.jpg,.jpeg,.webp,application/pdf,image/png,image/jpeg,image/webp"
            onChange={(e) => setDocumentFiles(Array.from(e.target.files || []))}
            className="w-full text-xs text-[#F6EAD8]/80 file:mr-3 file:py-2 file:px-3 file:border file:border-[#C59B6D]/50 file:bg-[#4A0A00] file:text-[#F6EAD8] file:text-[11px] file:uppercase file:tracking-wider"
          />
          <p className="text-[11px] text-[#F6EAD8]/60 mt-1.5">
            PDF, JPG, PNG, or WEBP up to 10 MB each.{" "}
            {documentFiles.length > 0 && `${documentFiles.length} selected.`}
          </p>
        </div>

        <div>
          <label
            htmlFor="ptr-photos"
            className="flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-[#C59B6D] mb-2"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Property Photos (Private, Max 8)</span>
          </label>
          <input
            id="ptr-photos"
            type="file"
            multiple
            accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
            onChange={(e) => setPhotoFiles(Array.from(e.target.files || []))}
            className="w-full text-xs text-[#F6EAD8]/80 file:mr-3 file:py-2 file:px-3 file:border file:border-[#C59B6D]/50 file:bg-[#4A0A00] file:text-[#F6EAD8] file:text-[11px] file:uppercase file:tracking-wider"
          />
          <p className="text-[11px] text-[#F6EAD8]/60 mt-1.5">
            JPG, PNG, or WEBP up to 10 MB each.{" "}
            {photoFiles.length > 0 && `${photoFiles.length} selected.`}
          </p>
        </div>
      </div>

      <div>
        <label
          htmlFor="ptr-highlights"
          className="block text-[11px] uppercase tracking-[0.2em] text-[#F6EAD8]/75 mb-2"
        >
          Space Highlights, Separate Virtual Address Confirmations &amp; Readiness
        </label>
        <textarea
          id="ptr-highlights"
          rows={3}
          value={spaceHighlights}
          onChange={(e) => setSpaceHighlights(e.target.value)}
          placeholder="Specify Mailing Address handling details, whether separate Registered-Office or GST-related requests may be considered subject to KYC/legal requirements, plus parking or metro access..."
          className="w-full bg-[#320700]/80 border border-[#F6EAD8]/25 text-[#F6EAD8] placeholder-[#F6EAD8]/30 px-4 py-2.5 text-sm focus:outline-none focus:border-[#C59B6D] resize-none"
        />
      </div>

      <div className="p-4 bg-[#320700]/85 border border-[#C59B6D]/40 text-xs text-[#F6EAD8]/85 leading-relaxed">
        <strong className="text-[#C59B6D] uppercase tracking-wider font-mono block mb-1">
          One-Time Registration Fee — Payment Pending / Contact Tatva
        </strong>
        <span>
          A one-time registration fee applies upon partner onboarding, with the applicable amount and package shared directly by Tatva before any payment. No online payment is collected on this form.
        </span>
      </div>

      <label className="flex items-start gap-3 p-3.5 bg-[#320700]/70 border border-[#F6EAD8]/15 text-xs text-[#F6EAD8]/85 cursor-pointer">
        <input
          type="checkbox"
          required
          checked={consentAccepted}
          onChange={(e) => setConsentAccepted(e.target.checked)}
          className="mt-0.5 accent-[#C59B6D]"
        />
        <span>
          I confirm I am authorized to submit these property details and accept the{" "}
          <Link
            href="/legal/privacy-policy"
            target="_blank"
            className="text-[#C59B6D] underline hover:text-[#F6EAD8]"
          >
            Privacy Notice
          </Link>{" "}
          and{" "}
          <Link
            href="/legal/partner-agreement"
            target="_blank"
            className="text-[#C59B6D] underline hover:text-[#F6EAD8]"
          >
            Partner Onboarding Agreement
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
        className="w-full py-4 px-6 bg-[#C59B6D] text-[#320700] hover:bg-[#F6EAD8] disabled:opacity-70 disabled:cursor-not-allowed uppercase tracking-[0.25em] text-xs font-semibold transition-[color,background-color,border-color,box-shadow,transform] duration-300 shadow-md cursor-pointer inline-flex items-center justify-center gap-2"
      >
        <span>{isSubmitting ? "Submitting Application..." : "Submit Partner Application"}</span>
        <ArrowRight className="w-4 h-4" />
      </button>
    </form>
  );
}
