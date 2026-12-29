import { ChooseWeapon } from "@/components/choose-weapon";

const DISPLAY_FONT =
  '"Anton", var(--font-anton), Impact, "Arial Narrow", sans-serif';
const BODY_FONT =
  'var(--font-inter-tight), "Inter Tight", ui-sans-serif, system-ui, sans-serif';

const VALUE_TILES = [
  {
    src: "/images/about/value-real.png",
    alt: "Two Bucks Sauce bottles with a Philadelphia Fire Award medal",
    label: "Award-Winning",
    className:
      "sm:col-span-2 sm:h-[420px] lg:col-span-2 lg:row-span-2 lg:h-auto",
    imgClass: "object-[50%_48%]",
  },
  {
    src: "/images/about/value-award.png",
    alt: "Rows of fresh Bucks Sauce bottles on the bottling table",
    label: "Small-Batch",
    className: "",
    imgClass: "object-center",
  },
  {
    src: "/images/about/value-batch.jpg",
    alt: "A bottle of Bucks Sauce held up beside a fresh pineapple",
    label: "Made by Hand",
    className: "",
    imgClass: "object-center",
  },
  {
    src: "/images/about/value-hand.png",
    alt: "A glazed rib held up by hand",
    label: "Flavor First",
    className: "lg:col-span-2",
    imgClass: "object-center",
  },
  {
    src: "/images/about/value-flavor.jpg",
    alt: "Bucks Sauce drizzled over burgers, ribs, chicken and shrimp",
    label: "Put On Anything",
    className: "lg:col-span-4",
    imgClass: "object-[50%_58%]",
  },
] as const;

const FREE_FROM = [
  { src: "/images/processed/about-value-3.png", label: "No HFC" },
  { src: "/images/processed/about-value-2.png", label: "Gluten Free" },
  { src: "/images/processed/about-value-1.png", label: "No Additives" },
  { src: "/images/processed/about-value-4.png", label: "No Seed Oils" },
] as const;

