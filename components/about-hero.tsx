"use client";



import { useRef, type CSSProperties } from "react";
import Image from "next/image";
import { motion, useScroll, useTransform } from "framer-motion";

const DISPLAY_FONT =
  '"Anton", var(--font-anton), Impact, "Arial Narrow", sans-serif';

function floatStyle(
  amp: string,
  dur: string,
  delay = "0s",
  rotA = "0deg",
  rotB = "0deg",
): CSSProperties {
  return {
    "--about-amp": amp,
    "--about-dur": dur,
    "--about-delay": delay,
    "--about-rot-a": rotA,
    "--about-rot-b": rotB,
  } as CSSProperties;
}

/**
 * About hero: oversized BUILDING / THE / FLAVOR lettering surrounded by a
 * continuously drifting cloud of smoke, floating kitchen props and blurred
 * produce. Every decorative layer also drifts upward on scroll at its own
 * speed, so the ingredients feel suspended in the same space as the type.
 */
export function AboutHero() {
  const sectionRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });

  const smokeY = useTransform(scrollYProgress, [0, 1], ["0vh", "-28vh"]);
  const smokeY2 = useTransform(scrollYProgress, [0, 1], ["0vh", "-48vh"]);
  const spatulaY = useTransform(scrollYProgress, [0, 1], ["0vh", "-34vh"]);
  const potY = useTransform(scrollYProgress, [0, 1], ["0vh", "-20vh"]);
  const pineappleY = useTransform(scrollYProgress, [0, 1], ["0vh", "-30vh"]);
  const onionY = useTransform(scrollYProgress, [0, 1], ["0vh", "-62vh"]);
  const pepperY = useTransform(scrollYProgress, [0, 1], ["0vh", "-44vh"]);
  const titleY = useTransform(scrollYProgress, [0, 1], ["0vh", "-10vh"]);

  const motionStyle = (y: typeof smokeY) => ({ y });

  return (
    <section
      ref={sectionRef}
      aria-labelledby="about-hero-heading"
      className="relative isolate -mt-0 w-full overflow-x-clip bg-[#100B06] px-4 pb-16 pt-0 text-[#F5E4C7] sm:px-6 sm:pb-20 md:-mt-[1vw] md:px-10 md:pb-[8vh] lg:pb-[9vh]"
    >
      {/* Base glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_50%_25%,rgba(245,228,199,0.075),transparent_58%)]"
      />

      {/* Drifting smoke clouds */}
      <motion.div
        aria-hidden="true"
        style={motionStyle(smokeY)}
        className="pointer-events-none absolute right-[-12vw] top-[8vh] -z-10 w-[72vw] opacity-[0.42] mix-blend-screen sm:w-[58vw] md:right-[2vw] md:top-[2vw] md:w-[44vw] about-parallax"
      >
        <div className="about-smoke about-smoke--one">
          <Image
            src="/images/processed/about-smoke.png"
            alt=""
            width={1025}
            height={1578}
            sizes="(max-width: 768px) 72vw, 44vw"
            draggable={false}
            className="h-auto w-full select-none"
          />
        </div>
      </motion.div>

      <motion.div
        aria-hidden="true"
        style={motionStyle(smokeY2)}
        className="pointer-events-none absolute left-[-18vw] top-[42vh] -z-10 w-[76vw] opacity-25 mix-blend-screen md:left-[8vw] md:top-[34vw] md:w-[42vw] about-parallax"
      >
        <div className="about-smoke about-smoke--two">
          <Image
            src="/images/processed/about-smoke.png"
            alt=""
            width={1025}
            height={1578}
            sizes="(max-width: 768px) 76vw, 42vw"
            draggable={false}
            className="h-auto w-full scale-x-[-1] select-none"
          />
        </div>
      </motion.div>

      {/* Blurred pineapple, upper-left behind the headline */}
      <motion.div
        aria-hidden="true"
        style={motionStyle(pineappleY)}
        className="pointer-events-none absolute left-[-14vw] top-[10vw] z-10 w-[42vw] sm:left-[-8vw] sm:top-[-1vw] sm:w-[32vw] md:left-[19vw] md:top-[-12vw] md:w-[19.5vw] about-parallax"
      >
        <div
          className="about-float"
          style={floatStyle("14px", "9s", "0.1s", "2deg", "-3deg")}
        >
          <img
            src="/images/about/hero-pineapple-blur.png"
            alt=""
            width={680}
            height={609}
            draggable={false}
            className="h-auto w-full select-none opacity-75"
          />
        </div>
      </motion.div>

      {/* Blurred onion, left edge */}
      <motion.div
        aria-hidden="true"
        style={motionStyle(onionY)}
        className="pointer-events-none absolute left-[-18vw] top-[66vw] z-10 w-[40vw] sm:left-[-12vw] sm:w-[30vw] md:left-[-5vw] md:top-[41vw] md:w-[17vw] about-parallax"
      >
        <div
          className="about-float"
          style={floatStyle("16px", "8.5s", "0.3s", "3deg", "-4deg")}
        >
          <img
            src="/images/shop/hero-onion-blur.png"
            alt=""
            draggable={false}
            className="h-auto w-full select-none"
          />
        </div>
      </motion.div>

      {/* Blurred habanero, right edge */}
      <motion.div
        aria-hidden="true"
        style={motionStyle(pepperY)}
        className="pointer-events-none absolute right-[-12vw] top-[52vw] z-10 w-[36vw] sm:w-[28vw] md:right-[-3vw] md:top-[31vw] md:w-[14vw] about-parallax"
      >
        <div
          className="about-float"
          style={floatStyle("18px", "7.5s", "0.9s", "-5deg", "4deg")}
        >
          <img
            src="/images/shop/hero-pepper-blur.png"
            alt=""
            draggable={false}
            className="h-auto w-full select-none"
          />
        </div>
      </motion.div>

      {/* Headline */}
      <motion.div
        style={motionStyle(titleY)}
        className="relative z-20 mx-auto flex w-full flex-col items-center text-center lg:max-w-[1440px] about-parallax"
      >
        <motion.p
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          className="about-outline-thin about-display text-[clamp(1rem,2.25vw,2.85rem)] leading-none tracking-[0.045em]"
          style={{ fontFamily: DISPLAY_FONT }}
        >
          It is not about cooking. It&apos;s about
        </motion.p>

        <div
          aria-hidden="true"
          className="mt-[1.2vw] w-full border-t border-dashed border-[#F5E4C7]/25"
        />

        <h1
          id="about-hero-heading"
          aria-label="Building the flavor"
          className="flex w-full flex-col items-center"
          style={{ fontFamily: DISPLAY_FONT }}
        >
          <span
            aria-hidden="true"
            className="block text-[clamp(3.5rem,15.5vw,19.5rem)] uppercase leading-[0.82] tracking-[-0.018em] text-[#F7E7CB]"
          >
            Building
          </span>

          <span
            aria-hidden="true"
            className="my-[0.7vw] w-full border-t border-dashed border-[#F5E4C7]/25"
          />

          <span
            aria-hidden="true"
            className="block text-[clamp(3.5rem,15.5vw,19.5rem)] uppercase leading-[0.82] tracking-[-0.018em] text-[#F7E7CB]"
          >
            The
          </span>

          <span
            aria-hidden="true"
            className="my-[0.7vw] w-full border-t border-dashed border-[#F5E4C7]/25"
          />

          <span
            aria-hidden="true"
            className="about-outline block text-[clamp(3.5rem,15.5vw,19.5rem)] uppercase leading-[0.82] tracking-[-0.018em]"
          >
            Flavor
          </span>

          <span
            aria-hidden="true"
            className="mt-[0.7vw] w-full border-t border-dashed border-[#F5E4C7]/25"
          />
        </h1>
      </motion.div>

      {/* Wooden spatula, floating over the headline */}
      <motion.div
        aria-hidden="true"
        style={motionStyle(spatulaY)}
        className="pointer-events-none absolute left-[3vw] top-[46vw] z-30 w-[40vw] sm:left-[7vw] sm:w-[34vw] md:left-[24vw] md:top-[16vw] md:w-[18vw] about-parallax"
      >
        <div
          className="about-float"
          style={floatStyle("18px", "7s", "0.2s", "-5deg", "2deg")}
        >
          <Image
            src="/images/processed/about-spatula.png"
            alt=""
            width={1997}
            height={1459}
            sizes="(max-width: 768px) 40vw, 18vw"
            draggable={false}
            className="h-auto w-full select-none drop-shadow-[0_28px_25px_rgba(0,0,0,0.5)]"
          />
        </div>
      </motion.div>

      {/* Bubbling pot, floating right */}
      <motion.div
        aria-hidden="true"
        style={motionStyle(potY)}
        className="pointer-events-none absolute right-[-3vw] top-[48vw] z-30 w-[42vw] sm:right-[1vw] sm:w-[34vw] md:right-[11vw] md:top-[12vw] md:w-[15.5vw] about-parallax"
      >
        <div
          className="about-float"
          style={floatStyle("14px", "6.5s", "0.7s", "2.5deg", "-2.5deg")}
        >
          <Image
            src="/images/processed/about-pot.png"
            alt=""
            width={1108}
            height={1570}
            sizes="(max-width: 768px) 42vw, 16vw"
            draggable={false}
            className="h-auto w-full select-none drop-shadow-[0_30px_35px_rgba(0,0,0,0.55)]"
          />
        </div>
      </motion.div>
    </section>
  );
}
