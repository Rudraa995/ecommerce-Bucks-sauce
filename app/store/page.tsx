import type { Metadata } from "next";
import { SiteFooter } from "@/components/site-footer";
import { StoreHero } from "@/components/store-hero";
import { StoreLocations } from "@/components/store-locations";
import { StoreMarquee } from "@/components/store-marquee";
import { StoreRetailCta } from "@/components/store-retail-cta";

export const metadata: Metadata = {
  title: "Bucks Sauce - Where to Buy Bucks Sauce | PA & NJ Store Locator",
  description:
    "Find Bucks Sauce at local stores, farm markets, and specialty food shops in Pennsylvania and New Jersey. Check our store list and grab a bottle nearby.",
};

export default function StorePage() {
  return (
    <>
      <main
        id="main-content"
        className="store-body overflow-x-clip bg-[#100B06] text-[#F5E4C7]"
      >
        <StoreHero />
        <StoreMarquee />
        <StoreLocations />
        <StoreRetailCta />
      </main>
      <SiteFooter />
    </>
  );
}
