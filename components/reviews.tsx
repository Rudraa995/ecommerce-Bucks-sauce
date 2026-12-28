const REVIEWS_TITLE = "REVIEWS".split("");

const DISPLAY_FONT = '"Peperoncino Sans Custom", "Anton", sans-serif';

export function Reviews() {
  return (
    <section
      id="reviews"
      aria-labelledby="reviews-heading"
      className="relative w-full overflow-x-clip bg-[#110B07] px-2.5 pb-24 text-[#F5E4C7] sm:px-4"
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
    </section>
  );
}
