"use client";


import { useEffect, useRef, useState } from "react";
import { motion, useScroll, useTransform } from "framer-motion";

const DISPLAY_FONT =
  '"Anton", var(--font-anton), Impact, "Arial Narrow", sans-serif';

const CARDS = [
  {
    src: "/images/about/about-kitchen.png",
    alt: "A pan of dark BBQ sauce simmering beside fresh chillies, garlic and pineapple",
    label: "Real Ingredients. No Junk.",
    imgClass: "object-center",
  },
  {
    src: "/images/about/value-real.png",
    alt: "Two Bucks Sauce bottles with a Philadelphia Fire Award medal and fresh habaneros",
    label: "Award-Winning",
    imgClass: "object-center",
  },
  {
    src: "/images/about/value-award.png",
    alt: "Rows of fresh Bucks Sauce bottles on the bottling table",
    label: "Small-Batch",
    imgClass: "object-center",
  },
  {
    src: "/images/about/value-batch.jpg",
    alt: "A bottle of Bucks Sauce held up beside a fresh pineapple",
    label: "Made by Hand",
    imgClass: "object-center",
  },
  {
    src: "/images/about/value-hand.png",
    alt: "A glazed rib held up by hand",
    label: "Flavor First",
    imgClass: "object-center",
  },
  {
    src: "/images/about/value-flavor.jpg",
    alt: "Bucks Sauce drizzled over burgers, ribs, chicken and shrimp",
    label: "Put On Anything",
    imgClass: "object-center",
  },
] as const;

/**
 * One horizontal row of six value cards, matching the live About page.
 * Each card is a square photo in a cream-bordered frame with a caption bar
 * underneath. The row slides across as the page scrolls so the first three
 * cards give way to the last three.
 */
export function AboutGallery() {
  const sectionRef = useRef<HTMLElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const rowRef = useRef<HTMLDivElement>(null);
  const [shift, setShift] = useState(0);

  useEffect(() => {
    const measure = () => {
      const row = rowRef.current;
      const viewport = viewportRef.current;
      if (!row || !viewport) return;
      setShift(Math.max(0, row.scrollWidth - viewport.clientWidth));
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end end"],
  });
  const x = useTransform(scrollYProgress, [0, 1], [0, -shift]);

  return (
    <section
      ref={sectionRef}
      aria-label="What makes Bucks Sauce different"
      className="about-gallery relative mt-16 h-[220vh] w-full bg-[#100B06] sm:mt-20 lg:mt-24 lg:h-[260vh]"
    >
      <div className="about-gallery-sticky sticky top-0 flex h-screen items-center overflow-hidden">
        <div className="w-full px-4 sm:px-5">
          <div ref={viewportRef} className="about-gallery-viewport w-full overflow-hidden">
            <motion.div
              ref={rowRef}
              style={{ x }}
              className="about-parallax flex w-max touch-pan-y flex-row gap-2.5 will-change-transform"
            >
              {CARDS.map((card) => (
                <article
                  key={card.label}
                  className="relative flex w-[78vw] max-w-[520px] shrink-0 flex-col sm:w-[64vw] lg:w-[calc(41.667vw-20px)] lg:max-w-none"
                >
                  <div className="aspect-square h-auto rounded-xl border border-[#F5E4C7] bg-[#100B06] p-2.5">
                    <div className="h-full w-full overflow-hidden rounded-lg">
                      <img
                        src={card.src}
                        alt={card.alt}
                        width={1172}
                        height={1172}
                        loading="lazy"
                        draggable={false}
                        className={`h-full w-full select-none object-cover transition-transform duration-700 ease-out hover:scale-[1.04] motion-reduce:transition-none motion-reduce:hover:scale-100 ${card.imgClass}`}
                      />
                    </div>
                  </div>
                  <div className="-mt-px flex w-full items-center justify-between gap-2 rounded-xl border border-[#F5E4C7] bg-[#100B06] px-4 py-4 text-[#F5E4C7] sm:px-6 sm:py-5 lg:py-6">
                    <span
                      aria-hidden="true"
                      className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#F5E4C7] sm:h-3 sm:w-3"
                    />
                    <p
                      className="text-center uppercase leading-none"
                      style={{
                        fontFamily: DISPLAY_FONT,
                        fontSize: "clamp(1.15rem, 2.35vw, 2.9rem)",
                        letterSpacing: "0.005em",
                      }}
                    >
                      {card.label}
                    </p>
                    <span
                      aria-hidden="true"
                      className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#F5E4C7] sm:h-3 sm:w-3"
                    />
                  </div>
                </article>
              ))}
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
