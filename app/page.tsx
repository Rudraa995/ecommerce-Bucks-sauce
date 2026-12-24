import { ProductSlider } from "@/components/product-slider";
import { BrandStory } from "@/components/brand-story";
import { HeroHeading } from "@/components/hero-heading";
import { IngredientCards } from "@/components/ingredient-cards";

export default function HomePage() {
  return (
    <main
      id="main-content"
      className="-mt-0 pb-0 pt-0 sm:-mt-2 md:-mt-4 lg:-mt-6"
    >
      <div id="hero" className="px-4 sm:px-6 lg:px-10">
        <HeroHeading />
      </div>

      <ProductSlider />
      <BrandStory />
      <IngredientCards />
      <div className="flex justify-center -mt-6 pb-16">
        <img
          src="/images/processed/cross.png"
          alt=""
          aria-hidden="true"
          className="h-auto w-[clamp(120px,18vw,260px)]"
          style={{ clipPath: "inset(0 0 8% 0)" }}
        />
      </div>

      <section
        aria-label="Choose your weapon"
        className="flex flex-col items-center justify-center overflow-x-hidden bg-[#100B07] px-4 -mt-4 pb-20 text-center"
      >
        <h2
          className="font-[var(--font-anton)] uppercase leading-none text-[#F5E4C8]"
          style={{ fontSize: "11vw", lineHeight: 1 }}
        >
          Choose your
        </h2>
        <h2
          className="font-[var(--font-anton)] uppercase leading-none"
          style={{
            fontSize: "22vw",
            lineHeight: 1,
            color: "transparent",
            WebkitTextStroke: "2px #F5E4C8",
          }}
        >
          Weapon
        </h2>
      </section>
    </main>
  );
}
