import type { Metadata } from "next";
import { SiteFooter } from "@/components/site-footer";
import { WholesaleCopy, WholesaleHero } from "@/components/wholesale-hero";
import { WholesaleNiche } from "@/components/wholesale-niche";
import { Reviews } from "@/components/reviews";
import { SignUpSection } from "@/components/sign-up-section";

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
        <WholesaleNiche />
        <Reviews />
        <SignUpSection />
      </main>
      <SiteFooter />
    </>
  );
}
