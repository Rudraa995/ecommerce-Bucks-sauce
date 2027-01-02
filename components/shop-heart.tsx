"use client";


import Link from "next/link";
import { motion, type Variants } from "framer-motion";
import { useMotionPlay } from "@/lib/use-motion-play";

const DISPLAY_FONT =
  '"Peperoncino Sans Custom", var(--font-anton), "Anton", sans-serif';

const COPY =
  "Every bottle of Bucks Sauce is made with real ingredients, big attitude, and zero patience for bland food.";

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

const groupVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.12 } },
};

const ringVariants: Variants = {
  hidden: { opacity: 0, scale: 0.4 },
  show: {
    opacity: 1,
    scale: 1,
    transition: { duration: 0.65, ease: EASE_OUT },
  },
};

const copyVariants: Variants = {
  hidden: { opacity: 0, y: 28 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.7, ease: EASE_OUT },
  },
};

const ctaVariants: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: EASE_OUT },
  },
};

export function ShopHeart() {
  const play = useMotionPlay();

  return (
    <section
      aria-label="Bucks Sauce story"
      className="w-full px-[5px] pb-20 pt-[140px] text-[#F5E4C7] lg:px-2.5 lg:pb-28"
    >
      <motion.div
        key={play ? "heart-motion" : "heart-static"}
        {...(play
          ? {
              variants: groupVariants,
              initial: "hidden" as const,
              whileInView: "show" as const,
              viewport: { once: true, amount: 0.25 },
            }
          : {})}
        className="mx-auto flex w-full flex-col items-center justify-center gap-[60px] lg:w-[66.3%]"
      >
        {/* Heart inside the continuously rotating text ring */}
        <motion.div
          variants={play ? ringVariants : undefined}
          className="relative flex h-32 w-32 shrink-0 items-center justify-center"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
          >
            <img
              src="/images/shop/heart-ring.svg"
              alt=""
              draggable={false}
              className="heart-ring-spin block h-full w-full max-w-none select-none"
            />
          </div>
          <img
            src="/images/processed/heart.webp"
            alt=""
            aria-hidden="true"
            width={500}
            height={281}
            draggable={false}
            className="relative z-[1] h-auto w-[108px] max-w-none select-none object-contain"
          />
        </motion.div>

        <motion.p
          variants={play ? copyVariants : undefined}
          className="shop-body w-full text-center text-[#F5E4C7]"
          style={{
            fontSize: "clamp(32px, 4.1667vw, 80px)",
            lineHeight: 1,
            letterSpacing: "-0.02em",
          }}
        >
          {COPY}
        </motion.p>

        <motion.div variants={play ? ctaVariants : undefined}>
          <Link
            href="/about"
            className="group relative inline-flex w-fit cursor-pointer items-center justify-center rounded-[10px] px-10 py-4 uppercase text-[#100B06] transition-colors duration-300 hover:text-[#F5E4C7] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F5E4C7] lg:min-h-[72px] lg:min-w-[192px] lg:px-5 lg:py-3"
            style={{
              fontFamily: DISPLAY_FONT,
              fontSize: "clamp(20px, 1.8056vw, 34.667px)",
              lineHeight: 1.5,
            }}
          >
            <span
              aria-hidden="true"
              className="absolute inset-0 overflow-hidden rounded-[10px] border-2 border-[#F5E4C7] bg-[#F5E4C7] transition-colors duration-300 group-hover:bg-[#100B06] motion-reduce:transition-none"
            />
            <span className="relative block overflow-hidden">
              <span className="block transition-transform duration-300 ease-out group-hover:-translate-y-full motion-reduce:transition-none">
                How it started
              </span>
              <span
                aria-hidden="true"
                className="absolute inset-0 block translate-y-full transition-transform duration-300 ease-out group-hover:translate-y-0 motion-reduce:transition-none"
              >
                How it started
              </span>
            </span>
          </Link>
        </motion.div>
      </motion.div>
    </section>
  );
}
