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
    </main>
  );
}
