"use client";



import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";

const DISPLAY_FONT =
  '"Anton", var(--font-anton), Impact, "Arial Narrow", sans-serif';
const BODY_FONT =
  'var(--font-inter-tight), "Inter Tight", ui-sans-serif, system-ui, sans-serif';

type StoryCardProps = {
  id: string;
  label: string;
  children: React.ReactNode;
};

function StoryCard({ id, label, children }: StoryCardProps) {
  return (
    <div className="relative mx-auto w-full max-w-[620px] lg:mx-0">
      {/* Cream title plate */}
      <div className="relative z-10 -rotate-[1.7deg] rounded-[12px] border-2 border-[#100B06] bg-[#F5E3C6] px-10 py-5 text-center text-[#100B06] shadow-[0_12px_0_rgba(0,0,0,0.28)] sm:px-14">
        <span
          aria-hidden="true"
          className="absolute left-5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 rounded-full bg-[#100B06] sm:left-7 sm:h-4 sm:w-4"
        />
        <h2
          id={id}
          className="uppercase leading-none tracking-[0.02em]"
          style={{
            fontFamily: DISPLAY_FONT,
            fontSize: "clamp(2rem, 3.6vw, 4.15rem)",
          }}
        >
          {label}
        </h2>
        <span
          aria-hidden="true"
          className="absolute right-5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 rounded-full bg-[#100B06] sm:right-7 sm:h-4 sm:w-4"
        />
      </div>

      {/* Dark bordered copy card */}
      <div className="relative -mt-3 rotate-[0.7deg] rounded-[12px] border border-[#F5E4C7]/80 bg-[#100B06] px-6 py-9 text-center shadow-[0_30px_70px_rgba(0,0,0,0.55)] sm:px-11 sm:py-12">
        <div
          className="mx-auto max-w-[52ch] text-[#F5E4C7]"
          style={{
            fontFamily: BODY_FONT,
            fontSize: "clamp(1.18rem, 1.82vw, 2.18rem)",
            lineHeight: 1.09,
            letterSpacing: "-0.022em",
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}

/**
 * The middle of the About page. A single bottle travels horizontally behind
 * the Superpower card, slips behind the chef photograph and re-emerges on the
 * right, all driven by one scroll progress value across the shared section.
 */
export function AboutStory() {
  const journeyRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: journeyRef,
    offset: ["start 0.85", "end 0.92"],
  });

  const bottleX = useTransform(
    scrollYProgress,
    [0, 0.28, 0.55, 0.8, 1],
    ["-12vw", "-11vw", "2vw", "15vw", "21vw"],
  );
  const bottleY = useTransform(
    scrollYProgress,
    [0, 0.3, 0.6, 0.82, 1],
    ["6vh", "1vh", "4vh", "8vh", "9vh"],
  );
  const bottleRotate = useTransform(
    scrollYProgress,
    [0, 0.25, 0.5, 0.75, 1],
    [-5, -3, 1, 5, 7],
  );
  const bottleScale = useTransform(
    scrollYProgress,
    [0, 0.25, 0.5, 0.75, 1],
    [1, 1.03, 1.08, 1.12, 1.14],
  );

  return (
    <div
      ref={journeyRef}
      className="relative isolate bg-[#100B06] text-[#F5E4C7]"
    >
      {/* Sticky travel layer — sits behind every card and photo. Hidden below
          desktop and when reduced motion is requested, via CSS only so the
          markup stays identical between server and client. */}
      <div
        aria-hidden="true"
        className="about-bottle-layer pointer-events-none absolute inset-0 z-0"
      >
        <div className="sticky top-0 flex h-screen items-center justify-center overflow-hidden">
          <motion.div
            style={{
              x: bottleX,
              y: bottleY,
              rotate: bottleRotate,
              scale: bottleScale,
            }}
            className="relative w-[clamp(132px,14.5vw,290px)] will-change-transform"
          >
            {/* Soft halo so the bottle reads against the dark background */}
            <div className="absolute inset-x-[6%] bottom-[4%] top-[18%] rounded-full bg-[#F5E4C7]/10 blur-3xl" />
            <img
              src="/images/processed/habanero-bottle-cutout.png"
              alt=""
              draggable={false}
              className="relative h-auto w-full select-none object-contain drop-shadow-[0_35px_45px_rgba(0,0,0,0.7)]"
            />
          </motion.div>
        </div>
      </div>

      {/* Decorative blurred produce behind the cards */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
      >
        <div className="about-float absolute left-[-12vw] top-[14vh] w-[34vw] opacity-70 sm:w-[25vw] lg:left-[-6vw] lg:w-[18vw]" style={{ "--about-amp": "16px", "--about-dur": "8s" } as React.CSSProperties}>
          <img
            src="/images/shop/hero-onion-blur.png"
            alt=""
            draggable={false}
            className="h-auto w-full select-none"
          />
        </div>
        <div className="about-float absolute right-[-8vw] top-[8vh] w-[30vw] opacity-65 sm:w-[22vw] lg:right-[-3vw] lg:top-[5vh] lg:w-[14vw]" style={{ "--about-amp": "18px", "--about-dur": "7s", "--about-delay": "0.6s" } as React.CSSProperties}>
          <img
            src="/images/shop/hero-pepper-blur.png"
            alt=""
            draggable={false}
            className="h-auto w-full select-none"
          />
        </div>
        <div className="about-float absolute bottom-[12vh] left-[-10vw] w-[36vw] opacity-60 sm:w-[26vw] lg:left-[-5vw] lg:w-[19vw]" style={{ "--about-amp": "14px", "--about-dur": "9s", "--about-delay": "0.2s" } as React.CSSProperties}>
          <img
            src="/images/shop/hero-pepper-blur.png"
            alt=""
            draggable={false}
            className="h-auto w-full -scale-x-100 select-none"
          />
        </div>
      </div>

      {/* Superpower */}
      <section
        aria-labelledby="superpower-heading"
        className="relative z-10 w-full px-4 sm:px-6 lg:px-[5vw]"
      >
        <div className="mx-auto grid w-full max-w-[1920px] grid-cols-1 items-center gap-8 pt-12 lg:min-h-[96vh] lg:grid-cols-[42vw_minmax(0,37vw)] lg:gap-[2vw] lg:pt-4">
          {/* Reserved runway for the sticky bottle on desktop */}
          <div aria-hidden="true" className="hidden lg:block lg:h-[88vh]">
            <div className="about-bottle-static h-full items-center justify-start pl-[8vw]">
              <img
                src="/images/processed/habanero-bottle-cutout.png"
                alt=""
                className="h-auto w-[55%] max-w-[300px] object-contain drop-shadow-[0_35px_45px_rgba(0,0,0,0.7)]"
              />
            </div>
          </div>

          <div className="flex w-full justify-center lg:justify-start">
            <StoryCard id="superpower-heading" label="Superpower">
              <p>
                After 20+ years in kitchens, building great BBQ sauce isn&apos;t
                guesswork. We hear ingredients the way musicians hear chords —
                sweet, heat, acid, depth. If something&apos;s out of tune, we
                fix it. That&apos;s how harmony ends up in every bottle.
              </p>
            </StoryCard>
          </div>
        </div>
      </section>

      {/* Chef photo + sticky Meet Chef Doug card */}
      <section
        aria-labelledby="meet-chef-heading"
        className="relative z-10 mt-16 w-full px-4 sm:px-6 lg:mt-[8vh] lg:px-[5vw]"
      >
        <div className="mx-auto w-full max-w-[1920px]">
          {/* Photo lives in its own opaque layer so the bottle passes behind it */}
          <div className="relative z-10 ml-0 h-[54vh] w-full overflow-hidden rounded-[12px] bg-[#1b130d] sm:h-[62vh] lg:ml-[2vw] lg:h-[86vh] lg:w-[56vw]">
            <img
              src="/images/about/chef-doug.jpg"
              alt="Chef Doug in the kitchen, looking down at a burger he is preparing"
              draggable={false}
              loading="lazy"
              className="h-full w-full select-none object-cover object-[50%_38%]"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#100B06]/65 via-transparent to-[#100B06]/15"
            />
            <div
              aria-hidden="true"
              className="absolute inset-3 rounded-[8px] border border-dashed border-[#F5E4C7]/25 sm:inset-5"
            />
          </div>

          {/* Column keeps the card sticky while the photo scrolls behind it */}
          <div className="relative z-20 -mt-14 w-full px-2 sm:px-8 lg:ml-[9vw] lg:mt-[-24vh] lg:min-h-[95vh] lg:w-[min(36vw,680px)] lg:px-0">
            <div className="lg:sticky lg:top-[12vh]">
              <StoryCard id="meet-chef-heading" label="Meet Chef Doug">
                <p>
                  Doug first made the BBQ sauce at work — from scratch — and the
                  reaction was immediate. Guests loved it. Chefs raved. That
                  raised a bigger question: why didn&apos;t anything on the
                  shelf taste like this? He tried them all. None measured up.
                  So he went back to the stove. For the next year, he tested,
                  tweaked, and refined — dialing in the balance of real fruit,
                  heat, and acidity until it locked in. That&apos;s Bucks Sauce
                  — small-batch BBQ sauce built by a chef, not a factory.
                </p>
              </StoryCard>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
