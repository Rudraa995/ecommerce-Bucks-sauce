"use client";


import { useRef, type CSSProperties } from "react";
import Image from "next/image";
import { motion, useScroll, useTransform } from "framer-motion";

const DISPLAY_FONT =
  '"Anton", var(--font-anton), Impact, "Arial Narrow", sans-serif';
const BODY_FONT =
  'var(--font-inter-tight), "Inter Tight", ui-sans-serif, system-ui, sans-serif';

const FREE_FROM = [
  { src: "/images/about/free-hfc.svg", label: "No HFC" },
  { src: "/images/about/free-gluten.svg", label: "Gluten Free" },
  { src: "/images/about/free-additives.svg", label: "No Additives" },
  { src: "/images/about/free-seed-oils.svg", label: "No Seed Oils" },
] as const;

const TITLE_WORDS = ["The", "best", "sauce", "ever."] as const;

function floatStyle(amp: string, dur: string, delay = "0s"): CSSProperties {
  return {
    "--about-amp": amp,
    "--about-dur": dur,
    "--about-delay": delay,
  } as CSSProperties;
}

/**
 * The sweating-onion mascot from the live page: the painted onion cutout with
 * a small animated face (blinking eyes, open grin and a tear that drips).
 */
function OnionMascot() {
  return (
    <div className="relative mx-auto w-full max-w-[356px] select-none">
      <div className="about-float" style={floatStyle("10px", "7.5s")}>
        <div className="relative">
          <Image
            src="/images/about/onion-sweating.png"
            alt="A cartoon onion smiling through a single tear"
            width={1000}
            height={848}
            sizes="(max-width: 768px) 90vw, 356px"
            draggable={false}
            className="aspect-[1000/848] h-auto w-full select-none object-contain"
          />
          <svg
            aria-hidden="true"
            viewBox="0 0 1000 848"
            className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
          >
            {/* Eyebrows */}
            <path
              d="M234 292 C262 266 302 258 342 274"
              fill="none"
              stroke="#100B06"
              strokeWidth="11"
              strokeLinecap="round"
            />
            <path
              d="M410 272 C446 252 488 256 520 280"
              fill="none"
              stroke="#100B06"
              strokeWidth="11"
              strokeLinecap="round"
            />
            {/* Eyes */}
            <g className="about-blink">
              <ellipse
                cx="300"
                cy="380"
                rx="61"
                ry="72"
                fill="#FFF8E9"
                stroke="#100B06"
                strokeWidth="7"
              />
              <ellipse
                cx="438"
                cy="374"
                rx="56"
                ry="67"
                fill="#FFF8E9"
                stroke="#100B06"
                strokeWidth="7"
              />
              <circle cx="318" cy="396" r="23" fill="#100B06" />
              <circle cx="420" cy="389" r="21" fill="#100B06" />
              <circle cx="326" cy="388" r="7" fill="#FFF8E9" />
              <circle cx="428" cy="381" r="6" fill="#FFF8E9" />
            </g>
            {/* Smile */}
            <path
              d="M290 486 C318 508 352 512 386 494 C398 488 410 486 426 486 C412 548 382 578 346 574 C314 570 296 538 290 486 Z"
              fill="#FFF8E9"
              stroke="#100B06"
              strokeWidth="7"
              strokeLinejoin="round"
            />
            <path
              d="M324 548 C342 536 364 536 382 546 C372 562 360 569 347 568 C338 566 330 558 324 548 Z"
              fill="#D9541E"
              stroke="#100B06"
              strokeWidth="5"
              strokeLinejoin="round"
            />
            {/* Drip tear */}
            <g className="about-tear">
              <path
                d="M228 448 C214 470 204 486 206 502 C208 520 224 530 242 526 C260 522 270 506 264 488 C258 472 242 460 228 448 Z"
                fill="#CDEBF4"
                stroke="#100B06"
                strokeWidth="6"
                strokeLinejoin="round"
              />
              <path
                d="M220 496 C221 508 228 514 238 514"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="5"
                strokeLinecap="round"
              />
            </g>
          </svg>
        </div>
      </div>
    </div>
  );
}

/**
 * The cream "Best Sauce Ever" panel from the live About page: Doug's closing
 * paragraph, the Batch-after-batch copy with the crying onion, the large
 * THE / BEST / SAUCE / EVER. display type, the empty bottle and the four
 * free-from badges.
 */
