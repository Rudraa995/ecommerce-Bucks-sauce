"use client";



import { Fragment, useEffect, useRef, useState } from "react";
import {
  motion,
  useScroll,
  useTransform,
  type Variants,
} from "framer-motion";
import { useIntroReady } from "@/components/intro-ready";
import { useMotionPlay } from "@/lib/use-motion-play";

const DISPLAY_FONT =
  '"Peperoncino Sans Custom", var(--font-anton), "Anton", sans-serif';

const EASE_BACK_OUT: [number, number, number, number] = [0.34, 1.56, 0.64, 1];
const EASE_SOFT_BACK: [number, number, number, number] = [0.34, 1.4, 0.64, 1];

const TITLE = "GOT SHELVES? WE SHOULD PROBABLY TALK";

const COPY =
  "Bucks Sauce isn't another bottle of brown ketchup. Chef-crafted flavors, real ingredients, and a product people come back for. Made for shelves, wings, burgers, pizza—and whatever else you've got cooking.";

type HeroImage = {
  src: string;
  alt: string;
  /** Placement + stacking, mirrors the live Tailwind classes. */
  className: string;
};

const HERO_IMAGES: HeroImage[] = [
  {
    src: "/images/wholesale/hero-shelf.webp",
    alt: "Bucks Sauce bottles lined up on a wooden shelf beside a handwritten price sign",
    className: "relative z-[1] hidden lg:block",
  },
  {
    src: "/images/wholesale/hero-award.webp",
    alt: "Two Bucks Sauce bottles with a Philadelphia Fire Award medal",
    className: "relative z-[2]",
  },
  {
    src: "/images/wholesale/hero-bottles.webp",
    alt: "Three bottles of Bucks Sauce on a wooden table with fresh peppers",
    className: "relative z-[3] hidden lg:block",
  },
];

/* -------------------------------------------------------------------------- */
/*  Motion variants                                                           */
/* -------------------------------------------------------------------------- */

// Live title: each char rises 60px and un-squashes with back.out(1.7).
const titleGroupVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.028 } },
};

const titleCharVariants: Variants = {
  hidden: { opacity: 0, y: 60, scaleX: 0.8, scaleY: 0.5 },
  show: {
    opacity: 1,
    y: 0,
    scaleX: 1,
    scaleY: 1,
    transition: { duration: 0.48, ease: EASE_BACK_OUT },
  },
};

// Live slideIn for the disc + burst: rise 64px and pop in.
const revealVariants: Variants = {
  hidden: { opacity: 0, y: 64 },
  show: (delay: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: EASE_SOFT_BACK, delay },
  }),
};

// Live hero images: fade + rise 48px, 150ms apart.
const imageVariants: Variants = {
  hidden: { opacity: 0, y: 48 },
  show: (delay: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: EASE_SOFT_BACK, delay },
  }),
};

// Live "bigCopy" (GSAP CustomEase): each word springs up from below while
// un-squashing and untwisting into place.
type Point = readonly [number, number];

const BIG_COPY_CURVE: ReadonlyArray<readonly [Point, Point, Point, Point]> = [
  [
    [0, 0],
    [0.084, 0.61],
    [0.1, 1.09],
    [0.2, 1.1],
  ],
  [
    [0.2, 1.1],
    [0.306, 1.11],
    [0.295, 0.978],
    [0.386, 0.978],
  ],
  [
    [0.386, 0.978],
    [0.444, 0.978],
    [0.477, 1],
    [0.519, 1],
  ],
  [
    [0.519, 1],
    [0.619, 1],
    [0.888, 1],
    [1, 1],
  ],
];

function cubicAxis(p0: number, p1: number, p2: number, p3: number, t: number) {
  const inv = 1 - t;
  return (
    inv * inv * inv * p0 +
    3 * inv * inv * t * p1 +
    3 * inv * t * t * p2 +
    t * t * t * p3
  );
}

/** Samples the GSAP CustomEase proxy curve into an x → y lookup table. */
function buildBigCopyEase() {
  const samples = 256;
  const table = new Float32Array(samples + 1);

  for (let i = 0; i <= samples; i++) {
    const x = i / samples;
    let segment = BIG_COPY_CURVE[BIG_COPY_CURVE.length - 1];
    for (const candidate of BIG_COPY_CURVE) {
      if (x <= candidate[3][0]) {
        segment = candidate;
        break;
      }
    }

    const [p0, p1, p2, p3] = segment;
    let low = 0;
    let high = 1;
    for (let step = 0; step < 18; step++) {
      const mid = (low + high) / 2;
      if (cubicAxis(p0[0], p1[0], p2[0], p3[0], mid) < x) low = mid;
      else high = mid;
    }

    const u = (low + high) / 2;
    table[i] = cubicAxis(p0[1], p1[1], p2[1], p3[1], u);
  }

  table[0] = 0;
  table[samples] = 1;
  return table;
}

