type MarqueeImage = {
  src: string;
  alt: string;
  width: number;
  height: number;
};

const IMAGES: MarqueeImage[] = [
  {
    src: "/images/store/marquee-02-bottles-peppers.webp",
    alt: "Three bottles of Bucks Sauce on a wooden table with red peppers",
    width: 1200,
    height: 900,
  },
  {
    src: "/images/store/marquee-03-award-bottles.webp",
    alt: "Two award-winning Bucks Sauce bottles with fresh habanero peppers",
    width: 1200,
    height: 900,
  },
  {
    src: "/images/store/marquee-04-award-bottle.webp",
    alt: "Bucks Sauce bottle with a Philadelphia Fire Award medal on a cutting board",
    width: 1400,
    height: 788,
  },
  {
    src: "/images/store/marquee-05-suzies.webp",
    alt: "Suzie's Hot Shoppe storefront displaying Bucks Sauce",
    width: 1400,
    height: 788,
  },
  {
    src: "/images/store/marquee-06-newtown-hardware.webp",
    alt: "Newtown Hardware storefront in Newtown, Pennsylvania",
    width: 1400,
    height: 788,
  },
  {
    src: "/images/store/marquee-07-bottle-display.webp",
    alt: "Bucks Sauce bottles arranged on a store display next to a price sign",
    width: 1400,
    height: 788,
  },
];

const CARD_CLASS =
  "w-[60vw] max-w-72 shrink-0 overflow-hidden rounded-[10px] border border-[#F5E4C7]/70 lg:w-[30.5556vw] lg:max-w-none";

function MarqueeGroup({ clone }: { clone: boolean }) {
  return (
    <div
      aria-hidden={clone || undefined}
      className={
        clone
          ? "store-marquee-clone flex shrink-0 items-start gap-2.5 pr-2.5"
          : "flex shrink-0 items-start gap-2.5 pr-2.5"
      }
    >
      {IMAGES.map((image) => (
        <div key={image.src} className={CARD_CLASS}>
          <img
            src={image.src}
            alt={clone ? "" : image.alt}
            width={image.width}
            height={image.height}
            draggable={false}
            loading="lazy"
            decoding="async"
            className="block h-auto w-full select-none object-contain"
          />
        </div>
      ))}
    </div>
  );
}

/**
 * Endless right-moving strip of stockist and product photography. Two
 * identical groups make the loop seamless; the duplicate group is hidden
 * from assistive tech and removed entirely for reduced-motion visitors,
 * who get a horizontally scrollable strip instead.
 */
export function StoreMarquee() {
  return (
    <section
      aria-label="Bucks Sauce store gallery"
      className="store-marquee-viewport relative z-30 mt-3.5 overflow-hidden select-none lg:mt-7"
    >
      <div className="store-marquee-track flex w-max items-start">
        <MarqueeGroup clone={false} />
        <MarqueeGroup clone />
      </div>
    </section>
  );
}
