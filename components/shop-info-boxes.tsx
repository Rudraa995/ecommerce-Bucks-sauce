const DISPLAY_FONT =
  '"Peperoncino Sans Custom", var(--font-anton), "Anton", sans-serif';

const INFO_ITEMS = [
  { icon: "/images/shop/no-hfc.svg", alt: "no hfc", label: "No\nHFC" },
  {
    icon: "/images/shop/gluten-free.svg",
    alt: "gluten-free",
    label: "Gluten\nFree",
  },
  {
    icon: "/images/shop/no-additives.svg",
    alt: "no-additives",
    label: "No\nAdditives",
  },
  {
    icon: "/images/shop/no-seed-oils.svg",
    alt: "no-seed-oils",
    label: "No\nSeed Oils",
  },
];

const titleClass = "uppercase text-[#F5E4C7] leading-[1.5]";

export function ShopInfoBoxes() {
  return (
    <section
      aria-label="Just real food"
      className="w-full px-[5px] pt-2.5 lg:px-2.5"
    >
      <div className="grid w-full grid-cols-1 gap-2.5 lg:grid-cols-3">
        {/* Just real food */}
        <div className="shop-body relative flex flex-col gap-6 rounded-xl border border-[#F5E4C7] p-5">
          <h3
            className={titleClass}
            style={{
              fontFamily: DISPLAY_FONT,
              fontSize: "clamp(24px, 2.083vw, 40px)",
            }}
          >
            Just real food
          </h3>
          <p className="text-base leading-6 text-[#F5E4C7]">
            Nothing to Google — just real peppers, pineapple, vinegar, garlic,
            and spices. Made from scratch in small batches, not in a factory.
            And a little Bucks County attitude.
          </p>
        </div>

        {/* Badges */}
        <div className="shop-body relative flex items-start justify-between gap-1 rounded-xl border border-[#F5E4C7] px-2 py-8 lg:px-10">
          {INFO_ITEMS.map((item) => (
            <div
              key={item.label}
              className="flex h-full w-20 flex-col items-center gap-5"
            >
              <div className="h-auto w-[60px] shrink-0">
                <img
                  src={item.icon}
                  alt={item.alt}
                  width={60}
                  height={60}
                  className="h-auto w-full"
                />
              </div>
              <p className="w-full whitespace-pre-line text-center text-[14px] font-medium uppercase leading-none tracking-[-0.025em] text-[#F5E4C7] lg:text-[18.65px]">
                {item.label}
              </p>
            </div>
          ))}
        </div>

        {/* Pairs with */}
        <div className="shop-body relative flex flex-col justify-between gap-6 rounded-xl border border-[#F5E4C7] p-5">
          <h3
            className={titleClass}
            style={{
              fontFamily: DISPLAY_FONT,
              fontSize: "clamp(24px, 2.083vw, 40px)",
            }}
          >
            Pairs with
          </h3>
          <p className="text-base leading-6 text-[#F5E4C7]">
            Wings, baby back ribs, pulled pork, BBQ chicken, pork chops,
            salmon, burgers, roasted vegetables, tacos, pizza — and anything
            that needs more flavor.
          </p>
        </div>
      </div>
    </section>
  );
}