const BIG_COPY_EASE_TABLE = buildBigCopyEase();

function bigCopyEase(progress: number) {
  const clamped = Math.min(1, Math.max(0, progress));
  const position = clamped * (BIG_COPY_EASE_TABLE.length - 1);
  const index = Math.floor(position);
  const next = Math.min(BIG_COPY_EASE_TABLE.length - 1, index + 1);
  const mix = position - index;
  return (
    BIG_COPY_EASE_TABLE[index] * (1 - mix) + BIG_COPY_EASE_TABLE[next] * mix
  );
}

function copyWordRotation(index: number) {
  // Stable pseudo-random -30°..30° per word (live uses GSAP random(-30, 30)).
  return ((index * 37 + 17) % 61) - 30;
}

const copyGroupVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.035, delayChildren: 0.1 } },
};

const copyWordVariants: Variants = {
  hidden: (index: number) => ({
    opacity: 0,
    y: 100,
    scaleX: 0.5,
    scaleY: 1.5,
    rotate: copyWordRotation(index),
  }),
  show: {
    opacity: 1,
    y: 0,
    scaleX: 1,
    scaleY: 1,
    rotate: 0,
    transition: { duration: 1.25, ease: bigCopyEase },
  },
};

/* -------------------------------------------------------------------------- */
/*  Helpers                                                                   */
/* -------------------------------------------------------------------------- */

function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(min-width: 1024px)");
    const update = () => setIsDesktop(query.matches);

    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  return isDesktop;
}

/** Typewriter effect: characters appear one by one, with a blinking cursor. */
function AnimatedTitleChars() {
  const chars = Array.from(TITLE);

  return (
    <>
      {chars.map((char, index) => {
        if (char === " ") {
          // Preserve word spacing; break after "WE".
          const prev = chars.slice(0, index).join("");
          if (prev.endsWith("WE")) {
            return <br key={index} />;
          }
          return <span key={index}>{" "}</span>;
        }
        return (
          <motion.span
            key={index}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.05, delay: index * 0.06, ease: "linear" }}
            className="inline-block will-change-transform"
          >
            {char}
          </motion.span>
        );
      })}
      <motion.span
        aria-hidden="true"
        className="inline-block w-[0.08em] align-baseline"
        animate={{ opacity: [1, 0, 1] }}
        transition={{ duration: 0.9, repeat: Infinity, ease: "linear" }}
      >
        |
      </motion.span>
    </>
  );
}

/* -------------------------------------------------------------------------- */
/*  Wholesale hero                                                            */
/* -------------------------------------------------------------------------- */

