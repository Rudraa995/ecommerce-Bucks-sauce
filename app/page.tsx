import Image from "next/image";
import { ProductSlider } from "@/components/product-slider";
import { BrandStory } from "@/components/brand-story";
import { HeroHeading } from "@/components/hero-heading";
import { IngredientCards } from "@/components/ingredient-cards";
import { ChooseWeapon } from "@/components/choose-weapon";
import { BuildPack } from "@/components/build-pack";
import { WhyBucksSauce } from "@/components/why-bucks-sauce";
import { WhyReasons } from "@/components/why-reasons";
import { Reviews } from "@/components/reviews";
import { SiteFooter } from "@/components/site-footer";

export default function HomePage() {
  return (
    <>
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
        <Image
          src="/images/processed/cross.png"
          alt=""
          aria-hidden="true"
          width={2240}
          height={1842}
          sizes="(max-width: 768px) 180px, 260px"
          className="h-auto w-[clamp(120px,18vw,260px)]"
          style={{ clipPath: "inset(0 0 8% 0)" }}
        />
      </div>

      <ChooseWeapon />
      <BuildPack />
      <WhyBucksSauce />
      <WhyReasons />
        <Reviews />
      </main>
      <SiteFooter />
    </>
  );
}
