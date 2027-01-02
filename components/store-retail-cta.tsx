"use client";


import {
  useRef,
  type CSSProperties,
  type PointerEvent,
} from "react";
import Link from "next/link";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";

type DecorItem = {
  src: string;
  width: number;
  height: number;
  /** Placement, static tilt and responsive sizing (mirrors the live markup). */
  className: string;
  /** Scroll + pointer responsiveness and float styling. */
  speed: number;
  amp: number;
  dur: number;
  delay: number;
  rotA: number;
  rotB: number;
  force: number;
};

const DECOR: DecorItem[] = [
  {
    src: "/images/store/cta-bottle-habanero.webp",
    width: 460,
    height: 1202,
    className:
      "-left-5 top-1 w-[4.5rem] rotate-[6.42deg] md:w-28 lg:bottom-auto lg:left-[73%] lg:right-auto lg:top-[20%] lg:w-[8.75rem]",
    speed: 0.12,
    amp: 6,
    dur: 7.5,
    delay: 0,
    rotA: -1.2,
    rotB: 1.2,
    force: 0.1,
  },
  {
    src: "/images/store/cta-pineapple-angle.webp",
    width: 500,
    height: 574,
    className:
      "-right-4 top-6 w-24 rotate-[62.18deg] md:w-32 lg:bottom-auto lg:left-[89%] lg:right-auto lg:top-[8%] lg:w-[6.5rem]",
    speed: 0.18,
    amp: 9,
    dur: 8.2,
    delay: -2,
    rotA: 1.4,
    rotB: -1.4,
    force: 0.15,
  },
  {
    src: "/images/store/cta-bottle-small.webp",
    width: 400,
    height: 400,
    className:
      "-right-6 bottom-1 w-[4.5rem] rotate-[-13.29deg] md:w-28 lg:bottom-auto lg:left-[94%] lg:right-auto lg:top-[50%] lg:w-[5.5rem]",
    speed: 0.24,
    amp: 12,
    dur: 9.2,
    delay: -4,
    rotA: -1.8,
    rotB: 1.8,
    force: 0.2,
  },
  {
    src: "/images/store/cta-pineapple-front.webp",
    width: 300,
    height: 300,
    className:
      "-left-4 bottom-8 w-[5.5rem] rotate-[14.85deg] md:w-[7.5rem] lg:bottom-auto lg:left-[10%] lg:top-[53%] lg:w-[7.5rem]",
    speed: 0.12,
    amp: 6,
    dur: 7.6,
    delay: -1,
    rotA: 1.2,
    rotB: -1.2,
    force: 0.25,
  },
  {
    src: "/images/store/cta-pepper.webp",
    width: 300,
    height: 300,
    className:
      "hidden rotate-[26.49deg] lg:left-[60%] lg:top-[72%] lg:block lg:w-[5.5rem]",
    speed: 0.18,
    amp: 9,
    dur: 8.6,
    delay: -3,
    rotA: -1.4,
    rotB: 1.4,
    force: 0.1,
  },
  {
    src: "/images/store/cta-bottle-blur.webp",
    width: 400,
    height: 400,
    className:
      "hidden rotate-[11.04deg] lg:-left-5 lg:top-[33%] lg:block lg:w-[6.75rem]",
    speed: 0.24,
    amp: 12,
    dur: 9.6,
    delay: -5,
    rotA: 1.6,
    rotB: -1.6,
    force: 0.15,
  },
  {
    src: "/images/store/cta-bottle-wide.webp",
    width: 1000,
    height: 1000,
    className:
      "hidden rotate-[-19.34deg] lg:-top-5 lg:left-[9%] lg:block lg:w-[35.75rem]",
    speed: 0.12,
    amp: 6,
    dur: 7.8,
    delay: -2.5,
    rotA: -1,
    rotB: 1,
    force: 0.2,
  },
];

type DecorChildProps = {
  item: DecorItem;
  progress: MotionValue<number>;
  pointerX: MotionValue<number>;
  pointerY: MotionValue<number>;
  reduce: boolean;
};

