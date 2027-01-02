"use client";


import { motion, useReducedMotion } from "framer-motion";
import type { Variants } from "framer-motion";
import { useIntroReady } from "@/components/intro-ready";

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

type Word = { text: string; outline?: boolean };

/** Hero lines, split word by word so each one can animate in on its own. */
const LINES: Word[][] = [
  [
    { text: "The", outline: true },
    { text: "BBQ", outline: true },
    { text: "sauce", outline: true },
    { text: "that" },
  ],
  [{ text: "makes" }, { text: "other" }, { text: "sauces" }],
  [{ text: "insecure" }],
];

const wordVariants: Variants = {
  enter: { opacity: 0, y: "0.55em", rotate: -3 },
  center: {
    opacity: 1,
    y: "0em",
    rotate: 0,
    transition: { duration: 0.75, ease: EASE_OUT },
  },
};

export function HeroHeading() {
  const reduceMotion = useReducedMotion();
  // Wait for the intro overlay to clear, otherwise the words animate unseen.
  const introReady = useIntroReady();

  if (reduceMotion) {
    return (
      <h1 className="mx-auto w-fit max-w-full origin-top text-center font-display text-[clamp(2.5rem,7vw,8.3rem)] uppercase leading-[0.86] tracking-[0.01em] text-cream [transform:scaleX(1.1)_scaleY(0.94)]">
        {LINES.map((line, lineIndex) => (
          <span key={lineIndex} className="block">
            {line.map((word, wordIndex) => (
              <span key={wordIndex} className={word.outline ? "hero-outline" : undefined}>
                {word.text}
                {wordIndex < line.length - 1 ? " " : ""}
              </span>
            ))}
          </span>
        ))}
      </h1>
    );
  }

  return (
    <motion.h1
      initial="enter"
      animate={introReady ? "center" : "enter"}
      variants={{
        enter: { transition: { staggerChildren: 0.09, delayChildren: 0.15 } },
        center: { transition: { staggerChildren: 0.09 } },
      }}
      className="mx-auto w-fit max-w-full origin-top text-center font-display text-[clamp(2.5rem,7vw,8.3rem)] uppercase leading-[0.86] tracking-[0.01em] text-cream [transform:scaleX(1.1)_scaleY(0.94)]"
    >
      {LINES.map((line, lineIndex) => (
        <span key={lineIndex} className="block">
          {line.map((word, wordIndex) => (
            <motion.span
              key={wordIndex}
              variants={wordVariants}
              className={`inline-block ${word.outline ? "hero-outline" : ""}`}
            >
              {word.text}
              {wordIndex < line.length - 1 ? " " : ""}
            </motion.span>
          ))}
        </span>
      ))}
    </motion.h1>
  );
}
