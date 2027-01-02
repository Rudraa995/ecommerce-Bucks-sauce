"use client";


import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useReducedMotion } from "framer-motion";
import { MobileMenu } from "@/components/mobile-menu";
import { SiteHeader } from "@/components/site-header";
import { SiteIntro } from "@/components/site-intro";
import { IntroReadyProvider } from "@/components/intro-ready";
import { CartProvider } from "@/components/cart-provider";
import { CartDrawer } from "@/components/cart-drawer";
import { AuthProvider } from "@/components/auth-provider";

const INTRO_STORAGE_KEY = "bucks-intro-seen";

export function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const isProductDetail = /^\/shop\/[^/]+/.test(pathname);
  const isProductsPage = pathname === "/products";
  const isCheckout = pathname === "/checkout" || pathname.startsWith("/checkout/");
  const isAuthRoute =
    pathname === "/login" ||
    pathname === "/signup" ||
    pathname.startsWith("/login/") ||
    pathname.startsWith("/signup/");
  const isAdminRoute = pathname === "/admin" || pathname.startsWith("/admin/");
  const hideSiteChrome = isCheckout || isAuthRoute || isAdminRoute;
  const [introDone, setIntroDone] = useState(!isHome);
  const [menuOpen, setMenuOpen] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  const headerRef = useRef<HTMLElement>(null);
  const logoSlotRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isHome) {
      setIntroDone(true);
      return;
    }
    try {
      if (window.sessionStorage.getItem(INTRO_STORAGE_KEY) === "1") {
        setIntroDone(true);
      }
    } catch {
      // sessionStorage may be unavailable in restricted contexts.
    }
  }, [isHome]);

  const handleIntroComplete = useCallback(() => {
    setIntroDone(true);
    try {
      window.sessionStorage.setItem(INTRO_STORAGE_KEY, "1");
    } catch {
      // Ignore storage errors.
    }
  }, []);
  const openMenu = useCallback(() => setMenuOpen(true), []);
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  return (
    <AuthProvider>
      <CartProvider>
        {!isProductDetail && !isProductsPage && !hideSiteChrome && (
          <SiteHeader
            headerRef={headerRef}
            logoSlotRef={logoSlotRef}
            revealed={introDone}
            menuOpen={menuOpen}
            onOpenMenu={openMenu}
          />
        )}

        <IntroReadyProvider value={introDone}>{children}</IntroReadyProvider>

        {!hideSiteChrome && <MobileMenu open={menuOpen} onClose={closeMenu} />}
        {!hideSiteChrome && <CartDrawer />}

        {!introDone && (
          <SiteIntro
            headerRef={headerRef}
            logoSlotRef={logoSlotRef}
            onComplete={handleIntroComplete}
            reducedMotion={Boolean(prefersReducedMotion)}
          />
        )}
      </CartProvider>
    </AuthProvider>
  );
}
