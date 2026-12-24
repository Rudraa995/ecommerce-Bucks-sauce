"use client";

import { useRef } from "react";
import Image from "next/image";
import { motion, useScroll, useTransform } from "framer-motion";
import type { MotionValue } from "framer-motion";

type Card = {
  title: string;
  body: string;
  icon: string;
  image: string;
};

const CARDS: Card[] = [
  {
    title: "No Corn Syrup",
    body: "Sweet is fine. Sugar-lab sweet is not. So we left the high fructose corn syrup on the bottom shelf where it belongs.",
    icon: "corn",
    image: "/images/processed/grid3%20(1).png",
  },
  {
    title: "No Seed Oils",
    body: "We skip the ultra-processed seed oils and use ingredients that actually belong in food. If it reads like a chemistry project, it’s not in this bottle.",
    icon: "droplet",
    image: "/images/processed/grid3%20(2).png",
  },
  {
    title: "No Additives",
    body: "No preservatives. No artificial nonsense. No “what is that?” ingredients hiding behind words you can’t pronounce.",
    icon: "hourglass",
    image: "/images/processed/grid3%20(3).png",
  },
  {
    title: "Gluten Free",
    body: "No gluten. No thickening tricks. No drama. Just sauce that plays nice with your diet and acts up on the grill.",
    icon: "wheat",
    image: "/images/processed/grid3%20(4).png",
  },
];

/**
 * Scroll window (as a share of the section progress) in which each card slides
 * up. The first card is already on screen when the section arrives, so it has
 * no window.
 */
const ENTER_WINDOWS: Array<[number, number] | null> = [
  null,
  [0.08, 0.24],
  [0.3, 0.46],
  [0.52, 0.68],
];

/** Gap between two stacked headers once a card has been covered. */
const HEADER_GAP = 64;

const CREAM = "#FFF1D6";
const MUTED_CREAM = "#8A7458";

function clamp01(value: number) {
  return Math.min(1, Math.max(0, value));
}

/** How many cards have already slid over the card at `index`. */
function coveredCount(index: number, progress: number) {
  let covered = 0;
  for (let next = index + 1; next < CARDS.length; next += 1) {
    const window = ENTER_WINDOWS[next];
    if (!window) continue;
    covered += clamp01((progress - window[0]) / (window[1] - window[0]));
  }
  return covered;
}

function mixHex(from: string, to: string, amount: number) {
  const parse = (hex: string) => [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ];
  const [r1, g1, b1] = parse(from);
  const [r2, g2, b2] = parse(to);
  const mix = (a: number, b: number) => Math.round(a + (b - a) * amount);
  return `rgb(${mix(r1, r2)}, ${mix(g1, g2)}, ${mix(b1, b2)})`;
}

/** Decorative fruit scattered around the cards, like the reference page. */
const DECOR = [
  { src: "/images/processed/cherry-cutout.png", className: "left-[2%] top-[8%] w-[15%] max-w-[200px] rotate-6", opacity: 90 },
  { src: "/images/processed/bell-pepper-cutout.png", className: "right-[4%] top-[4%] w-[17%] max-w-[230px] -rotate-6", opacity: 95 },
  { src: "/images/processed/peach-cutout.png", className: "right-[6%] bottom-[8%] w-[18%] max-w-[240px]", opacity: 95 },
  { src: "/images/processed/cherry-pepper-cutout.png", className: "left-[6%] bottom-[12%] w-[8%] max-w-[110px] -rotate-12", opacity: 90 },
  { src: "/images/processed/pineapple-cutout.png", className: "left-[24%] top-[2%] w-[9%] max-w-[120px]", opacity: 55 },
];

function IngredientCard({
  card,
  index,
  progress,
}: {
  card: Card;
  index: number;
  progress: MotionValue<number>;
}) {
  const enter = ENTER_WINDOWS[index];
  // Cards after the first slide in from the left, then the right, then left.
  const fromLeft = index % 2 === 1;

  const y = useTransform(
    progress,
    enter ?? [0, 1],
    enter ? ["100vh", "0vh"] : ["0vh", "0vh"],
  );
  const x = useTransform(
    progress,
    enter ?? [0, 1],
    enter ? [fromLeft ? "-14%" : "14%", "0%"] : ["0%", "0%"],
  );
  const rotate = useTransform(
    progress,
    enter ?? [0, 1],
    enter ? [fromLeft ? -5 : 5, 0] : [0, 0],
  );
  const scale = useTransform(
    progress,
    enter ?? [0, 1],
    enter ? [0.94, 1] : [1, 1],
  );

  // A covered card lifts its header up so the headers pile up like a stack,
  // while its body stays behind the card in front.
  const headerLift = useTransform(progress, (p) => -HEADER_GAP * coveredCount(index, p));
  // ... and the header fades from cream to a muted tan the deeper it is buried.
  const headerBackground = useTransform(progress, (p) =>
    mixHex(CREAM, MUTED_CREAM, Math.min(1, coveredCount(index, p) * 0.3)),
  );

  return (
    <motion.div
      style={{ y, x, rotate, scale, zIndex: index }}
      className="absolute inset-0 flex items-center justify-center px-4"
    >
      <div className="relative w-[82vw] max-w-[430px]">
        {/* Header bar with the two rivets */}
        <motion.div
          style={{ y: headerLift, backgroundColor: headerBackground }}
          className="relative z-10 flex h-[64px] items-center justify-center rounded-2xl px-8 shadow-[0_14px_34px_rgba(0,0,0,0.5)]"
        >
          <span className="absolute left-5 h-2 w-2 rounded-full bg-ember" aria-hidden="true" />
          <h3 className="text-center font-display text-[clamp(1.2rem,2.2vw,1.9rem)] font-bold uppercase leading-none tracking-[0.14em] text-ember">
            {card.title}
          </h3>
          <span className="absolute right-5 h-2 w-2 rounded-full bg-ember" aria-hidden="true" />
        </motion.div>

        {/* Body card */}
        <div className="-mt-8 flex h-[340px] flex-col items-center justify-center gap-5 rounded-3xl border border-cream/70 bg-ember px-7 pb-8 pt-8 sm:h-[370px] sm:px-9">
          <Image
            src={card.image}
            alt=""
            aria-hidden="true"
            width={400}
            height={400}
            className="h-24 w-auto object-contain sm:h-28"
          />

          <p className="text-center font-body text-[clamp(0.9rem,1.15vw,1.05rem)] leading-relaxed text-cream/90">
            {card.body}
          </p>
        </div>
      </div>
    </motion.div>
  );
}

export function IngredientCards() {
  const sectionRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end end"],
  });

  return (
    <section
      ref={sectionRef}
      aria-label="What we leave out"
      className="relative h-[420vh]"
    >
      <div className="sticky top-0 h-screen overflow-hidden">
        {DECOR.map((item) => (
          <Image
            key={item.src}
            src={item.src}
            alt=""
            aria-hidden="true"
            width={400}
            height={400}
            className={`pointer-events-none absolute select-none ${item.className}`}
            style={{ opacity: item.opacity / 100 }}
          />
        ))}

        {CARDS.map((card, index) => (
          <IngredientCard key={card.title} card={card} index={index} progress={scrollYProgress} />
        ))}
      </div>
    </section>
  );
}
