"use client";


import { Fragment, type CSSProperties } from "react";
import { motion, useReducedMotion, type Variants } from "framer-motion";
import { useIntroReady } from "@/components/intro-ready";

const DISPLAY_FONT =
  '"Peperoncino Sans Custom", var(--font-anton), "Anton", sans-serif';

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

const charVariants: Variants = {
  hidden: { opacity: 0, y: "0.55em", rotate: 3 },
  show: {
    opacity: 1,
    y: "0em",
    rotate: 0,
    transition: { duration: 0.65, ease: EASE_OUT },
  },
};

const headingGroupVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.028 } },
};

const mascotVariants: Variants = {
  hidden: { opacity: 0, scale: 0.4, rotate: -18 },
  show: {
    opacity: 1,
    scale: 1,
    rotate: 0,
    transition: { duration: 0.6, ease: EASE_OUT },
  },
};

const wordVariants: Variants = {
  hidden: { opacity: 0, y: "0.45em" },
  show: {
    opacity: 1,
    y: "0em",
    transition: { duration: 0.5, ease: EASE_OUT },
  },
};

const descriptionVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.03, delayChildren: 0.45 } },
};

const DESCRIPTION =
  "This is where you stop talking about sauce and actually get some.";

function floatStyle(
  amp: string,
  dur: string,
  delay = "0s",
  rotFrom = "0deg",
  rotTo = "0deg",
): CSSProperties {
  return {
    "--shop-amp": amp,
    "--shop-dur": dur,
    "--shop-delay": delay,
    "--shop-rot-from": rotFrom,
    "--shop-rot-to": rotTo,
  } as CSSProperties;
}

/** Splits text into per-character spans while keeping words unbreakable. */
function AnimatedChars({ text }: { text: string }) {
  const words = text.split(" ");

  return (
    <>
      {words.map((word, wordIndex) => (
        <span
          key={wordIndex}
          className="inline-block whitespace-nowrap"
          aria-hidden="true"
        >
          {Array.from(word).map((char, charIndex) => (
            <motion.span
              key={charIndex}
              variants={charVariants}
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

export function ShopHero() {
  const reduceMotion = useReducedMotion();
  const introReady = useIntroReady();
  const play = !reduceMotion;
  const state = play && !introReady ? "hidden" : "show";

  return (
    <section
      aria-label="Shop"
      className="relative flex w-full flex-col items-center justify-center overflow-x-clip px-4 pb-[48px] pt-2 text-center text-[#F5E4C7] sm:px-6 lg:pb-[140px] lg:pt-[20px]"
    >
      {/* Floating fruit layer */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {/* Sharp pineapple wedge, overlapping the header on desktop */}
        <div
          className="shop-float absolute left-[20%] top-[-215px] z-50 hidden w-[160px] lg:block"
          style={floatStyle("12px", "6.5s", "0s", "6deg", "14deg")}
        >
          <img
            src="/images/processed/pineapple-wedge-cutout.png"
            alt=""
            draggable={false}
            className="h-auto w-full select-none object-contain drop-shadow-[0_18px_28px_rgba(0,0,0,0.35)]"
          />
        </div>

        {/* Blurred habanero, right edge */}
        <div
          className="shop-float absolute right-[-38px] top-[18px] z-0 w-[116px] sm:w-[150px] lg:right-[-26px] lg:top-[44px] lg:w-[216px]"
          style={floatStyle("16px", "7.5s", "0.8s", "-4deg", "3deg")}
        >
          <img
            src="/images/shop/hero-pepper-blur.png"
            alt=""
            draggable={false}
            className="h-auto w-full select-none object-contain"
          />
        </div>

        {/* Blurred onion, bottom-left edge */}
        <div
          className="shop-float absolute bottom-[22px] left-[-34px] z-0 w-[118px] sm:w-[140px] lg:bottom-[10px] lg:left-[-40px] lg:w-[170px]"
          style={floatStyle("14px", "8s", "0.4s", "3deg", "-3deg")}
        >
          <img
            src="/images/shop/hero-onion-blur.png"
            alt=""
            draggable={false}
            className="h-auto w-full select-none object-contain"
          />
        </div>
      </div>

      <div className="relative z-10 flex w-full flex-col items-center gap-10 lg:gap-[3.125vw]">
        {/* Peach mascot sits above the heading on mobile/tablet */}
        <motion.span
          initial={play ? "hidden" : false}
          animate={state}
          variants={mascotVariants}
          aria-hidden="true"
          className="inline-flex lg:hidden"
        >
          <img
            src="/images/shop/hero-peach-mascot.png"
            alt=""
            draggable={false}
            className="shop-float h-[96px] w-[96px] select-none object-contain"
            style={floatStyle("7px", "4.2s")}
          />
        </motion.span>

        <h1
          aria-label="Sauce made from real ingredients"
          className="shop-hero-title w-full uppercase"
          style={{ fontFamily: DISPLAY_FONT }}
        >
          {/* Mobile / tablet heading */}
          <motion.span
            initial={play ? "hidden" : false}
            animate={state}
            variants={headingGroupVariants}
            className="block lg:hidden"
          >
            <span className="block">
              <AnimatedChars text="Sauce made from" />
            </span>
            <span className="block">
              <AnimatedChars text="real ingredients" />
            </span>
          </motion.span>

          {/* Desktop heading with inline peach mascot */}
          <motion.span
            initial={play ? "hidden" : false}
            animate={state}
            variants={headingGroupVariants}
            className="hidden flex-col items-center lg:flex"
          >
            <span className="flex items-end justify-center gap-x-[0.08em] whitespace-nowrap">
              <AnimatedChars text="Sauce made" />
              <motion.span
                variants={mascotVariants}
                className="inline-flex items-center"
              >
                <span
                  className="shop-float inline-block h-[1.52em]"
                  style={floatStyle("0.045em", "4.2s")}
                >
                  <img
                    src="/images/shop/hero-peach-mascot.png"
                    alt=""
                    aria-hidden="true"
                    draggable={false}
                    className="h-full w-auto select-none object-contain"
                  />
                </span>
              </motion.span>
              <AnimatedChars text="from" />
            </span>
            <span className="block">
              <AnimatedChars text="real ingredients" />
            </span>
          </motion.span>
        </h1>

        <motion.p
          aria-label={DESCRIPTION}
          initial={play ? "hidden" : false}
          animate={state}
          variants={descriptionVariants}
          className="shop-body max-w-[250px] text-[20px] leading-[1.14] text-[#F5E4C7] sm:max-w-[420px] lg:max-w-[32.3vw] lg:text-[1.944vw] lg:leading-[1.14]"
        >
          {DESCRIPTION.split(" ").map((word, index, words) => (
            <Fragment key={`${word}-${index}`}>
              <motion.span
                variants={wordVariants}
                aria-hidden="true"
                className="inline-block will-change-transform"
              >
                {word}
              </motion.span>
              {index < words.length - 1 ? " " : null}
            </Fragment>
          ))}
        </motion.p>
      </div>
    </section>
  );
}
