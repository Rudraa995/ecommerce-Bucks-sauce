"use client";


import { useState } from "react";
import { X } from "lucide-react";

const MESSAGE = "BUILD YOUR OWN 3-PACK";

const ITEMS_PER_GROUP = 8;

function MarqueeGroup() {
  return (
    <div className="flex h-full min-w-[100vw] shrink-0 items-center justify-around">
      {Array.from({ length: ITEMS_PER_GROUP }, (_, i) => (
        <span
          key={i}
          className="flex items-center whitespace-nowrap font-display text-[1.05rem] uppercase leading-none tracking-[0.09em]"
        >
          <span className="px-5">{MESSAGE}</span>
          <span className="inline-block h-1.5 w-1.5 rotate-45 bg-mustard" />
        </span>
      ))}
    </div>
  );
}

export function TopMarquee() {
  const [open, setOpen] = useState(true);

  if (!open) return null;

  return (
    <div className="flex h-9 w-full items-stretch overflow-hidden text-cream">
      <div
        role="region"
        aria-label="Announcement"
        className="relative min-w-0 flex-1 overflow-hidden"
      >
        <div
          className="marquee-track flex h-full w-max items-center motion-reduce:hidden"
          aria-hidden="true"
        >
          <MarqueeGroup />
          <MarqueeGroup />
        </div>
        <p
          aria-hidden="true"
          className="hidden h-full items-center justify-center whitespace-nowrap px-2 font-display text-[1.05rem] uppercase leading-none tracking-[0.09em] motion-reduce:flex"
        >
          {MESSAGE}
        </p>
        <span className="sr-only">{MESSAGE}</span>
      </div>

      <button
        type="button"
        onClick={() => setOpen(false)}
        aria-label="Close announcement"
        className="relative z-10 flex w-10 shrink-0 items-center justify-center border-l border-cream/15 text-cream transition-transform duration-150 hover:scale-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-mustard"
      >
        <X className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
      </button>
    </div>
  );
}