export function AboutValues() {
  return (
    <>
      {/* Real ingredients */}
      <section
        aria-labelledby="real-ingredients-heading"
        className="relative overflow-x-clip bg-[#100B06] px-4 py-24 text-[#F5E4C7] sm:px-6 lg:px-[5vw] lg:py-36"
      >
        <div className="mx-auto grid w-full max-w-[1700px] grid-cols-1 items-center gap-12 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-[6vw]">
          <div className="relative mx-auto w-full max-w-[720px]">
            <div className="relative aspect-square overflow-hidden rounded-[12px] bg-[#1b130d]">
              <img
                src="/images/about/about-kitchen.png"
                alt="A pan of dark BBQ sauce simmering beside fresh chillies, garlic and pineapple"
                loading="lazy"
                draggable={false}
                className="h-full w-full select-none object-cover transition-transform duration-700 ease-out hover:scale-[1.03] motion-reduce:transition-none"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-4 rounded-[8px] border border-dashed border-[#F5E4C7]/35 sm:inset-6"
              />
            </div>

            <div className="about-float absolute -bottom-6 right-2 -rotate-[4deg] rounded-[10px] border-2 border-[#100B06] bg-[#F5E3C6] px-6 py-3 text-[#100B06] shadow-[0_12px_0_rgba(0,0,0,0.28)] sm:right-6 sm:px-9 sm:py-4">
              <p
                className="uppercase leading-none tracking-[0.03em]"
                style={{
                  fontFamily: DISPLAY_FONT,
                  fontSize: "clamp(1.35rem, 2.3vw, 2.5rem)",
                }}
              >
                Fresh. Real. Loud.
              </p>
            </div>
          </div>

          <div>
            <p
              className="text-[clamp(0.8rem,0.95vw,1rem)] uppercase tracking-[0.24em] text-[#F5E4C7]/55"
              style={{ fontFamily: BODY_FONT }}
            >
              No shortcuts. No filler.
            </p>
            <h2
              id="real-ingredients-heading"
              className="mt-5 uppercase leading-[0.88] tracking-[-0.02em]"
              style={{
                fontFamily: DISPLAY_FONT,
                fontSize: "clamp(2.6rem, 4.9vw, 6rem)",
              }}
            >
              Real Ingredients.
              <br />
              <span className="about-outline">No Junk.</span>
            </h2>
            <p
              className="mt-8 max-w-[46ch] leading-[1.16] tracking-[-0.02em] text-[#F5E4C7]/90"
              style={{
                fontFamily: BODY_FONT,
                fontSize: "clamp(1.15rem, 1.7vw, 1.85rem)",
              }}
            >
              Doug builds every batch around real fruit, real heat, and
              ingredients you can actually pronounce. No high-fructose corn
              syrup. No additives. No seed oils. Just flavor that pulls its
              weight.
            </p>
          </div>
        </div>
      </section>

      {/* Values photo mosaic */}
      <section
        aria-label="What makes Bucks Sauce different"
        className="relative bg-[#100B06] px-4 pb-24 text-[#F5E4C7] sm:px-6 lg:px-[5vw] lg:pb-32"
      >
        <div className="mx-auto w-full max-w-[1700px]">
          <div className="mx-auto mb-12 max-w-[1150px] text-center lg:mb-16">
            <p
              className="text-[clamp(0.8rem,0.95vw,1rem)] uppercase tracking-[0.24em] text-[#F5E4C7]/55"
              style={{ fontFamily: BODY_FONT }}
            >
              Built by hand, not by the lab
            </p>
            <h2
              className="mt-4 uppercase leading-[0.88] tracking-[-0.02em]"
              style={{
                fontFamily: DISPLAY_FONT,
                fontSize: "clamp(3.2rem, 7.6vw, 9.8rem)",
              }}
            >
              Small batch.
              <br />
              <span className="about-outline">Big mouth.</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:auto-rows-[300px] lg:gap-4">
            {VALUE_TILES.map((tile) => (
              <article
                key={tile.label}
                className={`group relative min-h-[280px] overflow-hidden rounded-[12px] bg-[#1b130d] ${tile.className}`}
              >
                <img
                  src={tile.src}
                  alt={tile.alt}
                  loading="lazy"
                  draggable={false}
                  className={`h-full w-full select-none object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100 ${tile.imgClass}`}
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#100B06]/85 via-[#100B06]/5 to-transparent"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-3 rounded-[8px] border border-dashed border-[#F5E4C7]/25"
                />
                <h3
                  className="absolute bottom-5 left-5 right-5 uppercase leading-none text-[#F5E4C7] drop-shadow-[0_3px_10px_rgba(0,0,0,0.7)] sm:bottom-7 sm:left-7"
                  style={{
                    fontFamily: DISPLAY_FONT,
                    fontSize: "clamp(1.8rem, 2.9vw, 3rem)",
                  }}
                >
                  {tile.label}
                </h3>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* The best sauce ever */}
      <section
        aria-labelledby="best-sauce-heading"
        className="relative overflow-x-clip bg-[#100B06] px-4 py-20 text-center text-[#F5E4C7] sm:px-6 lg:py-32"
      >
        <div
          aria-hidden="true"
          className="about-float pointer-events-none absolute left-[-14vw] top-[20%] w-[38vw] opacity-60 sm:w-[26vw] lg:left-[-4vw] lg:w-[16vw]"
          style={{ "--about-amp": "18px", "--about-dur": "8s" } as React.CSSProperties}
        >
          <img
            src="/images/processed/peach-whole-cutout.png"
            alt=""
            draggable={false}
            className="h-auto w-full select-none blur-[3px]"
          />
        </div>
        <div
          aria-hidden="true"
          className="about-float pointer-events-none absolute right-[-14vw] top-[8%] w-[36vw] opacity-60 sm:w-[24vw] lg:right-[-4vw] lg:w-[15vw]"
          style={{ "--about-amp": "16px", "--about-dur": "7s", "--about-delay": "0.5s" } as React.CSSProperties}
        >
          <img
            src="/images/shop/hero-pepper-blur.png"
            alt=""
            draggable={false}
            className="h-auto w-full select-none"
          />
        </div>

        <div className="relative z-10 mx-auto max-w-[1280px]">
          <p
            className="mx-auto max-w-[24ch] leading-[1.08] tracking-[-0.02em] sm:max-w-[32ch]"
            style={{
              fontFamily: BODY_FONT,
              fontSize: "clamp(1.3rem, 2.3vw, 2.7rem)",
            }}
          >
            Doug tried every sauce on the market (official review: &ldquo;they
            all sucked&rdquo;). So he locked himself in the lab (a.k.a. his
            kitchen) like the RZA crafting beats. Fresh ingredients, real heat,
            a little cooking chemistry, and flavor that raised hell — and the
            bar.
          </p>
          <p
            className="mx-auto mt-8 max-w-[40ch] leading-[1.15] tracking-[-0.02em] text-[#F5E4C7]/75"
            style={{
              fontFamily: BODY_FONT,
              fontSize: "clamp(1.1rem, 1.65vw, 1.85rem)",
            }}
          >
            Batch after batch, tweak after tweak, Doug finally created what he
            confidently calls:
          </p>

          <h2
            id="best-sauce-heading"
            className="mt-12 uppercase leading-[0.92] tracking-[-0.025em] lg:mt-16"
            style={{
              fontFamily: DISPLAY_FONT,
              fontSize: "clamp(4rem, 13vw, 15.5rem)",
            }}
          >
            <span className="block">The</span>
            <span className="about-outline block">Best</span>
            <span className="block">Sauce Ever.</span>
          </h2>
        </div>
      </section>

      {/* Free-from icons */}
      <section
        aria-label="What we leave out"
        className="relative bg-[#100B06] px-4 pb-24 text-[#F5E4C7] sm:px-6 lg:px-[5vw] lg:pb-32"
      >
        <div className="mx-auto grid w-full max-w-[1500px] grid-cols-2 gap-x-4 gap-y-12 lg:grid-cols-4 lg:gap-10">
          {FREE_FROM.map((item) => (
            <div
              key={item.label}
              className="group flex flex-col items-center text-center"
            >
              <img
                src={item.src}
                alt=""
                aria-hidden="true"
                loading="lazy"
                draggable={false}
                className="h-auto w-[clamp(110px,12vw,190px)] select-none object-contain transition-transform duration-500 ease-out group-hover:-translate-y-1.5 group-hover:rotate-[-3deg] motion-reduce:transition-none"
              />
              <p
                className="mt-4 uppercase leading-none tracking-[0.06em] text-[#F5E4C7]"
                style={{
                  fontFamily: DISPLAY_FONT,
                  fontSize: "clamp(1.3rem, 2.1vw, 2.25rem)",
                }}
              >
                {item.label}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Reuse the shop product grid */}
      <ChooseWeapon />
    </>
  );
}
