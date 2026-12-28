"use client";

import { Fragment } from "react";
import Link from "next/link";
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  type MotionValue,
  type Variants,
} from "framer-motion";
import { useMotionPlay } from "@/lib/use-motion-play";

const DISPLAY_FONT =
  '"Peperoncino Sans Custom", var(--font-anton), "Anton", sans-serif';

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

const HEADING_LINES = ["TRACK DOWN", "SOME BUCKS"] as const;

type StoreCard = {
  src: string;
  /** Absolute card placement, matched to the live shop page breakpoints. */
  position: string;
  /** Relative mouse-parallax strength (live data-parallax-mouse-force). */
  force: number;
};

const STORE_CARDS: StoreCard[] = [
  {
    src: "/images/shop/store-bottles-awards.webp",
    position:
      "absolute aspect-square -left-3 top-2 w-20 md:w-28 lg:left-[8.65%] lg:top-[6.8%] lg:w-[228px]",
    force: 0.3,
  },
  {
    src: "/images/shop/store-bottles-crate.webp",
    position:
      "absolute aspect-square -right-3 bottom-2 w-20 md:w-28 lg:bottom-auto lg:left-[67.29%] lg:right-auto lg:top-[58.98%] lg:w-[228px]",
    force: 0.3,
  },
  {
    src: "/images/shop/store-red-barn.webp",
    position:
      "absolute hidden aspect-square md:right-6 md:top-28 md:block md:w-[72px] lg:left-[62.41%] lg:right-auto lg:top-[17.8%] lg:w-36",
    force: 0.45,
  },
  {
    src: "/images/shop/store-country-store.webp",
    position:
      "absolute aspect-square -left-2 bottom-24 w-14 md:w-[72px] lg:bottom-auto lg:left-0 lg:top-[61.69%] lg:w-36",
    force: 0.45,
  },
  {
    src: "/images/shop/store-suzies-hot-shoppe.webp",
    position:
      "absolute hidden aspect-square md:bottom-6 md:left-8 md:block md:w-36 lg:bottom-auto lg:left-[17.61%] lg:top-[47.66%] lg:w-[348px]",
    force: 0.14,
  },
  {
    src: "/images/shop/store-newtown-hardware.webp",
    position:
      "absolute aspect-square -right-4 top-4 w-24 md:w-32 lg:left-[82.02%] lg:right-auto lg:top-[4.37%] lg:w-72",
    force: 0.2,
  },
];

const cardsGroupVariants: Variants = {
  hidden: {},
  show: {},
};

// Matches the live scale-pop: springs past 1 by ~5% and settles.
const cardVariants: Variants = {
  hidden: { opacity: 0, scale: 0 },
  show: {
    opacity: 1,
    scale: 1,
    transition: { type: "spring", stiffness: 300, damping: 20, mass: 0.7 },
  },
};

const contentGroupVariants: Variants = {
  hidden: {},
  show: {},
};

const headingVariants: Variants = {
  hidden: {},
  show: {},
};

// Live SplitText-style entrance: each character rises, fades in and stretches
// back out from a squashed state.
const charVariants: Variants = {
  hidden: { opacity: 0, y: "0.45em", scaleX: 0.8, scaleY: 0.5 },
  show: (index: number) => ({
    opacity: 1,
    y: "0em",
    scaleX: 1,
    scaleY: 1,
    transition: {
      duration: 0.55,
      ease: EASE_OUT,
      delay: 0.06 + index * 0.025,
    },
  }),
};

const ctaVariants: Variants = {
  hidden: { opacity: 0, y: 28 },
  show: {
    opacity: 1,
    y: 0,
    transition: {
      type: "spring",
      stiffness: 240,
      damping: 19,
      mass: 0.8,
      delay: 0.22,
    },
  },
};

function TrackCard({
  card,
  play,
  pointerX,
  pointerY,
}: {
  card: StoreCard;
  play: boolean;
  pointerX: MotionValue<number>;
  pointerY: MotionValue<number>;
}) {
  const x = useTransform(pointerX, (value) => value * card.force * 18);
  const y = useTransform(pointerY, (value) => value * card.force * 18);

  return (
    <div className={card.position}>
      <motion.div
        style={play ? { x, y } : undefined}
        className="h-full w-full"
      >
        <motion.div
          variants={play ? cardVariants : undefined}
          className="h-full w-full origin-center will-change-transform"
        >
          <img
            src={card.src}
            alt=""
            width={1200}
            height={675}
            loading="lazy"
            decoding="async"
            draggable={false}
            className="block h-full w-full select-none rounded-[10px] object-cover"
          />
        </motion.div>
      </motion.div>
    </div>
  );
}

