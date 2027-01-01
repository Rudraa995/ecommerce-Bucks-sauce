import type { Metadata } from "next";
import { ShopHero } from "@/components/shop-hero";
import { WeaponCards } from "@/components/choose-weapon";
import { ShopInfoBoxes } from "@/components/shop-info-boxes";
import { BuildPack } from "@/components/build-pack";
import { ShopChef } from "@/components/shop-chef";
import { ShopHeart } from "@/components/shop-heart";
import { ShopTrackBucks } from "@/components/shop-track-bucks";
import { SiteFooter } from "@/components/site-footer";

export const metadata: Metadata = {
  title: "Shop — Bucks Sauce",
  description:
    "Shop small-batch Bucks Sauce. Real ingredients, no shortcuts. Build your 3-pack and save ₹50.",
};

export default function ShopPage() {
  return (
    <>
      <main id="main-content" className="bg-[#100B06]">
        <ShopHero />

        {/* Product grid — same 4 cards as the homepage "Choose your weapon" */}
        <section
          aria-label="Shop sauce flavors"
          className="w-full px-[5px] lg:px-2.5"
        >
          <WeaponCards />
        </section>

        {/* Three info boxes */}
        <ShopInfoBoxes />

        {/* Build your 3-pack */}
        <BuildPack />

        {/* Meet the chef in action */}
        <ShopChef />

        {/* Heart ring + big copy + How it started */}
        <ShopHeart />

        {/* Track down some bucks — store finder */}
        <ShopTrackBucks />
      </main>
      <SiteFooter />
    </>
  );
}
