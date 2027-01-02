"use client";


export function WhyBucksSauce() {
  return (
    <section
      aria-labelledby="why-bucks-sauce-heading"
      className="bg-[#110B07] px-4 pt-48 pb-16 text-center sm:px-6 lg:px-10"
    >
      <div className="mx-auto w-full">
        <svg
          viewBox="0 0 2000 360"
          className="mx-auto h-auto w-full"
          role="img"
          aria-labelledby="why-bucks-sauce-heading"
        >
          <defs>
            <path
              id="why-bucks-sauce-curve"
              d="M 20,320 Q 1000,150 1980,320"
              fill="transparent"
            />
          </defs>
          <text
            id="why-bucks-sauce-heading"
            style={{
              fontFamily: '"Peperoncino Sans Custom", "Anton", sans-serif',
              fill: "#f5e4c7",
              textTransform: "uppercase",
              letterSpacing: "0.02em",
              fontSize: "200px",
              fontWeight: 400,
            }}
          >
            <textPath
              href="#why-bucks-sauce-curve"
              startOffset="50%"
              textAnchor="middle"
              textLength="1850"
              lengthAdjust="spacingAndGlyphs"
            >
              WHY BUCKS SAUCE
            </textPath>
          </text>
        </svg>

        <div className="relative mx-auto mt-32 w-fit">
          <div
            className="text-center uppercase"
            style={{
              fontFamily: "var(--font-inter), Inter, sans-serif",
              fontSize: "24px",
              fontWeight: 500,
              lineHeight: "32px",
              letterSpacing: "-0.03em",
              textTransform: "uppercase",
              textAlign: "center",
            }}
          >
            <p style={{ color: "#BD8B3E", fontWeight: 500 }}>We make small-batch BBQ</p>
            <p style={{ color: "#BD8B3E", fontWeight: 500 }}>sauce because big-batch</p>
            <p style={{ color: "#BD8B3E", fontWeight: 500 }}>tastes like sadness. We&apos;re</p>
            <p style={{ color: "#FFFFFF", fontWeight: 700 }}>ending boring BBQ.</p>
          </div>
        </div>
      </div>
    </section>
  );
}