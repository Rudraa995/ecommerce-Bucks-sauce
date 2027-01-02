"use client";


import { useEffect, useRef, type CSSProperties } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";

gsap.registerPlugin(ScrollTrigger, MotionPathPlugin);

const REASONS = [
  {
    number: "01",
    title: "Small batches",
    copy: "Small runs. No conveyor belts, just slow simmering, constant taste checks, and Doug hovering like it owes him money.",
  },
  {
    number: "02",
    title: "Real Ingredients",
    copy: "Real fruit. Fresh peppers. No powders. No syrups. No shortcuts. Fruit gets chopped, peppers get sliced, spices get blended by hand.",
  },
  {
    number: "03",
    title: "Oh, This?",
    copy: "Philly Hot Sauce Fest 2026 — “Best Sauce on a Philly Cheesesteak” (2nd Place). Not bad for our first event.",
  },
];

const DISPLAY_FONT = '"Peperoncino Sans Custom", "Anton", sans-serif';
const BODY_FONT = 'var(--font-inter-tight), "Inter", sans-serif';

function GarlicMascot({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <div className={className} style={style}>
      <div className="relative h-auto w-full">
        <img
          src="/images/processed/cg4-garlic-cutout.png"
          alt=""
          aria-hidden="true"
          className="h-auto w-full select-none object-contain"
        />
        <svg
          viewBox="0 0 200 191"
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          <g transform="rotate(7 128 102)">
            <ellipse cx="108" cy="94" rx="16" ry="21" fill="#fff" stroke="#111" strokeWidth="6.5" />
            <ellipse cx="143" cy="91" rx="16" ry="21" fill="#fff" stroke="#111" strokeWidth="6.5" />
            <circle cx="112" cy="98" r="5" fill="#111" />
            <circle cx="147" cy="95" r="5" fill="#111" />
            <path d="M98 69 Q108 62 119 68" fill="none" stroke="#111" strokeWidth="5.5" strokeLinecap="round" />
            <path d="M134 65 Q145 59 156 66" fill="none" stroke="#111" strokeWidth="5.5" strokeLinecap="round" />
            <path d="M104 125 Q124 144 147 121" fill="none" stroke="#111" strokeWidth="6" strokeLinecap="round" />
          </g>
        </svg>
      </div>
    </div>
  );
}

function ReasonContent({ reason, mobile = false }: { reason: (typeof REASONS)[number]; mobile?: boolean }) {
  const numberSize = mobile ? "clamp(120px, 30vw, 190px)" : "300px";
  const titleSize = mobile ? "clamp(22px, 5.4vw, 30px)" : "36px";
  const copySize = mobile ? "clamp(17px, 4.4vw, 28px)" : "40px";
  const gap = mobile ? "clamp(22px, 5.6vw, 48px)" : "60px";

  return (
    <div
      className="flex flex-col items-center justify-start"
      style={{ width: "100%", gap }}
    >
      <div
        data-reason-number
        className="text-center uppercase"
        style={{
          fontFamily: DISPLAY_FONT,
          fontSize: numberSize,
          lineHeight: 0.85,
          letterSpacing: "-0.02em",
          color: "transparent",
          WebkitTextStroke: mobile ? "1.2px #F5E4C7" : "2px #F5E4C7",
        }}
      >
        <span className="inline-flex justify-center">
          {reason.number.split("").map((digit, index) => (
            <span key={index} data-reason-digit className="inline-block w-[1ch] text-center">
              {digit}
            </span>
          ))}
        </span>
      </div>

      <div
        data-reason-title
        className="relative flex items-center justify-center whitespace-nowrap rounded-[10px] bg-[#F5E4C7] text-center"
        style={{
          gap: mobile ? 14 : 20,
          padding: mobile ? "14px 18px" : "24px",
        }}
      >
        <span
          className="shrink-0 rounded-full bg-[#110B07]"
          style={{ width: mobile ? 8 : 12, height: mobile ? 8 : 12 }}
        />
        <h3
          className="uppercase text-[#110B07]"
          style={{
            fontFamily: DISPLAY_FONT,
            fontSize: titleSize,
            lineHeight: 1,
            fontWeight: 400,
            letterSpacing: "-0.02em",
          }}
        >
          {reason.title}
        </h3>
        <span
          className="shrink-0 rounded-full bg-[#110B07]"
          style={{ width: mobile ? 8 : 12, height: mobile ? 8 : 12 }}
        />
      </div>

      <p
        data-reason-copy
        className="w-full text-center text-[#F5E4C7]"
        style={{
          fontFamily: BODY_FONT,
          fontSize: copySize,
          lineHeight: 1.1,
          letterSpacing: "-0.02em",
          fontWeight: 400,
        }}
      >
        {reason.copy}
      </p>
    </div>
  );
}

