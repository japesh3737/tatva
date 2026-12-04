"use client";

export type TatvaAnalyticsEvent =
  | "vertical_view"
  | "city_view"
  | "listing_view"
  | "enquiry_start"
  | "enquiry_submit"
  | "partner_application_start"
  | "partner_application_submit"
  | "booking_request";

declare global {
  interface Window {
    dataLayer?: Array<Record<string, unknown>>;
    gtag?: (...args: unknown[]) => void;
  }
}

export function trackTatvaEvent(
  event: TatvaAnalyticsEvent,
  params: Record<string, string | number | boolean | undefined> = {}
) {
  if (typeof window === "undefined") return;

  const cleanParams: Record<string, string | number | boolean> = {};
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined) cleanParams[k] = v;
  }

  try {
    // 1. Preserve Google Analytics (gtag) if loaded
    if (typeof window.gtag === "function") {
      window.gtag("event", event, cleanParams);
    }

    // 2. Preserve Google Tag Manager / dataLayer if present
    if (Array.isArray(window.dataLayer)) {
      window.dataLayer.push({
        event,
        ...cleanParams,
      });
    }

    // 3. Emit a standard DOM custom event for diagnostics & QA listeners
    window.dispatchEvent(
      new CustomEvent("tatva:analytics", {
        detail: { event, params: cleanParams, timestamp: Date.now() },
      })
    );
  } catch {
    // Never let analytics failure interrupt UX
  }
}
