"use client";

import React, { useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";

export function SpaceGallery({
  images,
  title,
}: {
  images: string[];
  title: string;
}) {
  const [active, setActive] = useState(0);

  const prev = () => setActive((i) => (i - 1 + images.length) % images.length);
  const next = () => setActive((i) => (i + 1) % images.length);

  return (
    <div className="space-y-4">
      <div className="relative aspect-[16/10] bg-[#320700] border border-[#F6EAD8]/20 overflow-hidden shadow-2xl">
        <Image
          src={images[active] || images[0]}
          alt={`${title} photo ${active + 1}`}
          fill
          sizes="(max-width: 1024px) 100vw, 58vw"
          className="object-cover"
        />

        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={prev}
              aria-label="Previous space photo"
              className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-[#320700]/80 border border-[#F6EAD8]/30 text-[#F6EAD8] hover:bg-[#C59B6D] hover:text-[#320700] flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Next space photo"
              className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-[#320700]/80 border border-[#F6EAD8]/30 text-[#F6EAD8] hover:bg-[#C59B6D] hover:text-[#320700] flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
            <div className="absolute bottom-4 right-4 px-3 py-1 bg-[#320700]/85 border border-[#C59B6D]/40 text-[11px] font-mono text-[#F6EAD8]">
              0{active + 1} / 0{images.length}
            </div>
          </>
        )}
      </div>

      {images.length > 1 && (
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
          {images.map((src, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setActive(idx)}
              className={`relative aspect-[16/10] overflow-hidden border transition-all cursor-pointer ${
                idx === active
                  ? "border-[#C59B6D] ring-1 ring-[#C59B6D]"
                  : "border-[#F6EAD8]/15 opacity-65 hover:opacity-100"
              }`}
            >
              <Image
                src={src}
                alt={`${title} thumbnail ${idx + 1}`}
                fill
                sizes="(max-width: 640px) 33vw, 15vw"
                className="object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
