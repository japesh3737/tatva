import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, AlertTriangle, FileText } from "lucide-react";
import { getLegalDocumentBySlug } from "@/lib/marketplace-queries";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";

export const dynamic = "force-dynamic";

const FALLBACK_LEGAL: Record<
  string,
  { title: string; summary: string; version: string; body: string }
> = {
  "privacy-policy": {
    title: "Privacy Notice & Data Protection Policy",
    summary:
      "How Tatva collects, stores, and processes enquiry, booking, and partner onboarding submissions.",
    version: "v1.0-placeholder",
    body: "This is a placeholder privacy notice pending final legal sign-off. Submissions are persisted in PostgreSQL, partner files are stored in private non-public storage with malware scanning, and contact/deletion requests can be sent to concierge@tatvadesign.in.",
  },
  "terms-of-use": {
    title: "Platform Terms of Use",
    summary: "Terms governing browsing, enquiry submission, and booking requests on Tatva.",
    version: "v1.0-placeholder",
    body: "This is a placeholder Terms of Use document pending final legal sign-off.",
  },
  "partner-agreement": {
    title: "Partner Listing & Onboarding Agreement",
    summary: "Terms governing workspace partner applications, verification, and listings.",
    version: "v1.0-placeholder",
    body: "This is a placeholder Partner Agreement pending final legal sign-off.",
  },
  "refund-policy": {
    title: "Cancellation & Refund Policy",
    summary: "Cancellation, rescheduling, and refund terms for packages and booking requests.",
    version: "v1.0-placeholder",
    body: "This is a placeholder Refund Policy pending final legal sign-off.",
  },
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const doc = await getLegalDocumentBySlug(slug);
  const fallback = FALLBACK_LEGAL[slug];
  if (!doc && !fallback) {
    return { title: "Legal Document Not Found | Tatva" };
  }
  const title = doc?.title ?? fallback.title;
  const description = doc?.summary ?? fallback.summary;
  return {
    title: `${title} | Tatva`,
    description,
    alternates: { canonical: `/legal/${slug}` },
  };
}

export default async function LegalPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const doc = await getLegalDocumentBySlug(slug);
  const fallback = FALLBACK_LEGAL[slug];

  if (!doc && !fallback) {
    notFound();
  }

  const title = doc?.title ?? fallback.title;
  const summary = doc?.summary ?? fallback.summary;
  const version = doc?.version ?? fallback.version;
  const body = doc?.bodyMarkdown ?? fallback.body;
  const isPlaceholder = doc ? doc.isPlaceholder : true;

  return (
    <div className="min-h-screen bg-[#4A0A00] text-[#F6EAD8] bg-tatva-grain flex flex-col">
      <SiteHeader />

      <main className="flex-1 max-w-4xl mx-auto w-full px-6 sm:px-12 py-14 sm:py-20 space-y-8">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.22em] text-[#C59B6D] hover:text-[#F6EAD8] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Home</span>
        </Link>

        <header className="space-y-3 border-b border-[#F6EAD8]/15 pb-6">
          <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono uppercase tracking-[0.25em] text-[#C59B6D]">
            <FileText className="w-4 h-4" />
            <span>Legal &amp; Compliance</span>
            <span>•</span>
            <span>Version: {version}</span>
          </div>
          <h1
            className="text-3xl sm:text-5xl font-normal text-[#F6EAD8]"
            style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
          >
            {title}
          </h1>
          <p className="text-sm text-[#F6EAD8]/80 font-light">{summary}</p>
        </header>

        {isPlaceholder && (
          <div
            role="note"
            className="p-4 bg-[#320700] border border-[#C59B6D]/60 text-xs text-[#F6EAD8]/90 flex items-start gap-3"
          >
            <AlertTriangle className="w-4 h-4 text-[#C59B6D] shrink-0 mt-0.5" />
            <div>
              <strong className="text-[#C59B6D] uppercase tracking-wider font-mono block mb-1">
                Placeholder Legal Text — Pending Legal Counsel Sign-Off
              </strong>
              <span>
                This document is editable directly in Admin → Settings &amp; Legal without code changes.
              </span>
            </div>
          </div>
        )}

        <article className="bg-[#320700]/75 border border-[#F6EAD8]/15 p-6 sm:p-10 space-y-4 text-sm text-[#F6EAD8]/85 font-light leading-relaxed whitespace-pre-wrap">
          {body}
        </article>
      </main>

      <SiteFooter />
    </div>
  );
}
