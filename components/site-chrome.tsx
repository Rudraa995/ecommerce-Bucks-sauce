"use client";

import { useCallback, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { MobileMenu } from "@/components/mobile-menu";
import { SiteHeader } from "@/components/site-header";
import { SiteIntro } from "@/components/site-intro";
import { IntroReadyProvider } from "@/components/intro-ready";

export function SiteChrome({ children }: { children: React.ReactNode }) {
  const [introDone, setIntroDone] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  const headerRef = useRef<HTMLElement>(null);
  const logoSlotRef = useRef<HTMLDivElement>(null);

  const handleIntroComplete = useCallback(() => setIntroDone(true), []);
  const openMenu = useCallback(() => setMenuOpen(true), []);
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  return (
    <>
      <SiteHeader
        headerRef={headerRef}
        logoSlotRef={logoSlotRef}
        revealed={introDone}
        menuOpen={menuOpen}
        onOpenMenu={openMenu}
      />

      <IntroReadyProvider value={introDone}>{children}</IntroReadyProvider>

      <MobileMenu open={menuOpen} onClose={closeMenu} />

      {!introDone && (
        <SiteIntro
          headerRef={headerRef}
          logoSlotRef={logoSlotRef}
          onComplete={handleIntroComplete}
          reducedMotion={Boolean(prefersReducedMotion)}
        />
      )}
    </>
  );
}