export function ShopTrackBucks() {
  const play = useMotionPlay();
  const rawPointerX = useMotionValue(0);
  const rawPointerY = useMotionValue(0);
  const pointerX = useSpring(rawPointerX, {
    stiffness: 120,
    damping: 20,
    mass: 0.6,
  });
  const pointerY = useSpring(rawPointerY, {
    stiffness: 120,
    damping: 20,
    mass: 0.6,
  });

  const handlePointerMove = (event: React.PointerEvent<HTMLElement>) => {
    if (!play || event.pointerType === "touch") return;

    const rect = event.currentTarget.getBoundingClientRect();
    rawPointerX.set(((event.clientX - rect.left) / rect.width) * 2 - 1);
    rawPointerY.set(((event.clientY - rect.top) / rect.height) * 2 - 1);
  };

  let charIndex = 0;

  return (
    <section
      aria-labelledby="track-bucks-heading"
      onPointerMove={handlePointerMove}
      className="relative my-28 flex flex-col items-center justify-center overflow-x-clip py-24 text-[#F5E4C7] lg:my-[200px] lg:py-[184px]"
    >
      {/* Large antler-pattern circle behind the heading */}
      <div
        aria-hidden="true"
        className="shop-track-type pointer-events-none absolute left-1/2 top-1/2 z-0 w-[6.34em] max-w-[92vw] -translate-x-1/2 -translate-y-1/2"
      >
        <img
          src="/images/shop/antler-pattern-circle.svg"
          alt=""
          width={634}
          height={634}
          loading="lazy"
          decoding="async"
          draggable={false}
          className="block h-auto w-full select-none"
        />
      </div>

      {/* Scattered store + bottle photos around the heading */}
      <motion.div
        key={play ? "track-cards-motion" : "track-cards-static"}
        aria-hidden="true"
        {...(play
          ? {
              variants: cardsGroupVariants,
              initial: "hidden" as const,
              whileInView: "show" as const,
              viewport: { once: true, amount: 0.2 },
            }
          : {})}
        className="pointer-events-none absolute inset-0 z-10"
      >
        {STORE_CARDS.map((card) => (
          <TrackCard
            key={card.src}
            card={card}
            play={play}
            pointerX={pointerX}
            pointerY={pointerY}
          />
        ))}
      </motion.div>

      {/* Heading + find-a-store button */}
      <motion.div
        key={play ? "track-content-motion" : "track-content-static"}
        {...(play
          ? {
              variants: contentGroupVariants,
              initial: "hidden" as const,
              whileInView: "show" as const,
              viewport: { once: true, amount: 0.3 },
            }
          : {})}
        className="relative z-20 flex flex-col items-center text-center"
      >
        <motion.h2
          id="track-bucks-heading"
          aria-label="TRACK DOWN SOME BUCKS"
          variants={play ? headingVariants : undefined}
          className="shop-track-type max-w-[5em] uppercase leading-[0.88] tracking-[-0.02em] text-[#F5E4C7]"
          style={{ fontFamily: DISPLAY_FONT, fontWeight: 400 }}
        >
          {HEADING_LINES.map((line) => (
            <span
              key={line}
              aria-hidden="true"
              className="block whitespace-nowrap"
            >
              {line.split(" ").map((word, wordIndex, words) => {
                const startIndex = charIndex;
                charIndex += word.length;

                return (
                  <Fragment key={`${word}-${wordIndex}`}>
                    <span className="inline-block whitespace-nowrap">
                      {Array.from(word).map((char, index) => (
                        <motion.span
                          key={index}
                          custom={play ? startIndex + index : undefined}
                          variants={play ? charVariants : undefined}
                          className="inline-block origin-center will-change-transform"
                        >
                          {char}
                        </motion.span>
                      ))}
                    </span>
                    {wordIndex < words.length - 1 ? " " : null}
                  </Fragment>
                );
              })}
            </span>
          ))}
        </motion.h2>

        <motion.div
          variants={play ? ctaVariants : undefined}
          className="mt-8 lg:mt-10"
        >
          <Link
            href="/find-us"
            className="group relative inline-flex w-fit min-w-[260px] cursor-pointer items-center justify-center rounded-[10px] bg-[#100B06] px-8 py-4 text-[18px] uppercase leading-[27px] text-[#F5E4C7] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F5E4C7] lg:min-h-20 lg:min-w-[322px] lg:px-5 lg:py-3 lg:text-[30px] lg:leading-[45px]"
            style={{ fontFamily: DISPLAY_FONT }}
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-[10px] border-2 border-[#F5E4C7]"
            />
            <span className="relative block">
              <span className="relative inline-flex items-center justify-center transition-all duration-300 ease-out group-hover:-translate-y-4 group-hover:opacity-0 group-focus-visible:-translate-y-4 group-focus-visible:opacity-0 motion-reduce:transition-none">
                FIND A STORE
              </span>
              <span
                aria-hidden="true"
                className="absolute inset-0 inline-flex translate-y-4 items-center justify-center opacity-0 transition-all duration-300 ease-out group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100 motion-reduce:transition-none"
              >
                FIND A STORE
              </span>
            </span>
          </Link>
        </motion.div>
      </motion.div>
    </section>
  );
}
