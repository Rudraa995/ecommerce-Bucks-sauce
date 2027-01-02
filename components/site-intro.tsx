"use client";


import { useEffect, useRef } from "react";
import Image from "next/image";
import { animate, motion } from "framer-motion";
import { BrandLogo } from "@/components/brand-logo";
import { INTRO_CONFIG, type IngredientId } from "@/lib/intro-config";

type SiteIntroProps = {
  headerRef: React.RefObject<HTMLElement | null>;
  logoSlotRef: React.RefObject<HTMLDivElement | null>;
  onComplete: () => void;
  reducedMotion: boolean;
};

const EASE_CIRCLE: [number, number, number, number] = [0.16, 1, 0.3, 1];
const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];
const EASE_EXIT: [number, number, number, number] = [0.65, 0, 0.35, 1];
const EASE_IN: [number, number, number, number] = [0.55, 0, 0.75, 0];

const CIRCLE_COLORS = [
  INTRO_CONFIG.colors.mustard,
  INTRO_CONFIG.colors.chilliRed,
  INTRO_CONFIG.colors.leafGreen,
  INTRO_CONFIG.colors.deepBrown,
];

export function SiteIntro({
  headerRef,
  logoSlotRef,
  onComplete,
  reducedMotion,
}: SiteIntroProps) {
  const logoRef = useRef<HTMLDivElement>(null);
  const ingredientRefs = useRef<Partial<Record<IngredientId, HTMLDivElement | null>>>({});
  const floatRefs = useRef<Partial<Record<IngredientId, HTMLDivElement | null>>>({});

  useEffect(() => {
    if (reducedMotion) {
      onComplete();
      return;
    }

    const logoEl = logoRef.current;
    const headerEl = headerRef.current;
    const slotEl = logoSlotRef.current;

    if (!logoEl || !headerEl || !slotEl) {
      onComplete();
      return;
    }

    const { phases, logo, ingredients, float } = INTRO_CONFIG;
    const ingredientEls = ingredients.map((item, index) => ({
      item,
      index,
      el: ingredientRefs.current[item.id],
      floatEl: floatRefs.current[item.id],
    }));

    // Reset initial states (also keeps React strict-mode remounts clean).
    logoEl.style.opacity = "0";
    logoEl.style.transform = `scale(${logo.fromScale})`;
    headerEl.style.opacity = "0";
    ingredientEls.forEach(({ el, floatEl }) => {
      if (el) {
        el.style.opacity = "0";
        el.style.transform = "scale(0.4)";
      }
      if (floatEl) floatEl.style.transform = "";
    });

    const timers: number[] = [];
    const controls: Array<{ stop: () => void }> = [];
    let cancelled = false;

    const stopAllControls = () => {
      controls.forEach((control) => {
        try {
          control.stop();
        } catch {
          // Animation may already have finished.
        }
      });
      controls.length = 0;
    };

    const startAssemble = () => {
      if (cancelled) return;

      controls.push(
        animate(
          logoEl,
          {
            scale: [logo.fromScale, logo.overshootScale, 1],
            opacity: [0, 1, 1],
          },
          {
            duration: phases.assemble.logoDuration / 1000,
            times: [0, 0.58, 1],
            ease: EASE_OUT,
          },
        ),
      );

      ingredientEls.forEach(({ item, index, el, floatEl }) => {
        if (!el) return;
        const delayMs = index * phases.assemble.ingredientStagger;
        const dx = window.innerWidth * item.x;
        const dy = window.innerHeight * item.y;

        // Fly out from behind the centre logo to the item's resting spot.
        controls.push(
          animate(
            el,
            {
              opacity: [0, 1],
              x: [0, dx],
              y: [0, dy],
              rotate: [0, item.rotate],
              scale: [0.4, 1],
            },
            {
              delay: delayMs / 1000,
              duration: phases.assemble.ingredientDuration / 1000,
              ease: EASE_OUT,
            },
          ),
        );

        // Once it arrives, let it bob and sway gently until the exit.
        timers.push(
          window.setTimeout(() => {
            if (cancelled || !floatEl) return;
            controls.push(
              animate(
                floatEl,
                {
                  y: [0, -float.y, 0],
                  rotate: [0, float.rotate, 0],
                },
                {
                  duration: float.duration / 1000,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: (index * float.ingredientDelay) / 1000,
                },
              ),
            );
          }, delayMs + phases.assemble.ingredientDuration),
        );
      });

      // Subtle breathing on the logo while the arrangement holds.
      timers.push(
        window.setTimeout(() => {
          if (cancelled) return;
          controls.push(
            animate(
              logoEl,
              { scale: [1, float.logoScale, 1] },
              {
                duration: float.duration / 1000,
                repeat: Infinity,
                ease: "easeInOut",
              },
            ),
          );
        }, phases.assemble.logoDuration),
      );
    };

    const startExit = () => {
      if (cancelled) return;

      // Lock in resting transforms before measuring/flighting out.
      stopAllControls();

      const logoRect = logoEl.getBoundingClientRect();
      const targetRect = slotEl.getBoundingClientRect();

      const currentCenterX = logoRect.left + logoRect.width / 2;
      const currentCenterY = logoRect.top + logoRect.height / 2;
      const targetCenterX = targetRect.left + targetRect.width / 2;
      const targetCenterY = targetRect.top + targetRect.height / 2;
      const targetScale =
        logoRect.width > 0 && targetRect.width > 0 ? targetRect.width / logoRect.width : 1;

      controls.push(
        animate(
          logoEl,
          {
            x: targetCenterX - currentCenterX,
            y: targetCenterY - currentCenterY,
            scale: targetScale,
          },
          {
            duration: phases.exit.duration / 1000,
            ease: EASE_EXIT,
          },
        ),
      );

      controls.push(
        animate(
          headerEl,
          { opacity: [0, 1] },
          {
            duration: phases.exit.duration / 1000,
            ease: "easeOut",
          },
        ),
      );

      ingredientEls.forEach(({ item, el }) => {
        if (!el) return;
        const dx = window.innerWidth * item.x;
        const dy = window.innerHeight * item.y;
        const exitX = dx + Math.sign(item.x || 1) * window.innerWidth * 0.75;
        const exitY = dy + Math.sign(item.y || 1) * window.innerHeight * 0.7;

        controls.push(
          animate(
            el,
            {
              x: exitX,
              y: exitY,
              rotate: item.rotate + (item.x < 0 ? -22 : 22),
              scale: 0.7,
              opacity: [1, 0],
            },
            {
              duration: phases.exit.duration / 1000,
              ease: EASE_IN,
            },
          ),
        );
      });
    };

    timers.push(window.setTimeout(startAssemble, phases.assemble.start));
    timers.push(window.setTimeout(startExit, phases.exit.start));
    timers.push(
      window.setTimeout(() => {
        if (!cancelled) onComplete();
      }, phases.exit.start + phases.exit.duration),
    );

    return () => {
      cancelled = true;
      timers.forEach((timer) => window.clearTimeout(timer));
      stopAllControls();
      // Commit final resting states so unmounting doesn't leave the header
      // (or logo) stuck at the intro's initial opacity: 0.
      if (headerEl) headerEl.style.opacity = "1";
      if (logoEl) logoEl.style.opacity = "1";
      if (slotEl) slotEl.style.opacity = "1";
    };
  }, [headerRef, logoSlotRef, onComplete, reducedMotion]);

  return (
    <div
      aria-hidden="true"
      className="intro-overlay pointer-events-none fixed inset-0 z-[100] overflow-hidden bg-ember motion-reduce:hidden"
    >
      {/* Expanding concentric colour layers — each circle is pinned to the exact
          viewport centre with x/y -50% so oversized circles stay centred. */}
      <div className="absolute inset-0 overflow-hidden">
        {CIRCLE_COLORS.map(
          (color, index) => (
            <motion.div
              key={color}
              data-intro-circle
              className="absolute left-1/2 top-1/2 h-[155vmax] w-[155vmax] rounded-full will-change-transform"
              style={{ x: "-50%", y: "-50%", backgroundColor: color }}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{
                duration: INTRO_CONFIG.phases.circles.duration / 1000,
                delay:
                  (INTRO_CONFIG.phases.circles.start +
                    index * INTRO_CONFIG.phases.circles.stagger) /
                  1000,
                ease: EASE_CIRCLE,
              }}
            />
          ),
        )}
      </div>

      {/* Four ingredients */}
      {INTRO_CONFIG.ingredients.map((item) => (
        <div key={item.id} className="absolute left-1/2 top-1/2 h-0 w-0">
          <div className="absolute left-0 top-0" style={{ transform: "translate(-50%, -50%)" }}>
            <div
              ref={(el) => {
                ingredientRefs.current[item.id] = el;
              }}
              data-intro-ingredient={item.id}
              className="will-change-transform"
              style={{ width: item.size, opacity: 0, transform: "scale(0.4)" }}
            >
              <div
                ref={(el) => {
                  floatRefs.current[item.id] = el;
                }}
                data-intro-float={item.id}
                className="will-change-transform"
              >
                <Image
                  src={item.src}
                  alt=""
                  width={item.width}
                  height={item.height}
                  priority
                  draggable={false}
                  sizes="220px"
                  className="h-auto w-full select-none object-contain"
                />
              </div>
            </div>
          </div>
        </div>
      ))}

      {/* Centred logo */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div
          ref={logoRef}
          data-intro-logo
          className="will-change-transform"
          style={{ opacity: 0, transform: "scale(0.6)" }}
        >
          <BrandLogo variant="hero" />
        </div>
      </div>
    </div>
  );
}
