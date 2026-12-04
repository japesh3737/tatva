"use client";

import React, { useState } from "react";
import { MapPin, ExternalLink } from "lucide-react";

export function LazyLocationMap({
  addressLine,
  cityName,
  spaceName,
}: {
  addressLine: string;
  cityName: string;
  spaceName: string;
}) {
  const [loaded, setLoaded] = useState(false);
  const query = encodeURIComponent(`${addressLine}, ${cityName}, India`);

  return (
    <div className="bg-[#320700]/70 border border-[#F6EAD8]/15 p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-[0.25em] text-[#C59B6D] block">
            Location Preview
          </span>
          <div className="text-sm text-[#F6EAD8] flex items-center gap-1.5 mt-1">
            <MapPin className="w-4 h-4 text-[#C59B6D] shrink-0" />
            <span>{addressLine}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!loaded && (
            <button
              type="button"
              onClick={() => setLoaded(true)}
              className="px-4 py-2 bg-[#C59B6D] text-[#320700] hover:bg-[#F6EAD8] text-[11px] uppercase tracking-[0.2em] font-semibold transition-colors cursor-pointer"
            >
              Load Map
            </button>
          )}
          <a
            href={`https://www.openstreetmap.org/search?query=${query}`}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-2 border border-[#F6EAD8]/25 text-[11px] uppercase tracking-[0.18em] text-[#F6EAD8]/85 hover:border-[#C59B6D] hover:text-[#C59B6D] inline-flex items-center gap-1.5 transition-colors"
          >
            <span>Open Map</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>

      {loaded && (
        <div className="aspect-[16/9] w-full border border-[#F6EAD8]/15 overflow-hidden bg-[#2A0600]">
          <iframe
            title={`Map showing ${spaceName}`}
            src={`https://maps.google.com/maps?q=${query}&t=&z=14&ie=UTF8&iwloc=&output=embed`}
            className="w-full h-full border-0"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      )}
    </div>
  );
}
