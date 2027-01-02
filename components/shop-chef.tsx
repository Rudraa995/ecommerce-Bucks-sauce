"use client";


import { useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { motion, type Variants } from "framer-motion";
import { X } from "lucide-react";
import { useMotionPlay } from "@/lib/use-motion-play";

const DISPLAY_FONT =
  '"Peperoncino Sans Custom", var(--font-anton), "Anton", sans-serif';

/**
 * The supplied `public/videos/shef video.webp` is the chef-film still, so it
 * serves as the card poster. The play button opens the same film the live site
 * embeds (Vimeo "Bucks Sauce Intro") in a fullscreen dialog.
 */
const VIDEO_POSTER = "/videos/shef%20video.webp";
const VIDEO_EMBED_URL =
  "https://player.vimeo.com/video/1169753957?title=0&byline=0&portrait=0&autoplay=1&autopause=0&app_id=122963";
const VIDEO_TITLE = "Bucks Sauce Intro";

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

const triggerVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08 } },
};

const logoGroupVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07 } },
};

const leftAntlerVariants: Variants = {
  hidden: { opacity: 0, scale: 0, rotate: -50, y: 40 },
  show: {
    opacity: 1,
    scale: 1,
    rotate: 0,
    y: 0,
    transition: { duration: 0.55, ease: EASE_OUT },
  },
};

const hatVariants: Variants = {
  hidden: { opacity: 0, scale: 0, y: 20 },
  show: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: 0.55, ease: EASE_OUT },
  },
};

const rightAntlerVariants: Variants = {
  hidden: { opacity: 0, scale: 0, rotate: 50, y: 40 },
  show: {
    opacity: 1,
    scale: 1,
    rotate: 0,
    y: 0,
    transition: { duration: 0.55, ease: EASE_OUT },
  },
};

const headingGroupVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.1 } },
};

const smallTitleVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.022 } },
};

const bigTitleVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.045 } },
};

const charVariants: Variants = {
  hidden: { opacity: 0, y: "0.55em", rotate: 3 },
  show: {
    opacity: 1,
    y: "0em",
    rotate: 0,
    transition: { duration: 0.65, ease: EASE_OUT },
  },
};

const videoVariants: Variants = {
  hidden: { opacity: 0, y: 48 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.7, ease: EASE_OUT },
  },
};

/** Splits text into per-character spans while keeping words unbreakable. */
function AnimatedChars({ text, play }: { text: string; play: boolean }) {
  const words = text.split(" ");

  return (
    <>
      {words.map((word, wordIndex) => (
        <span
          key={`${word}-${wordIndex}`}
          className="inline-block whitespace-nowrap"
          aria-hidden="true"
        >
          {Array.from(word).map((char, charIndex) => (
            <motion.span
              key={charIndex}
              variants={play ? charVariants : undefined}
              className="inline-block will-change-transform"
            >
              {char}
            </motion.span>
          ))}
          {wordIndex < words.length - 1 ? "\u00A0" : null}
        </span>
      ))}
    </>
  );
}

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

export function ShopChef() {
  const play = useMotionPlay();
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
    <section
      aria-labelledby="meet-chef-heading"
      className="relative mt-10 w-full overflow-x-clip px-[5px] pt-20 text-[#F5E4C7] lg:px-2.5 lg:pt-[300px]"
    >
      {/* Faint sunburst behind the crest and title */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-0 w-[80vw] -translate-x-1/2 opacity-[0.15]"
      >
        <img
          src="/images/shop/chef-burst.svg"
          alt=""
          draggable={false}
          className="block h-auto w-full select-none"
        />
      </div>

      <motion.div
        key={play ? "chef-motion" : "chef-static"}
        {...(play
          ? {
              variants: triggerVariants,
              initial: "hidden" as const,
              whileInView: "show" as const,
              viewport: { once: true, amount: 0.35 },
            }
          : {})}
        className="relative z-10 flex flex-col items-center"
      >
        <motion.div
          variants={play ? logoGroupVariants : undefined}
          className="flex w-auto items-start justify-center"
        >
          <div className="w-16 translate-x-2">
            <motion.div
              variants={play ? leftAntlerVariants : undefined}
              className="origin-bottom-right"
            >
              <img
                src="/images/shop/chef-antler.svg"
                alt=""
                aria-hidden="true"
                draggable={false}
                className="block h-auto w-full select-none"
              />
            </motion.div>
          </div>

          <div className="w-[72px] translate-y-2">
            <motion.div
              variants={play ? hatVariants : undefined}
              className="origin-bottom"
            >
              <img
                src="/images/shop/chef-hat.svg"
                alt=""
                aria-hidden="true"
                draggable={false}
                className="block h-auto w-full select-none"
              />
            </motion.div>
          </div>

          <div className="w-16 -translate-x-2">
            <motion.div
              variants={play ? rightAntlerVariants : undefined}
              className="origin-bottom-left"
            >
              <img
                src="/images/shop/chef-antler.svg"
                alt=""
                aria-hidden="true"
                draggable={false}
                className="block h-auto w-full -scale-x-100 select-none"
              />
            </motion.div>
          </div>
        </motion.div>

        <motion.h2
          id="meet-chef-heading"
          aria-label="Meet the chef in action"
          variants={play ? headingGroupVariants : undefined}
          className="flex flex-col items-center text-center"
        >
          <motion.span
            variants={play ? smallTitleVariants : undefined}
            aria-hidden="true"
            className="shop-hero-title block whitespace-nowrap uppercase"
            style={{ fontFamily: DISPLAY_FONT }}
          >
            <AnimatedChars text="Meet the chef in" play={play} />
          </motion.span>

          <motion.span
            variants={play ? bigTitleVariants : undefined}
            aria-hidden="true"
            className="mt-[0.065em] block whitespace-nowrap text-[30vw] uppercase leading-[0.8] tracking-[-0.02em] text-transparent"
            style={{
              fontFamily: DISPLAY_FONT,
              WebkitTextStroke: "2px #F5E4C7",
              paintOrder: "stroke fill",
            }}
          >
            <AnimatedChars text="Action" play={play} />
          </motion.span>
        </motion.h2>
      </motion.div>

      {/* Video card */}
      <motion.div
        key={play ? "video-motion" : "video-static"}
        {...(play
          ? {
              variants: videoVariants,
              initial: "hidden" as const,
              whileInView: "show" as const,
              viewport: { once: true, amount: 0.15 },
            }
          : {})}
        className="relative z-10 mt-10 w-full"
      >
        <div className="relative aspect-video w-full overflow-hidden rounded-[10px] bg-[#F5E4C7]/[0.025]">
          <img
            src={VIDEO_POSTER}
            alt=""
            aria-hidden="true"
            width={1920}
            height={1080}
            draggable={false}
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
      </motion.div>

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
    </section>
  );
}
