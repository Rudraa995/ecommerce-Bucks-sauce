"use client";


import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useAnimationControls,
  useInView,
  useMotionValue,
  useSpring,
  type Variants,
} from "framer-motion";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { PRODUCTS } from "@/lib/products";
import { useIntroReady } from "@/components/intro-ready";

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];
const EASE_IN: [number, number, number, number] = [0.55, 0, 1, 0.45];
/** Smooth glide for the long side slide, so the motion stays visible. */
const EASE_SLIDE: [number, number, number, number] = [0.45, 0.05, 0.25, 1];

const SLIDE_DISTANCE = 360;

const jarVariants: Variants = {
  enter: (direction: number) => ({
    // Next arrow (+1) slides the bottle in from the right, previous (-1) from the left.
    // It starts small at the side and grows as it travels to the centre.
    x: direction >= 0 ? SLIDE_DISTANCE : -SLIDE_DISTANCE,
    rotate: direction >= 0 ? 12 : -12,
    opacity: 0.35,
    scale: 0.55,
  }),
  center: {
    x: 0,
    rotate: -6,
    opacity: 1,
    scale: 1,
    transition: { duration: 0.82, ease: EASE_SLIDE },
  },
  exit: (direction: number) => ({
    x: direction >= 0 ? -SLIDE_DISTANCE : SLIDE_DISTANCE,
    rotate: direction >= 0 ? -18 : 18,
    opacity: 0,
    scale: 0.7,
    transition: { duration: 0.44, ease: EASE_IN },
  }),
};

/**
 * Fruits slide out from behind the bottle once it has landed. `hiddenX` /
 * `hiddenY` are offsets that land the fruit near the bottle's centre.
 */
const createFruitVariants = (hiddenX: number, hiddenY: number): Variants => ({
  enter: (direction: number) => ({
    x: hiddenX + (direction >= 0 ? 24 : -24),
    y: hiddenY,
    scale: 0.42,
    opacity: 0,
    rotate: direction >= 0 ? -10 : 10,
  }),
  center: {
    x: 0,
    y: 0,
    scale: 1,
    opacity: 1,
    rotate: 0,
    // Wait for the bottle to glide in first, then slide out from behind it.
    transition: { delay: 0.42, duration: 0.7, ease: EASE_SLIDE },
  },
  exit: (direction: number) => ({
    x: hiddenX + (direction >= 0 ? -24 : 24),
    y: hiddenY,
    scale: 0.42,
    opacity: 0,
    rotate: direction >= 0 ? 10 : -10,
    transition: { duration: 0.3, ease: EASE_IN },
  }),
});

const fruitMainVariants = createFruitVariants(150, -20);
const fruitPieceVariants = createFruitVariants(-190, 85);
// Mirrored slides (big fruit lower-right, piece upper-left) emerge from the
// same central hiding spot behind the bottle, just travelling the other way.
const fruitMainVariantsMirrored = createFruitVariants(-150, -20);
const fruitPieceVariantsMirrored = createFruitVariants(190, 85);

const labelVariants: Variants = {
  enter: { y: "110%", opacity: 0 },
  center: {
    y: "0%",
    opacity: 1,
    transition: { duration: 0.3, ease: EASE_OUT },
  },
  exit: { y: "-110%", opacity: 0, transition: { duration: 0.22, ease: EASE_IN } },
};

/** Gentle up/down float shared by the bottle and fruit pieces. */
const FLOAT_SM = { duration: 4.4, repeat: Infinity, ease: "easeInOut" } as const;
const FLOAT_MD = { duration: 4.0, repeat: Infinity, ease: "easeInOut" } as const;
const FLOAT_LG = { duration: 3.6, repeat: Infinity, ease: "easeInOut" } as const;

const arrowButtonClass =
  "pointer-events-auto inline-flex h-14 w-14 items-center justify-center rounded-full bg-cream text-ember shadow-[0_8px_18px_rgba(0,0,0,0.35)] transition-transform duration-200 hover:-translate-y-0.5 hover:scale-105 active:translate-y-0 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-mustard motion-reduce:transition-none sm:h-16 sm:w-16 md:h-20 md:w-20";

/**
 * Shared horizontal rail so the product labels and the arrow buttons line up
 * on the same left / right edges, no matter how wide the viewport is.
 */
const railClass = "mx-auto flex w-full max-w-[1560px] items-center justify-between px-5 sm:px-8";

/** Arrow rail: pulled in a little from the screen edges. */
const arrowRailClass =
  "mx-auto flex w-full max-w-[1560px] items-center justify-between px-[clamp(1.5rem,5vw,5rem)]";

