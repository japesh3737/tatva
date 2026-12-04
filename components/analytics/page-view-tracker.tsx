"use client";

import { useEffect } from "react";
import { TatvaAnalyticsEvent, trackTatvaEvent } from "@/lib/analytics";

export function PageViewTracker({
  event,
  params,
}: {
  event: TatvaAnalyticsEvent;
  params: Record<string, string | number | boolean | undefined>;
}) {
  useEffect(() => {
    trackTatvaEvent(event, params);
    // Track once per mount/slug change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [event, JSON.stringify(params)]);

  return null;
}
