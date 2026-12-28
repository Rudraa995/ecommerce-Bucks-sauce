import type { Metadata } from "next";
import { SiteFooter } from "@/components/site-footer";
import { WholesaleCopy, WholesaleHero } from "@/components/wholesale-hero";

export const metadata: Metadata = {
  title: "Wholesale — Bucks Sauce",
  description:
    "Got shelves? Stock Bucks Sauce. Chef-crafted flavors, real ingredients, and a bottle people come back for.",
};

export default function WholesalePage() {
  return (
    <>
      <main id="main-content" className="bg-[#100B06]">
        <WholesaleHero />
        <WholesaleCopy />
      </main>
      <SiteFooter />
    </>
  );
}
