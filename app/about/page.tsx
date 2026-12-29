import type { Metadata } from "next";
import { AboutHero } from "@/components/about-hero";
import { AboutStory } from "@/components/about-story";
import { AboutValues } from "@/components/about-values";
import { SiteFooter } from "@/components/site-footer";

export const metadata: Metadata = {
  title: "Bucks Sauce - Our Story | Chef-Made BBQ Sauce | Bucks Sauce",
  description:
    "It is not about cooking. It's about building the flavor. Meet Chef Doug and the small-batch story behind Bucks Sauce.",
};

export default function AboutPage() {
  return (
    <>
      <main
        id="main-content"
        className="overflow-x-clip bg-[#100B06] text-[#F5E4C7]"
      >
        <AboutHero />
        <AboutStory />
        <AboutValues />
      </main>
      <SiteFooter />
    </>
  );
}