export function AboutBelief() {
  const sectionRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });

  const textY = useTransform(scrollYProgress, [0, 1], ["12vh", "-12vh"]);
  const onionY = useTransform(scrollYProgress, [0, 1], ["22vh", "-22vh"]);
  const bottleY = useTransform(scrollYProgress, [0, 1], ["18vh", "-18vh"]);
  const iconsY = useTransform(scrollYProgress, [0, 1], ["12vh", "-12vh"]);

  return (
    <section
      ref={sectionRef}
      aria-label="How Bucks Sauce came to be"
      className="relative mx-4 mt-4 overflow-x-clip rounded-2xl bg-[#F3E0BF] pb-8 pt-2 text-[#100B06] sm:mx-5 lg:pb-12"
    >
      {/* Doug tried every sauce... */}
      <div className="px-5 sm:px-8 lg:px-10">
        <p
          className="w-full leading-[1.05] tracking-[-0.025em]"
          style={{
            fontFamily: BODY_FONT,
            fontSize: "clamp(1.5rem, 3.1vw, 3.75rem)",
            fontWeight: 500,
          }}
        >
          Doug tried every sauce on the market (official review: &ldquo;they
          all sucked&rdquo;). So he locked himself in the lab (a.k.a. his
          kitchen) like the RZA crafting beats. Fresh ingredients, real heat, a
          little cooking chemistry, and flavor that raised hell — and the bar.
        </p>
      </div>

      <div className="relative mt-10 flex flex-col gap-10 lg:mt-16 lg:flex-row lg:gap-0">
        {/* Left column: batch copy + onion */}
        <div className="flex w-full justify-center self-center lg:w-1/3 lg:self-start">
          <div className="w-full max-w-[430px] px-5 sm:px-8 lg:w-[66%] lg:max-w-none lg:px-0 lg:pt-[3.5vw]">
            <motion.div style={{ y: textY }} className="about-parallax">
              <p
                className="text-center uppercase leading-[1.08] tracking-[-0.015em]"
                style={{
                  fontFamily: BODY_FONT,
                  fontSize: "clamp(1.15rem, 1.5vw, 1.8rem)",
                  fontWeight: 500,
                }}
              >
                Batch after batch, tweak after tweak, Doug finally created what
                he confidently calls:
              </p>
            </motion.div>
            <motion.div
              style={{ y: onionY }}
              className="about-parallax mt-8 lg:mt-10"
            >
              <OnionMascot />
            </motion.div>
          </div>
        </div>

        {/* Right column: title, bottle and free-from badges */}
        <div className="w-full px-5 sm:px-8 lg:w-2/3 lg:px-0 lg:pr-[1.4vw]">
          <div className="relative w-full lg:flex lg:flex-col">
            <h2
              id="best-sauce-heading"
              className="relative z-0 w-full uppercase"
              style={{
                fontFamily: DISPLAY_FONT,
                fontSize: "clamp(6.25rem, 13.1vw, 15rem)",
                lineHeight: 0.88,
                letterSpacing: "-0.01em",
                fontWeight: 400,
              }}
            >
              {TITLE_WORDS.map((word, index) => (
                <motion.span
                  key={word}
                  initial={{ opacity: 0, y: 28 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.4 }}
                  transition={{
                    duration: 0.55,
                    delay: index * 0.08,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="block w-full border-t border-dashed border-[#100B06]/25 pt-2 leading-[0.88] lg:pt-4"
                >
                  {word === "best" ? (
                    <span className="about-outline-dark">{word}</span>
                  ) : (
                    word
                  )}
                </motion.span>
              ))}
            </h2>

            <div className="relative mt-24 flex flex-col items-center gap-8 lg:absolute lg:inset-y-0 lg:right-0 lg:mt-0 lg:w-1/2 lg:flex-row lg:items-stretch lg:justify-between lg:gap-3">
              {/* Empty bottle */}
              <motion.div
                initial={{ opacity: 0, x: 40 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                style={{ y: bottleY }}
                className="about-parallax flex w-[62%] max-w-[320px] items-center justify-center self-center lg:h-full lg:w-auto lg:max-w-none lg:flex-1 lg:self-stretch"
              >
                <div
                  className="about-float flex h-full w-full items-center justify-center"
                  style={floatStyle("8px", "8.5s", "0.4s")}
                >
                  <Image
                    src="/images/processed/empty-bottle.png"
                    alt="An empty clear glass Bucks Sauce bottle with a black cap"
                    width={1728}
                    height={2304}
                    sizes="(max-width: 1024px) 320px, 28vw"
                    draggable={false}
                    className="mx-auto h-auto w-full max-w-[320px] select-none object-contain lg:h-full lg:max-h-none lg:w-auto lg:max-w-full lg:scale-[1.24]"
                  />
                </div>
              </motion.div>

              {/* Free-from badges */}
              <motion.div
                initial={{ opacity: 0, x: 30 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{
                  duration: 0.65,
                  delay: 0.12,
                  ease: [0.22, 1, 0.36, 1],
                }}
                style={{ y: iconsY }}
                className="about-parallax z-10 grid w-full grid-cols-4 gap-1.5 self-center sm:gap-2 lg:grid h-full lg:w-[152px] lg:shrink-0 lg:grid-cols-1 lg:grid-rows-4 lg:gap-2.5"
              >
                {FREE_FROM.map((item) => (
                  <div
                    key={item.label}
                    className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-[#100B06] px-1.5 py-3 text-center lg:gap-2.5 lg:px-3 lg:py-4"
                  >
                    <img
                      src={item.src}
                      alt=""
                      aria-hidden="true"
                      draggable={false}
                      loading="lazy"
                      className="h-auto w-7 select-none object-contain [filter:brightness(0)] sm:w-8 lg:w-[60px]"
                    />
                    <p
                      className="uppercase leading-[1.05] tracking-[-0.02em]"
                      style={{
                        fontFamily: BODY_FONT,
                        fontSize: "clamp(0.55rem, 0.82vw, 0.98rem)",
                        fontWeight: 500,
                      }}
                    >
                      {item.label}
                    </p>
                  </div>
                ))}
              </motion.div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
