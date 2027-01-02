"use client";


import { useEffect, useRef, useState } from "react";

const REVIEWS_TITLE = "REVIEWS".split("");

const DISPLAY_FONT = '"Peperoncino Sans Custom", "Anton", sans-serif';

const REVIEW_VIDEOS = [
  {
    handle: "@barrybites1",
    src: "/videos/Video-1040.mp4",
    href: "https://www.instagram.com/reel/Da5LIyNx_bI/",
  },
  {
    handle: "@laurynclare_",
    src: "/videos/Video-57799.mp4",
    href: "https://www.instagram.com/reel/DYAPVhmOn-k/",
  },
  {
    handle: "@cool_bobb_bbq",
    src: "/videos/Video-27063.mp4",
    href: "https://www.instagram.com/reel/Dgl_zvQBXyk/",
  },
  {
    handle: "@whereismarcus__",
    src: "/videos/Video-52888.mp4",
    href: "https://www.instagram.com/reel/DgbWtQCxeZy/",
  },
  {
    handle: "@munchies_with_melly",
    src: "/videos/Video-55597.mp4",
    href: "https://www.instagram.com/reel/DgG_VVoOos6/",
  },
];

function Dot() {
  return <span className="h-3 w-3 shrink-0 rounded-full bg-[#110B07]" />;
}

function ReviewCard({
  handle,
  src,
  href,
  active,
}: {
  handle: string;
  src: string;
  href: string;
  active: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    if (active) {
      el.muted = true;
      el.play().catch(() => {});
    } else {
      el.pause();
    }
  }, [active]);

  return (
    <div
      className="flex w-[76vw] shrink-0 flex-col sm:w-[46vw] lg:w-[calc((100vw-40px)/3)]"
      data-review-card
    >
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        draggable={false}
        aria-label={`Watch ${handle} on Instagram`}
        className="group flex cursor-pointer flex-col gap-2 lg:gap-0"
      >
        <div className="relative flex h-16 w-full items-center justify-between rounded-xl bg-[#F5E4C7] px-6 transition-colors duration-200 group-hover:bg-[#FFF1D6] lg:h-20 lg:px-7">
          <Dot />
          <p
            className="truncate px-4 uppercase text-[#110B07]"
            style={{
              fontFamily: DISPLAY_FONT,
              fontSize: "clamp(22px, 1.7vw, 32px)",
              lineHeight: 1,
              fontWeight: 400,
              letterSpacing: "-0.01em",
            }}
          >
            {handle}
          </p>
          <Dot />
        </div>

        <div className="relative aspect-[11/14] w-full overflow-hidden rounded-xl bg-[#1A130D]">
          <video
            ref={videoRef}
            src={active ? src : undefined}
            muted
            loop
            playsInline
            preload="none"
            aria-label={handle}
            className="pointer-events-none absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        </div>
      </a>
    </div>
  );
}

export function Reviews() {
  const sectionRef = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting);
      },
      { rootMargin: "300px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="reviews"
      aria-labelledby="reviews-heading"
      className="relative w-full overflow-x-clip bg-[#110B07] px-2.5 pb-0 text-[#F5E4C7]"
    >
      <div className="flex h-[30vh] items-end justify-center md:h-[45vh] lg:h-[60vh] xl:h-[75vh]">
        <h2
          id="reviews-heading"
          aria-label="REVIEWS"
          className="pointer-events-none select-none text-center uppercase"
        >
          <span
            aria-hidden="true"
            className="inline-block whitespace-nowrap uppercase"
            style={{
              fontFamily: DISPLAY_FONT,
              fontSize: "min(30.4vw, calc((100vw - 20px) / 3.16))",
              lineHeight: 0.8,
              fontWeight: 400,
              letterSpacing: "-0.005em",
              color: "#110B07",
              WebkitTextStroke: "2px #F5E4C7",
            }}
          >
            {REVIEWS_TITLE.map((letter, index) => (
              <span key={index} className="inline-block">
                {letter}
              </span>
            ))}
          </span>
        </h2>
      </div>

      {/* Continuously scrolling reel strip */}
      <div className="reviews-marquee relative mt-6 w-full select-none overflow-hidden">
        <div className="reviews-marquee-track flex w-max">
          {[0, 1].map((copy) => (
            <div
              key={copy}
              aria-hidden={copy === 1}
              className="flex shrink-0 gap-2.5 pr-2.5"
            >
              {REVIEW_VIDEOS.map((review) => (
                <ReviewCard key={review.handle} {...review} active={inView} />
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
