"use client";


import { useRef } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import type { Variants } from "framer-motion";
import { useIntroReady } from "@/components/intro-ready";

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

type Token =
  | { kind: "word"; text: string }
  | { kind: "splash" }
  | { kind: "hat" };

/** The blurb, split into words so each one can fade in on its own. */
const TOKENS: Token[] = [
  { kind: "word", text: "Our" },
  { kind: "word", text: "BBQ" },
  { kind: "word", text: "sauces" },
  { kind: "word", text: "use" },
  { kind: "word", text: "real," },
  { kind: "word", text: "natural" },
  { kind: "word", text: "stuff" },
  { kind: "word", text: "like" },
  { kind: "word", text: "it’s" },
  { kind: "word", text: "the" },
  { kind: "word", text: "1800s." },
  { kind: "splash" },
  { kind: "word", text: "Slap" },
  { kind: "word", text: "it" },
  { kind: "word", text: "on" },
  { kind: "word", text: "anything" },
  { kind: "word", text: "you" },
  { kind: "word", text: "grill" },
  { kind: "word", text: "and" },
  { kind: "word", text: "act" },
  { kind: "word", text: "surprised" },
  { kind: "word", text: "when" },
  { kind: "word", text: "people" },
  { kind: "word", text: "think" },
  { kind: "word", text: "you" },
  { kind: "word", text: "can" },
  { kind: "hat" },
  { kind: "word", text: "cook." },
];

const lineVariants: Variants = {
  enter: { transition: { staggerChildren: 0.055, delayChildren: 0.1 } },
  center: { transition: { staggerChildren: 0.055 } },
};

const wordVariants: Variants = {
  enter: { opacity: 0, y: "0.35em" },
  center: {
    opacity: 1,
    y: "0em",
    transition: { duration: 0.5, ease: EASE_OUT },
  },
};

/**
 * Brand story blurb shown under the hero product slider.
 *
 * The wording, the splash / chef-hat artwork and the type treatment match the
 * live Bucks Sauce homepage: light condensed sans, cream on ember, with the
 * artwork sitting inline on the text baseline. Words fade in one by one.
 */
export function BrandStory() {
  const reduceMotion = useReducedMotion();
  const introReady = useIntroReady();
  const ref = useRef<HTMLParagraphElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.3 });

  const show = !reduceMotion && introReady && inView;

  return (
    <section
      aria-label="About our sauces"
      className="mx-auto w-full max-w-[1200px] px-5 pb-24 pt-10 sm:px-8 sm:pt-16 lg:px-12 lg:pt-24"
    >
      <motion.p
        ref={ref}
        variants={lineVariants}
        initial="enter"
        animate={show ? "center" : "enter"}
        className="text-center text-[clamp(1.35rem,4.2vw,3.75rem)] font-[var(--font-inter-tight)] font-normal leading-[1.06] tracking-[-0.02em] text-[#F5E4C7]"
      >
        {TOKENS.map((token, index) => {
          const isLast = index === TOKENS.length - 1;

          if (token.kind === "splash") {
            return (
              <span key={index}>
                <motion.span variants={wordVariants} className="inline-block">
                  <img
                    src="/images/brand/splash.svg"
                    alt=""
                    aria-hidden="true"
                    width={43}
                    height={41}
                    className="inline-block h-[0.9em] w-auto align-baseline"
                  />
                </motion.span>
                {isLast ? null : " "}
              </span>
            );
          }

          if (token.kind === "hat") {
            return (
              <span key={index}>
                <motion.span variants={wordVariants} className="inline-block">
                  <img
                    src="/images/brand/chef-hat.svg"
                    alt=""
                    aria-hidden="true"
                    width={72}
                    height={61}
                    className="inline-block h-[1em] w-auto align-baseline"
                  />
                </motion.span>
                {isLast ? null : " "}
              </span>
            );
          }

          return (
            <span key={index}>
              <motion.span variants={wordVariants} className="inline-block">
                {token.text}
              </motion.span>
              {isLast ? null : " "}
            </span>
          );
        })}
      </motion.p>
    </section>
  );
}