export function WholesaleHero() {
  const play = useMotionPlay();
  const introReady = useIntroReady();
  const isDesktop = useIsDesktop();
  const containerRef = useRef<HTMLDivElement>(null);

  const state = play && !introReady ? "hidden" : "show";
  const scrollActive = play && isDesktop;

  // Live ScrollTrigger: trigger [data-container], start "top bottom",
  // end "center center", scrub true. Cards scatter until the container centers.
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "center center"],
  });

  const leftRotate = useTransform(scrollYProgress, [0, 1], [-6, 0]);
  const leftY = useTransform(scrollYProgress, [0, 1], ["-35%", "0%"]);
  const leftX = useTransform(scrollYProgress, [0, 1], ["25%", "0%"]);
  const centerRotate = useTransform(scrollYProgress, [0, 1], [4, 0]);
  const rightRotate = useTransform(scrollYProgress, [0, 1], [-6, 0]);
  const rightY = useTransform(scrollYProgress, [0, 1], ["75%", "0%"]);
  const rightX = useTransform(scrollYProgress, [0, 1], ["-25%", "0%"]);
  const backdropScale = useTransform(scrollYProgress, [0, 1], [0.95, 1.05]);

  const cardStyles = [
    scrollActive
      ? { rotate: leftRotate, x: leftX, y: leftY }
      : undefined,
    scrollActive ? { rotate: centerRotate } : undefined,
    scrollActive
      ? { rotate: rightRotate, x: rightX, y: rightY }
      : undefined,
  ];

  return (
    <section
      aria-labelledby="wholesale-heading"
      className="relative flex w-full flex-col items-center overflow-x-clip px-[5px] pt-4 text-[#F5E4C7] lg:px-2.5 lg:pt-5"
    >
      <h1
        id="wholesale-heading"
        aria-label={TITLE}
        className="wholesale-hero-title wholesale-col-8 text-center uppercase text-[#F5E4C7]"
        style={{ fontFamily: DISPLAY_FONT }}
      >
        <motion.span
          aria-hidden="true"
          initial={play ? "hidden" : false}
          animate={state}
          variants={titleGroupVariants}
          className="block"
        >
          <AnimatedTitleChars />
        </motion.span>
      </h1>

      <div
        ref={containerRef}
        className="relative mt-10 flex h-auto w-full flex-col items-center justify-center lg:mt-0 lg:h-screen xl:mt-10"
      >
        {/* Three square photos: centre only below lg, scattered 3-up on desktop */}
        <div className="relative z-10 grid w-full grid-cols-1 gap-2.5 lg:grid-cols-3">
          {HERO_IMAGES.map((image, index) => (
            <motion.div
              key={image.src}
              style={cardStyles[index]}
              className={`origin-center will-change-transform ${image.className}`}
            >
              <motion.div
                initial={play ? "hidden" : false}
                animate={state}
                variants={imageVariants}
                custom={0.24 + index * 0.15}
                className="h-full w-full"
              >
                <img
                  src={image.src}
                  alt={image.alt}
                  width={1200}
                  height={1200}
                  draggable={false}
                  loading={index === 1 ? "eager" : "lazy"}
                  fetchPriority={index === 1 ? "high" : "auto"}
                  decoding="async"
                  className="block aspect-square h-auto w-full select-none rounded-[10px] object-cover"
                />
              </motion.div>
            </motion.div>
          ))}
        </div>

        {/* Red textured disc + rotating radial burst behind the photos (desktop only) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 hidden items-center justify-center lg:flex"
        >
          <div className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center">
            <motion.div
              style={scrollActive ? { scale: backdropScale } : undefined}
              className="origin-center will-change-transform"
            >
              <motion.div
                initial={play ? "hidden" : false}
                animate={state}
                variants={revealVariants}
                custom={0.1}
              >
                <img
                  src="/images/wholesale/red-circle.webp"
                  alt=""
                  width={1024}
                  height={1024}
                  draggable={false}
                  loading="lazy"
                  decoding="async"
                  className="wholesale-circle-size block h-auto max-w-none select-none"
                />
              </motion.div>
            </motion.div>
          </div>

          <div className="absolute left-1/2 top-1/2 aspect-square w-[65%] -translate-x-1/2 -translate-y-1/2">
            <motion.div
              style={scrollActive ? { scale: backdropScale } : undefined}
              className="h-full w-full origin-center will-change-transform"
            >
              <motion.div
                initial={play ? "hidden" : false}
                animate={state}
                variants={revealVariants}
                custom={0.15}
                className="h-full w-full"
              >
                <div className="wholesale-burst-spin h-full w-full">
                  <img
                    src="/images/wholesale/burst.svg"
                    alt=""
                    width={506}
                    height={506}
                    draggable={false}
                    loading="lazy"
                    decoding="async"
                    className="block h-full w-full select-none"
                  />
                </div>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*  Wholesale copy                                                            */
/* -------------------------------------------------------------------------- */

export function WholesaleCopy() {
  const play = useMotionPlay();
  const words = COPY.split(" ");

  return (
    <section
      aria-label="Why stock Bucks Sauce"
      className="mt-20 w-full px-[5px] pb-24 text-[#F5E4C7] lg:px-2.5 lg:pb-36 xl:mt-[120px]"
    >
      <motion.p
        key={play ? "wholesale-copy-motion" : "wholesale-copy-static"}
        role="img"
        aria-label={COPY}
        {...(play
          ? {
              variants: copyGroupVariants,
              initial: "hidden" as const,
              whileInView: "show" as const,
              viewport: { once: true, amount: 0.25 },
            }
          : {})}
        className="wholesale-col-8 wholesale-copy-text shop-body mx-auto text-center text-[#F5E4C7]"
      >
        {words.map((word, index) => (
          <Fragment key={`${word}-${index}`}>
            <motion.span
              custom={play ? index : undefined}
              variants={play ? copyWordVariants : undefined}
              aria-hidden="true"
              className="inline-block origin-center will-change-transform"
            >
              {word}
            </motion.span>
            {index < words.length - 1 ? " " : null}
          </Fragment>
        ))}
      </motion.p>
    </section>
  );
}
