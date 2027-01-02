"use client";


import { useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

const VIDEO_POSTER = "/videos/shef%20video.webp";
const VIDEO_EMBED_URL =
  "https://player.vimeo.com/video/1169753957?title=0&byline=0&portrait=0&autoplay=1&autopause=0&app_id=122963";
const VIDEO_TITLE = "Bucks Sauce Intro";

function PlayGlyph({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 19 21"
      fill="none"
      aria-hidden="true"
      className={`h-[21px] w-[19px] ${className ?? ""}`}
    >
      <path
        d="M3.04197 1.98143L18.4239 9.67242C18.7925 9.85668 18.7925 10.3826 18.4239 10.5668L3.04197 18.2578C2.70952 18.4241 2.31836 18.1823 2.31836 17.8106L2.31836 2.42865C2.31836 2.05695 2.70952 1.81521 3.04197 1.98143Z"
        fill="currentColor"
      />
    </svg>
  );
}

/**
 * Full-width chef film from the live About page: the supplied still is the
 * poster, and play opens the Bucks Sauce Intro film in a focus-trapped dialog.
 */
export function AboutChefVideo() {
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const previousActive = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusFrame = requestAnimationFrame(() => {
      closeButtonRef.current?.focus();
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        return;
      }

      if (event.key !== "Tab") return;

      const dialog = dialogRef.current;
      if (!dialog) return;

      const focusable = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'button:not([disabled]), iframe, [href], [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => element.getClientRects().length > 0);

      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;

      if (event.shiftKey) {
        if (active === first || !dialog.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last || !dialog.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      cancelAnimationFrame(focusFrame);
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previousActive?.focus?.();
    };
  }, [open]);

  const dialogWidthStyle: CSSProperties = {
    width: "min(92vw, 1180px, calc((100vh - 110px) * 16 / 9))",
  };

  return (
    <>
      <section
        aria-label="Bucks Sauce chef video"
        className="relative mt-2.5 w-full overflow-x-clip px-2.5"
      >
        <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-[#F5E4C7]/[0.025]">
          <img
            src={VIDEO_POSTER}
            alt=""
            aria-hidden="true"
            width={1920}
            height={1080}
            draggable={false}
            loading="lazy"
            decoding="async"
            className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover"
          />

          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Play the Bucks Sauce chef video"
            aria-haspopup="dialog"
            aria-expanded={open}
            className="group absolute inset-0 z-10 flex cursor-pointer items-center justify-center focus-visible:outline-none"
          >
            <span className="relative flex h-[60px] w-[60px] items-center justify-center lg:h-20 lg:w-20">
              <span
                aria-hidden="true"
                className="absolute left-1/2 top-1/2 h-[60px] w-[60px] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#F5E4C7] bg-[#F5E4C7] transition-colors duration-300 group-hover:bg-[#100B06] group-focus-visible:ring-2 group-focus-visible:ring-[#F5E4C7] group-focus-visible:ring-offset-4 group-focus-visible:ring-offset-[#100B06] lg:h-20 lg:w-20"
              />
              <span
                aria-hidden="true"
                className="relative z-[1] block h-[21px] w-[19px] overflow-hidden text-[#100B06] transition-colors duration-300 group-hover:text-[#F5E4C7]"
              >
                <PlayGlyph className="absolute inset-0 transition-transform duration-300 ease-out group-hover:translate-x-6 motion-reduce:transition-none" />
                <PlayGlyph className="absolute inset-0 -translate-x-6 scale-0 opacity-0 transition-all duration-300 ease-out group-hover:translate-x-0 group-hover:scale-100 group-hover:opacity-100 motion-reduce:transition-none" />
              </span>
            </span>
          </button>
        </div>
      </section>

      {open &&
        createPortal(
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label={VIDEO_TITLE}
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#100B06]/90 p-4 backdrop-blur-[2px]"
            onClick={(event) => {
              if (event.target === event.currentTarget) setOpen(false);
            }}
          >
            <button
              ref={closeButtonRef}
              type="button"
              aria-label="Close video"
              onClick={() => setOpen(false)}
              className="absolute right-5 top-5 z-10 flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl bg-[#F5E4C7] text-[#100B06] transition-colors duration-200 hover:bg-[#FFF1D6] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5E4C7] sm:right-6 sm:top-6"
            >
              <X className="h-5 w-5" strokeWidth={2.2} aria-hidden="true" />
            </button>

            <div
              className="relative overflow-hidden rounded-[10px] bg-black shadow-2xl"
              style={dialogWidthStyle}
              onClick={(event) => event.stopPropagation()}
            >
              <div className="relative aspect-video w-full">
                <iframe
                  src={VIDEO_EMBED_URL}
                  title={VIDEO_TITLE}
                  allow="autoplay; fullscreen; picture-in-picture; clipboard-write; encrypted-media"
                  allowFullScreen
                  className="absolute inset-0 h-full w-full border-0"
                />
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
