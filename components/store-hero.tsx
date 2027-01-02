"use client";


import { useRef, type PointerEvent } from "react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";

/**
 * Store hero: oversized FIND US / LOCALLY lettering framed by dashed rules
 * with a blurred pineapple and crate of bottles drifting behind it. The fruit
 * follows the page scroll and pointer the same way the live /find-us hero
 * does, while a slow CSS float keeps both pieces gently bobbing.
 */
export function StoreHero() {
  const sectionRef = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();

  const { scrollY } = useScroll();
  const leftScrollY = useTransform(scrollY, [0, 1000], [0, -90]);
  const rightScrollY = useTransform(scrollY, [0, 1000], [0, -125]);

  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const smoothX = useSpring(pointerX, { stiffness: 55, damping: 18, mass: 0.7 });
  const smoothY = useSpring(pointerY, { stiffness: 55, damping: 18, mass: 0.7 });

  // Live mouse forces: 0.2 (left pineapple) and 0.25 (right crate).
  const leftX = useTransform(smoothX, [-1, 1], [-16, 16]);
  const leftY = useTransform(smoothY, [-1, 1], [-12, 12]);
  const rightX = useTransform(smoothX, [-1, 1], [-22, 22]);
  const rightY = useTransform(smoothY, [-1, 1], [-16, 16]);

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
      aria-labelledby="store-hero-heading"
      onPointerMove={handlePointerMove}
      onPointerLeave={resetPointer}
      className="relative isolate overflow-x-clip px-5 text-[#F5E4C7] lg:px-10"
    >
      <div className="relative z-10 flex flex-col items-center text-center">
        <p className="store-serif store-anim-rise w-full whitespace-nowrap text-[28px] uppercase leading-[1.1] tracking-[-0.02em] lg:text-[clamp(1.7778rem,2.7778vw,3.3333rem)]">
          Shop Small
        </p>

        <div className="relative w-full">
          <div
            aria-hidden="true"
            className="store-anim-fade pointer-events-none absolute inset-0 flex translate-y-[0.046em] flex-col text-[60px] leading-[0.833] lg:text-[clamp(10.6667rem,16.6667vw,20rem)]"
            style={{ animationDelay: "140ms" }}
          >
            <div className="flex-1 border-t border-dashed border-[#F5E4C7]/30" />
            <div className="flex-1 border-y border-dashed border-[#F5E4C7]/30" />
          </div>

          <h1
            id="store-hero-heading"
            aria-label="Find Us Locally"
            className="store-serif relative text-[60px] uppercase leading-[0.833] tracking-[-0.02em] lg:text-[clamp(10.6667rem,16.6667vw,20rem)]"
          >
            <span
              aria-hidden="true"
              className="store-anim-title block whitespace-nowrap"
              style={{ animationDelay: "40ms" }}
            >
              Find Us
            </span>
            <span
              aria-hidden="true"
              className="store-outline store-anim-title block whitespace-nowrap"
              style={{ animationDelay: "150ms" }}
            >
              Locally
            </span>
          </h1>
        </div>
      </div>

      {/* Blurred pineapple, upper left */}
      <div
        aria-hidden="true"
        className="store-anim-fade pointer-events-none absolute -left-8 top-[18%] z-0 w-[22vw] max-w-[20.5rem] lg:left-[10%] lg:-top-14 lg:w-[17.25rem] lg:max-w-none"
        style={{ animationDelay: "160ms" }}
      >
        <motion.div
          style={reduce ? undefined : { y: leftScrollY }}
          className="store-parallax w-full"
        >
          <motion.div
            style={reduce ? undefined : { x: leftX, y: leftY }}
            className="store-parallax w-full"
          >
            <div className="store-float store-float--left">
              <div className="opacity-50 blur-[2px]">
                <img
                  src="/images/store/store-pineapple.webp"
                  alt=""
                  width={1200}
                  height={900}
                  draggable={false}
                  fetchPriority="high"
                  decoding="async"
                  className="h-auto w-full select-none object-contain"
                />
              </div>
            </div>
          </motion.div>
        </motion.div>
      </div>

      {/* Blurred crate of bottles, upper right */}
      <div
        aria-hidden="true"
        className="store-anim-fade pointer-events-none absolute -right-8 top-[18%] z-0 w-[28vw] max-w-[25rem] lg:-right-1 lg:top-28 lg:w-[29.5rem] lg:max-w-none"
        style={{ animationDelay: "240ms" }}
      >
        <motion.div
          style={reduce ? undefined : { y: rightScrollY }}
          className="store-parallax w-full"
        >
          <motion.div
            style={reduce ? undefined : { x: rightX, y: rightY }}
            className="store-parallax w-full"
          >
            <div className="store-float store-float--right">
              <div className="opacity-75 blur-[1px]">
                <img
                  src="/images/store/store-crate.webp"
                  alt=""
                  width={1400}
                  height={1050}
                  draggable={false}
                  fetchPriority="high"
                  decoding="async"
                  className="h-auto w-full select-none object-contain"
                />
              </div>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
