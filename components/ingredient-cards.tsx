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
type DecorItem = {
  src: string;
  left: string;
  top: string;
  width: string;
  opacity: number;
  blur?: boolean;
  /** Apply mix-blend-mode: lighten (for images without transparent bg, e.g. peach1). */
  blend?: boolean;
  z?: number;
  amp?: number;
  duration?: number;
  delay?: number;
};

const DECOR: DecorItem[] = [
  // LEFT SIDE
  // 1. Cherry: upar, card thi thodi dur
  { src: "/images/processed/cherry.png", left: "19%", top: "max(9vw, 12%)", width: "15vw", opacity: 90, z: 20, amp: -16, duration: 3.5, delay: 0.4 },
  // 2. Tomato (santara): vachche thi thodu niche, card ni left edge ne adi ne; jamni baju card ni pachhal chhupay
  { src: "/images/processed/santara.png", left: "29%", top: "57%", width: "25vw", opacity: 80, z: 0, amp: -18, duration: 4.0, delay: 0.2 },
  // 3. Blurred peach1: niche left kinare; thodo bhag screen ni bahar
  { src: "/images/processed/full%20peach.png", left: "7%", top: "min(75%, calc(100% - 9vw))", width: "16vw", opacity: 60, blur: true, blend: false, z: 0, amp: -18, duration: 4.4, delay: 0.5 },
  // RIGHT SIDE
  // 4. Orange-chili: sauthi upar, card ni right baju; upar thi thodu kapay ane Get Sauce button ni pachhal
  { src: "/images/processed/orangle-chilli.png", left: "76%", top: "max(12vw, 14%)", width: "21vw", opacity: 95, z: 0, amp: -18, duration: 3.6, delay: 0 },
  // 5. Peach-whole-cutout: niche, card ni right baju
  { src: "/images/processed/peach-whole-cutout.png", left: "79%", top: "min(76%, calc(100% - 10vw))", width: "17vw", opacity: 95, z: 20, amp: -20, duration: 3.8, delay: 0.6 },
  // 6. Blurred garlic: vachche right kinare
  { src: "/images/processed/cherry-garlic-cutout.png", left: "91%", top: "40%", width: "14vw", opacity: 55, blur: true, z: 0, amp: -16, duration: 4.2, delay: 0.3 },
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

  // The header fades from cream to a muted tan the deeper it is buried.
  const headerBackground = useTransform(progress, (p) =>
    mixHex(CREAM, MUTED_CREAM, Math.min(1, coveredCount(index, p) * 0.3)),
  );

  return (
    <motion.div
      style={{
        y,
        x,
        rotate,
        scale,
        zIndex: index,
        top: `calc(${index} * var(--stack-step))`,
      }}
      className="absolute inset-x-0 w-full"
    >
      {/* Header bar with the two rivets */}
      <motion.div
        style={{ backgroundColor: headerBackground }}
        className="relative z-10 flex h-[var(--card-header)] items-center justify-center rounded-t-2xl px-8 shadow-[0_14px_34px_rgba(0,0,0,0.35)]"
      >
        <span className="absolute left-5 h-2 w-2 rounded-full bg-ember" aria-hidden="true" />
        <h3 className="badge-text text-center">{card.title}</h3>
        <span className="absolute right-5 h-2 w-2 rounded-full bg-ember" aria-hidden="true" />
      </motion.div>

      {/* Body card, attached directly to its header */}
      <div className="flex h-[var(--card-body)] flex-col items-center justify-center gap-4 rounded-b-3xl border border-t-0 border-cream/70 bg-ember px-7 pb-8 pt-6 sm:gap-5 sm:px-9">
        <Image
          src={card.image}
          alt=""
          aria-hidden="true"
          width={400}
          height={400}
          sizes="160px"
          className="h-20 w-auto object-contain sm:h-28"
        />

        <p className="text-center font-body text-[clamp(0.9rem,1.15vw,1.05rem)] leading-relaxed text-cream/90">
          {card.body}
        </p>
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

  /** Fruits slide up a bit as the cards stack during scroll. */
  const fruitScrollY = useTransform(scrollYProgress, [0, 1], [0, -60]);

  return (
    <section
      ref={sectionRef}
      aria-label="What we leave out"
      className="relative h-[520vh]"
    >
      <div
        className="sticky top-0 h-screen overflow-visible"
        style={
          {
            "--card-header": "clamp(56px, 8vh, 72px)",
            "--stack-step": "calc(var(--card-header) + 6px)",
            "--card-body": "clamp(300px, 50vh, 450px)",
            "--card-h": "calc(var(--card-header) + var(--card-body))",
            "--stack-h": "calc(3 * var(--stack-step) + var(--card-h))",
            "--stack-top": "max(12px, calc((100vh - var(--stack-h)) / 2))",
          } as React.CSSProperties
        }
      >
        {DECOR.map((item, index) => (
          <div
            key={`${item.src}-${index}`}
            className="pointer-events-none absolute select-none"
            style={{
              left: item.left,
              top: item.top,
              width: item.width,
              zIndex: item.z ?? 1,
              opacity: item.opacity / 100,
            }}
          >
            <div style={{ transform: "translate(-50%, -50%)" }}>
              <motion.div style={{ y: fruitScrollY }}>
                <motion.div
                  style={{
                    filter: item.blur ? "blur(4px)" : undefined,
                    mixBlendMode: item.blend ? "lighten" : undefined,
                  }}
                  animate={{ y: [0, item.amp ?? -12, 0] }}
                  transition={{
                    duration: item.duration ?? 4,
                    repeat: Infinity,
                    ease: "easeInOut",
                    delay: item.delay ?? 0,
                  }}
                >
                  <Image
                    src={item.src}
                    alt=""
                    aria-hidden="true"
                    width={400}
                    height={400}
                    sizes="25vw"
                    className="h-auto w-full"
                    style={{ clipPath: "inset(0 0 4% 0)" }}
                  />
                </motion.div>
              </motion.div>
            </div>
          </div>
        ))}

        {/* Final stack is centered in the viewport so the stacked headers
            never get pushed past the top edge of the screen. */}
        <div
          className="absolute left-1/2 z-30 w-[82vw] max-w-[430px] -translate-x-1/2"
          style={{ top: "var(--stack-top)" }}
        >
          {CARDS.map((card, index) => (
            <IngredientCard key={card.title} card={card} index={index} progress={scrollYProgress} />
          ))}
        </div>
      </div>
    </section>
  );
}