export function WhyReasons() {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const circleRef = useRef<HTMLDivElement>(null);
  const dashRef = useRef<SVGGElement>(null);
  const garlicRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stage = stageRef.current;
    const dash = dashRef.current;
    const garlic = garlicRef.current;
    if (!stage) return;

    const mm = gsap.matchMedia();

    mm.add("(min-width: 1024px)", () => {
      const path = stage.querySelector<SVGPathElement>("#why-reasons-path");
      const reasons = gsap.utils.toArray<HTMLElement>("[data-reason]", stage);
      if (!path || reasons.length === 0) return;

      // The circle path lives inside a 1000×1000 stage that is scaled 8×, so its
      // visual radius is 499 × 8 = 3992px.
      const radius = 3992;
      const circumference = 2 * Math.PI * radius;
      const step = (0.7 * window.innerWidth) / circumference;
      const totalArc = step * (reasons.length - 1);

      reasons.forEach((el, index) => {
        const start = index * step;
        gsap.set(el, {
          scale: 0.125,
          transformOrigin: "50% 15%",
          motionPath: {
            path,
            align: path,
            alignOrigin: [0.5, 0.225],
            autoRotate: 180,
            start,
            end: start,
          },
        });
      });

      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: stage,
          start: () => `top-=${window.innerHeight * 0.225} top`,
          end: () => `+=${window.innerHeight * 2}`,
          pin: true,
          scrub: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
      });

      reasons.forEach((el, index) => {
        const start = index * step;
        tl.to(
          el,
          {
            motionPath: {
              path,
              align: path,
              alignOrigin: [0.5, 0.225],
              autoRotate: 180,
              start,
              end: start - totalArc,
            },
          },
          0,
        );
      });

      if (dash) {
        tl.to(dash, { rotation: 720, svgOrigin: "500 500" }, 0);
      }

      if (garlic) {
        tl.to(
          garlic,
          {
            y: () => Math.min(120, window.innerHeight * 0.12),
            rotation: 5,
          },
          0,
        );
      }
    });

    return () => mm.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      aria-label="Why Bucks Sauce"
      className="relative w-full overflow-hidden bg-[#110B07] lg:pt-[22.5vh]"
    >
      {/* Desktop: pinned circle scroll */}
      <div
        ref={stageRef}
        className="relative hidden h-[75vh] min-h-[620px] w-full overflow-x-clip lg:block"
        style={{ touchAction: "pan-y" }}
      >
        <div
          ref={garlicRef}
          aria-hidden="true"
          className="pointer-events-none absolute z-20 will-change-transform"
          style={{
            right: "30%",
            top: "-6vh",
            width: "clamp(170px, 12.5vw, 240px)",
          }}
        >
          <GarlicMascot className="w-full" />
        </div>

        <div
          ref={circleRef}
          className="pointer-events-none absolute top-0"
          style={{
            left: "calc(50% - 500px)",
            width: 1000,
            height: 1000,
            transform: "scale(8)",
            transformOrigin: "top center",
          }}
        >
          <svg
            width="1000"
            height="1000"
            viewBox="0 0 1000 1000"
            fill="none"
            aria-hidden="true"
            className="absolute inset-0"
          >
            <defs>
              <path
                id="why-reasons-path"
                d="M 500,1 A 499,499 0 1,1 500,999 A 499,499 0 1,1 500,1"
                fill="none"
              />
            </defs>
            <g ref={dashRef}>
              <circle
                opacity="0.3"
                cx="500"
                cy="500"
                r="499.06"
                stroke="#F5E4C7"
                strokeWidth="0.138512"
                strokeDasharray="0.42 1.52"
              />
              <circle
                opacity="0.3"
                cx="500"
                cy="500"
                r="499.13"
                transform="rotate(0.15 500 500)"
                stroke="#F5E4C7"
                strokeWidth="1.38512"
                strokeDasharray="0.28 1.66"
              />
            </g>
          </svg>

          {REASONS.map((reason, index) => (
            <div
              key={reason.number}
              data-reason={index}
              className="absolute left-0 top-0 flex flex-col items-center justify-start"
              style={{
                width: "clamp(560px, 41.5vw, 790px)",
                transform: "scale(0.125)",
                transformOrigin: "center center",
                willChange: "transform",
              }}
            >
              <ReasonContent reason={reason} />
            </div>
          ))}
        </div>
      </div>

      {/* Mobile: simple stacked cards */}
      <div className="flex flex-col items-center gap-24 px-5 py-20 lg:hidden">
        {REASONS.map((reason) => (
          <div
            key={reason.number}
            className="relative flex w-full max-w-[540px] flex-col items-center"
          >
            <GarlicMascot
              className="pointer-events-none absolute right-0 top-2 z-10 w-[clamp(90px,24vw,150px)]"
              style={{ transform: "translateY(10px)" }}
            />
            <ReasonContent reason={reason} mobile />
          </div>
        ))}
      </div>
    </section>
  );
}