/** Product number and name slide in one after the other once the intro is done. */
const labelRowVariants: Variants = {
  enter: { transition: { staggerChildren: 0.16, delayChildren: 0.05 } },
  center: { transition: { staggerChildren: 0.16 } },
};

const productNumberVariants: Variants = {
  enter: { opacity: 0, x: -24 },
  center: { opacity: 1, x: 0, transition: { duration: 0.7, ease: EASE_OUT } },
};

const productNameVariants: Variants = {
  enter: { opacity: 0, x: 24 },
  center: { opacity: 1, x: 0, transition: { duration: 0.7, ease: EASE_OUT } },
};

export function ProductSlider() {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  // Labels wait for the intro overlay to clear so they animate in view.
  const introReady = useIntroReady();
  const product = PRODUCTS[index];
  const mirrored = Boolean(product.mirrored);
  const activeMainVariants = mirrored ? fruitMainVariantsMirrored : fruitMainVariants;
  const activePieceVariants = mirrored ? fruitPieceVariantsMirrored : fruitPieceVariants;
  const mainFruitPositionClass = mirrored
    ? "left-[68%] sm:left-[65%] lg:left-[63%]"
    : "left-[31%] sm:left-[35%] lg:left-[37%]";
  const mainFruitSizeClass = product.smallFruit
    ? "w-[clamp(90px,12vw,175px)]"
    : mirrored || product.compactFruit
    ? "w-[clamp(100px,13vw,200px)]"
    : "w-[clamp(118px,16.5vw,252px)]";
  const piecePositionClass = mirrored
    ? "left-[4%] top-[10%] sm:left-[22%] sm:top-[14%]"
    : "right-[4%] top-[12%] sm:right-[22%] sm:top-[18%]";

  const stageRef = useRef<HTMLDivElement>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const inView = useInView(stageRef, { once: true, amount: 0.3 });

  const circleControls = useAnimationControls();

  // Small fruit piece follows the pointer subtly.
  const pieceTargetX = useMotionValue(0);
  const pieceTargetY = useMotionValue(0);
  const pieceX = useSpring(pieceTargetX, { stiffness: 120, damping: 18, mass: 0.35 });
  const pieceY = useSpring(pieceTargetY, { stiffness: 120, damping: 18, mass: 0.35 });

  const goTo = useCallback((step: number) => {
    setDirection(step);
    setIndex((current) => (current + step + PRODUCTS.length) % PRODUCTS.length);
  }, []);

  // Circle zooms in first and then zooms back out whenever the product changes.
  useEffect(() => {
    circleControls.start({
      scale: [0.88, 1.2, 1],
      opacity: 1,
      transition: { duration: 0.95, times: [0, 0.42, 1], ease: "easeInOut" },
    });
  }, [index, circleControls]);

  // Left / right arrow keys on desktop.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        goTo(-1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        goTo(1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [goTo]);

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "touch") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    pieceTargetX.set(((event.clientX - rect.left) / rect.width - 0.5) * 28);
    pieceTargetY.set(((event.clientY - rect.top) / rect.height - 0.5) * 20);
  };

  const resetPieceFollow = () => {
    pieceTargetX.set(0);
    pieceTargetY.set(0);
  };

  const handleTouchStart = (event: React.TouchEvent<HTMLDivElement>) => {
    const touch = event.touches[0];
    touchStart.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (event: React.TouchEvent<HTMLDivElement>) => {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      goTo(dx < 0 ? 1 : -1);
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <section
        id="products"
        aria-label="Our products"
        data-product-slider
        className="relative mx-auto w-full max-w-[1360px] scroll-mt-24 px-5 pb-24 pt-6 sm:px-8 md:pt-10 lg:px-12"
      >
        {/* Top dotted line: runs edge to edge, with the product number on the
            left and the product name on the right */}
        <div className="relative left-1/2 w-screen -translate-x-1/2">
          <span
            aria-hidden="true"
            className="absolute inset-x-0 top-1/2 z-0 h-px -translate-y-1/2 border-t border-dotted border-cream/30"
          />

          <motion.div
            variants={labelRowVariants}
            initial="enter"
            animate={introReady ? "center" : "enter"}
            className={`relative z-10 ${railClass}`}
          >
            <motion.div
              variants={productNumberVariants}
              className="ml-[clamp(1.5rem,6vw,6rem)] flex shrink-0 items-center gap-1.5 bg-ember py-1 pr-4 font-display text-[clamp(0.95rem,1.25vw,1.3rem)] uppercase leading-none tracking-[0.13em] text-cream/85"
            >
              <span>Product No.</span>
              <span className="relative inline-flex h-[1.2em] items-center overflow-hidden text-mustard">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={product.id}
                    variants={labelVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    className="block"
                  >
                    {product.number}
                  </motion.span>
                </AnimatePresence>
              </span>
            </motion.div>

            <motion.div
              variants={productNameVariants}
              className="relative mr-[clamp(1.5rem,6vw,6rem)] flex h-[1.2em] shrink-0 items-center justify-end overflow-hidden bg-ember py-1 pl-4 text-right font-display text-[clamp(1.1rem,1.7vw,1.6rem)] uppercase leading-none tracking-[0.06em] text-cream"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={product.id}
                  variants={labelVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  className="block whitespace-nowrap"
                >
                  {product.name}
                </motion.span>
              </AnimatePresence>
            </motion.div>
          </motion.div>
        </div>

        {/* Stage */}
        <div
          ref={stageRef}
          data-product-stage
          onPointerMove={handlePointerMove}
          onPointerLeave={resetPieceFollow}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={() => {
            touchStart.current = null;
          }}
          className="relative mx-auto mt-4 h-[clamp(360px,42vw,580px)] w-full max-w-[1040px] touch-pan-y select-none sm:mt-6"
        >
          {/* Middle dotted line */}
          <span
            aria-hidden="true"
            className="absolute left-1/2 top-[46%] z-0 w-screen -translate-x-1/2 border-t border-dotted border-cream/25"
          />

          {/* Circle artwork: pulses zoom-in then zoom-out on change, plus a slow continuous zoom */}
          <motion.div
            aria-hidden="true"
            data-product-circle
            initial={{ scale: 0.82, opacity: 0 }}
            animate={circleControls}
            style={{
              x: "-50%",
              y: "-50%",
              width: "clamp(220px, 27.5vw, 405px)",
              height: "clamp(220px, 27.5vw, 405px)",
            }}
            className="absolute left-1/2 top-1/2 z-10"
          >
            <motion.div
              key={`circle-${product.id}`}
              data-product-circle-art
              animate={{ scale: [1, 1.08, 1] }}
              transition={{ duration: 3.6, repeat: Infinity, ease: "easeInOut" }}
              className="relative h-full w-full"
            >
              <Image
                src={product.circle}
                alt=""
                fill
                sizes="(max-width: 640px) 220px, 405px"
                draggable={false}
                className="object-contain"
              />
            </motion.div>
          </motion.div>

          {/* Bottle, sliding in from the arrow's side and floating up and down */}
          <div className="absolute left-1/2 top-[-59px] z-20 aspect-[455/1100] h-[clamp(280px,38vw,560px)] -translate-x-1/2">
            <motion.div
              animate={{ y: [0, -14, 0] }}
              transition={FLOAT_SM}
              className="absolute inset-0"
            >
              <AnimatePresence initial={false} custom={direction} mode="sync">
                <motion.div
                  key={product.id}
                  custom={direction}
                  variants={jarVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  data-product-jar
                  className="absolute inset-0"
                >
                  <Image
                    src={product.jar}
                    alt={`${product.name} sauce bottle`}
                    fill
                    priority
                    sizes="(max-width: 640px) 140px, (max-width: 1024px) 240px, 320px"
                    draggable={false}
                    className="object-contain drop-shadow-[0_26px_30px_rgba(0,0,0,0.45)]"
                  />
                </motion.div>
              </AnimatePresence>
            </motion.div>
          </div>

          {/* Big fruit overlapping the bottle's lower-left side, with an animated Flaticon emoji */}
          <div
            className={`absolute top-[56%] z-30 -translate-x-1/2 -translate-y-1/2 ${mainFruitSizeClass} ${mainFruitPositionClass}`}
          >
            <AnimatePresence initial={false} custom={direction} mode="sync">
              <motion.div
                key={`fruit-${product.id}`}
                custom={direction}
                variants={activeMainVariants}
                initial="enter"
                animate={inView ? "center" : "enter"}
                exit="exit"
                data-product-fruit
                className="origin-bottom"
              >
                <motion.div
                  animate={
                    product.emoji
                      ? { y: [0, -12, 0] }
                      : { y: [0, -12, 0], rotate: [0, -2.5, 2, 0] }
                  }
                  transition={{ ...FLOAT_MD, delay: 0.9 }}
                  className="relative"
                >
                  <Image
                    src={product.fruit.src}
                    alt=""
                    aria-hidden="true"
                    width={product.fruit.width}
                    height={product.fruit.height}
                    sizes="(max-width: 640px) 120px, 250px"
                    draggable={false}
                    className="h-auto w-full drop-shadow-[0_18px_20px_rgba(0,0,0,0.4)]"
                  />

                  {/* Animated emoji face (Flaticon UIcons) for artwork without a built-in face */}
                  {product.emoji ? (
                    <motion.div
                      aria-hidden="true"
                      data-product-emoji
                      initial={{ scale: 0, rotate: -24, opacity: 0 }}
                      animate={
                        inView
                          ? { scale: 1, rotate: 0, opacity: 1 }
                          : { scale: 0, rotate: -24, opacity: 0 }
                      }
                      transition={{ delay: 0.62, duration: 0.45, ease: EASE_OUT }}
                      className="pointer-events-none absolute inset-0 flex items-center justify-center pb-[2%]"
                    >
                      <motion.span
                        animate={{
                          rotate: [0, -7, 6, -4, 0],
                          y: [0, -5, 0],
                          scale: [1, 1.08, 1],
                        }}
                        transition={{
                          duration: 2.6,
                          repeat: Infinity,
                          repeatDelay: 0.9,
                          ease: "easeInOut",
                        }}
                        className="inline-flex"
                      >
                        <i
                          className={`fi fi-rr-${product.emoji} text-[clamp(2.5rem,5.6vw,5.8rem)] leading-none text-[#2b140d]`}
                          aria-hidden="true"
                        />
                      </motion.span>
                    </motion.div>
                  ) : null}
                </motion.div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Smaller fruit at the upper-right, sliding out from behind the bottle and following the pointer */}
          <motion.div
            aria-hidden="true"
            data-product-piece
            style={{ x: pieceX, y: pieceY }}
            className={`absolute z-10 w-[clamp(88px,11.5vw,190px)] ${piecePositionClass}`}
          >
            <AnimatePresence initial={false} custom={direction} mode="sync">
              <motion.div
                key={`piece-${product.id}`}
                custom={direction}
                variants={activePieceVariants}
                initial="enter"
                animate={inView ? "center" : "enter"}
                exit="exit"
                data-product-fruit-piece
              >
                <motion.div
                  animate={{ y: [0, -14, 0] }}
                  transition={{ ...FLOAT_LG, delay: 0.9 }}
                >
                  <Image
                    src={product.piece.src}
                    alt=""
                    width={product.piece.width}
                    height={product.piece.height}
                    sizes="(max-width: 640px) 100px, 200px"
                    draggable={false}
                    className="h-auto w-full drop-shadow-[0_16px_18px_rgba(0,0,0,0.4)]"
                  />
                </motion.div>
              </motion.div>
            </AnimatePresence>
          </motion.div>

          {/* Arrow buttons over the dotted middle line, aligned with the
              product labels above */}
          <div className="pointer-events-none absolute left-1/2 top-[46%] z-40 flex w-screen -translate-x-1/2 -translate-y-1/2 items-center">
            <div className={arrowRailClass}>
              <button
                type="button"
                onClick={() => goTo(-1)}
                aria-label="Previous product"
                className={arrowButtonClass}
              >
                <ArrowLeft className="h-8 w-8 md:h-10 md:w-10" strokeWidth={2.2} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => goTo(1)}
                aria-label="Next product"
                className={arrowButtonClass}
              >
                <ArrowRight className="h-8 w-8 md:h-10 md:w-10" strokeWidth={2.2} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Shop now */}
        <div className="-mt-14 flex justify-center sm:-mt-12">
          <Link
            href={`/shop/${product.name.toLowerCase().replace(/\s+/g, "-")}`}
            className="shop-btn group inline-flex items-center justify-center gap-2 rounded-none bg-cream px-12 py-3.5 font-display text-[clamp(1.05rem,1.5vw,1.35rem)] uppercase leading-none tracking-[0.14em] text-ember transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-mustard motion-reduce:transition-none sm:px-16 sm:py-4"
          >
            Shop now
            <ArrowUpRight
              className="h-[1.05em] w-[1.05em] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none"
              strokeWidth={2.3}
              aria-hidden="true"
            />
          </Link>
        </div>

        <p className="sr-only" aria-live="polite">
          {`Product ${product.number}, ${product.name}. ${product.tagline}`}
        </p>
      </section>
    </MotionConfig>
  );
}