function DecorPiece({
  item,
  progress,
  pointerX,
  pointerY,
  reduce,
}: DecorChildProps) {
  const travel = item.speed * 260;
  const scrollY = useTransform(progress, [0, 1], [travel, -travel]);
  const x = useTransform(pointerX, [-1, 1], [-item.force * 24, item.force * 24]);
  const y = useTransform(pointerY, [-1, 1], [-item.force * 16, item.force * 16]);

  const floatStyle = {
    "--store-amp": `${item.amp}px`,
    "--store-dur": `${item.dur}s`,
    "--store-delay": `${item.delay}s`,
    "--store-rot-a": `${item.rotA}deg`,
    "--store-rot-b": `${item.rotB}deg`,
  } as CSSProperties;

  return (
    <div className={`absolute ${item.className}`}>
      <motion.div
        style={reduce ? undefined : { y: scrollY }}
        className="store-parallax w-full"
      >
        <motion.div
          style={reduce ? undefined : { x, y }}
          className="store-parallax w-full"
        >
          <div className="store-float" style={floatStyle}>
            <img
              src={item.src}
              alt=""
              width={item.width}
              height={item.height}
              draggable={false}
              loading="lazy"
              decoding="async"
              className="block h-auto w-full select-none object-contain"
            />
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}

/**
 * Retailer call-to-action below the stockist list: rotating burst behind
 * "WANT BUCKS ON YOUR SHELVES?", a cream BECOME A RETAILER button linking to
 * /wholesale, and scattered bottles and produce drifting around the edges.
 */
export function StoreRetailCta() {
  const sectionRef = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });

  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const smoothX = useSpring(pointerX, { stiffness: 55, damping: 18, mass: 0.7 });
  const smoothY = useSpring(pointerY, { stiffness: 55, damping: 18, mass: 0.7 });

  const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType !== "mouse") return;
    const rect = event.currentTarget.getBoundingClientRect();
    pointerX.set(((event.clientX - rect.left) / rect.width - 0.5) * 2);
    pointerY.set(((event.clientY - rect.top) / rect.height - 0.5) * 2);
  };

  const resetPointer = () => {
    pointerX.set(0);
    pointerY.set(0);
  };

  return (
    <section
      ref={sectionRef}
      aria-labelledby="store-retail-heading"
      onPointerMove={handlePointerMove}
      onPointerLeave={resetPointer}
      className="relative my-28 flex min-h-[38.75rem] flex-col items-center justify-center overflow-x-clip px-5 py-20 text-[#F5E4C7] lg:my-[12.5rem] lg:min-h-0 lg:px-10 lg:py-[6.75rem]"
    >
      <div className="relative z-20 flex flex-col items-center text-center">
        <div className="relative flex justify-center">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 -z-10 w-[92vw] max-w-[36.25rem] -translate-x-1/2 -translate-y-1/2 lg:w-[36rem] lg:max-w-none"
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
                className="block h-auto w-full select-none"
              />
            </div>
          </div>

          <h2
            id="store-retail-heading"
            className="store-serif store-col-6 max-w-[56.25rem] text-[52px] uppercase leading-[0.88] tracking-[-0.02em] lg:max-w-none lg:text-[clamp(4.4444rem,6.9444vw,8.3333rem)]"
          >
            Want Bucks on Your Shelves?
          </h2>
        </div>

        <Link
          href="/wholesale"
          className="store-serif group mt-8 inline-flex w-fit min-w-[16.25rem] items-center justify-center rounded-[10px] border-2 border-[#F5E4C7] bg-[#F5E4C7] px-8 py-4 text-center text-[18px] uppercase leading-[1.5] text-[#100B06] transition-colors duration-200 hover:bg-transparent hover:text-[#F5E4C7] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F5E4C7] motion-reduce:transition-none lg:mt-9 lg:min-h-[4.5rem] lg:min-w-[21.75rem] lg:px-5 lg:py-3 lg:text-[26px]"
        >
          Become a Retailer
        </Link>
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10"
      >
        {DECOR.map((item) => (
          <DecorPiece
            key={item.src}
            item={item}
            progress={scrollYProgress}
            pointerX={smoothX}
            pointerY={smoothY}
            reduce={Boolean(reduce)}
          />
        ))}
      </div>
    </section>
  );
}
