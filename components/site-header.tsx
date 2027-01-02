"use client";



import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { Menu, ShoppingBasket } from "lucide-react";
import { AccountChip } from "@/components/account-chip";
import { BrandLogo } from "@/components/brand-logo";
import { TopMarquee } from "@/components/top-marquee";
import VariableProximity from "@/components/VariableProximity";
import { useCart } from "@/components/cart-provider";
import { cn } from "@/lib/utils";

export const NAV_LINKS = [
  { label: "Shop", href: "/shop" },
  { label: "Products", href: "/products" },
  { label: "Wholesale", href: "/wholesale" },
  { label: "About", href: "/about" },
  { label: "Store", href: "/store" },
  { label: "Contact", href: "/contact" },
] as const;

type SiteHeaderProps = {
  headerRef: React.RefObject<HTMLElement | null>;
  logoSlotRef: React.RefObject<HTMLDivElement | null>;
  revealed: boolean;
  menuOpen: boolean;
  onOpenMenu: () => void;
};

const navLinkClass =
  "nav-link relative inline-flex items-center px-2 py-1 font-display text-[clamp(1.2rem,2.1vw,2.55rem)] uppercase leading-none tracking-[0.045em] transition-transform duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-mustard lg:px-3";

const compactIconButtonClass =
  "relative inline-flex h-10 w-10 items-center justify-center rounded-[10px] border border-cream/70 text-cream transition-transform duration-200 hover:scale-105 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-mustard motion-reduce:transition-none sm:h-11 sm:w-11";

function NavLabel({ label }: { label: string }) {
  return (
    <>
      {label.split("").map((ch, i) => (
        <span
          key={i}
          aria-hidden="true"
          className="nav-letter"
          style={{
            transitionDelay: `${i * 30}ms`,
            animationDelay: `${i * 30}ms`,
          }}
        >
          {ch === " " ? "\u00A0" : ch}
        </span>
      ))}
    </>
  );
}

function TwoLineMenuIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path
        d="M4.5 8.5h15M4.5 15.5h15"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Antler mark shown in the compact header once the page is scrolled. */
function CompactLogo({ shown }: { shown: boolean }) {
  return (
    <span aria-hidden="true" className="inline-flex overflow-hidden">
      <span
        className={cn(
          "inline-flex items-center justify-center transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
          shown ? "translate-y-0" : "translate-y-full",
        )}
      >
        <Image
          src="/images/processed/bucks-antlers-logo-cutout.png"
          alt=""
          width={1100}
          height={624}
          sizes="(max-width: 640px) 92px, (max-width: 1024px) 112px, 124px"
          priority
          draggable={false}
          className="h-auto w-[92px] select-none object-contain sm:w-[112px] lg:w-[124px]"
        />
      </span>
    </span>
  );
}

export function SiteHeader({
  headerRef,
  logoSlotRef,
  revealed,
  menuOpen,
  onOpenMenu,
}: SiteHeaderProps) {
  const [compact, setCompact] = useState(false);
  const pathname = usePathname();
  const [hash, setHash] = useState("");
  const { totalQuantity, openCart } = useCart();

  useEffect(() => {
    const update = () => setHash(window.location.hash);
    update();
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);

  const isActive = (href: string) => {
    if (href.startsWith("/")) return pathname === href;
    if (pathname !== "/") return false;
    return hash === href;
  };

  // The moment the page is scrolled (even a little), the full navbar + marquee
  // give way to the compact bar. Scrolling back to the top restores the full
  // transparent header. Because the full header only ever shows at the top,
  // its nav can never sit on top of body copy. No layout shift: the compact
  // bar is layered over the same sticky header box.
  useEffect(() => {
    if (!revealed) {
      setCompact(false);
      return;
    }

    let frame = 0;

    const evaluate = () => {
      frame = 0;
      setCompact(window.scrollY > 16);
    };

    // Refresh or deep link with the page already scrolled down.
    evaluate();

    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(evaluate);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [revealed]);

  return (
    <header
      ref={headerRef}
      className={cn(
        "site-header pointer-events-none sticky top-0 z-40 w-full",
        revealed ? "opacity-100" : "opacity-0 motion-reduce:opacity-100",
      )}
      inert={!revealed}
    >
      {/* Full header: marquee + logo + desktop nav / mobile cart + menu */}
      <div
        data-full-header
        className={cn(
          "transition-[transform,opacity] duration-300 ease-out motion-reduce:transition-none",
          compact ? "-translate-y-3 opacity-0" : "translate-y-0 opacity-100",
          revealed && !compact ? "pointer-events-auto" : "pointer-events-none",
        )}
        inert={!revealed || compact}
      >
        <TopMarquee />

        <div className="flex h-[100px] w-full items-center justify-between px-4 sm:h-[108px] sm:px-6 md:h-[10vw] md:items-start md:pt-5 lg:px-10 lg:pt-6">
          {/* Logo, top-left */}
          <Link
            href="/"
            aria-label="Bucks Sauce — home"
            className="-ml-2 inline-flex shrink-0 items-center rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-mustard sm:-ml-3 lg:-ml-5"
          >
            <div
              ref={logoSlotRef}
              className={cn(
                "header-logo-slot inline-flex items-center",
                revealed ? "opacity-100" : "opacity-0 motion-reduce:opacity-100",
              )}
            >
              <BrandLogo variant="header" />
            </div>
          </Link>

          {/* Desktop navbar, top-right */}
          <nav
            aria-label="Primary"
            className="hidden items-center gap-1 md:-mt-1 md:flex lg:-mt-2 lg:gap-2 xl:gap-3"
          >
            {NAV_LINKS.map((link) => {
              const active = isActive(link.href);
              const className = cn(
                navLinkClass,
                active ? "is-active text-[#857A66]" : "text-[#F5E3C6]",
              );
              return link.href.startsWith("/") ? (
                <Link
                  key={link.href}
                  href={link.href}
                  className={className}
                  aria-label={link.label}
                >
                  <NavLabel label={link.label} />
                </Link>
              ) : (
                <a
                  key={link.href}
                  href={link.href}
                  className={className}
                  aria-label={link.label}
                >
                  <NavLabel label={link.label} />
                </a>
              );
            })}

            <button
              type="button"
              onClick={openCart}
              className={cn(
                navLinkClass,
                "ml-1",
                "text-[#F5E3C6]",
              )}
              aria-label={`Cart, ${totalQuantity} items`}
            >
              <NavLabel label={`Cart (${totalQuantity})`} />
            </button>

            <AccountChip variant="full" className="ml-1" />
          </nav>

          {/* Mobile nav, top-right */}
          <div className="flex items-center gap-2 md:hidden">
            <button
              type="button"
              onClick={openCart}
              aria-label={`Cart, ${totalQuantity} items`}
              className="inline-flex items-center px-2 py-1 font-display text-[1.18rem] uppercase leading-none tracking-[0.05em] text-cream transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-mustard"
            >
              <VariableProximity label={`Cart (${totalQuantity})`} />
            </button>
            <AccountChip variant="compact" />

            <button
              type="button"
              onClick={onOpenMenu}
              aria-label="Open menu"
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-cream/20 text-cream transition-transform duration-200 hover:scale-105 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-mustard"
            >
              <Menu className="h-5 w-5" strokeWidth={2.3} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Compact header shown while scrolling down */}
      <div
        data-compact-header
        className={cn(
          "absolute inset-x-0 top-0 transition-[transform,opacity] duration-300 ease-out motion-reduce:transition-none",
          revealed && compact
            ? "translate-y-0 opacity-100"
            : "-translate-y-3 opacity-0",
          revealed && compact ? "pointer-events-auto" : "pointer-events-none",
        )}
        inert={!revealed || !compact}
      >
        <div className="flex h-16 items-center justify-between px-4 sm:h-[72px] sm:px-6 lg:px-10">
          {/* Antler mark, top-left: slides up from below when the compact bar takes over on scroll */}
          <Link
            href="/"
            aria-label="Bucks Sauce — home"
            className="-ml-2 inline-flex shrink-0 items-center justify-center rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-mustard sm:-ml-3 lg:-ml-5"
          >
            <CompactLogo shown={revealed && compact} />
          </Link>

          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <Link
              href="/shop"
              className="shop-btn inline-flex h-10 items-center justify-center rounded-[10px] bg-cream px-4 font-display text-[1.05rem] uppercase leading-none tracking-[0.07em] text-ember transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-mustard motion-reduce:transition-none sm:h-11 sm:px-6 sm:text-[1.15rem]"
            >
              <VariableProximity label="Get Sauce" />
            </Link>

            <button
              type="button"
              onClick={openCart}
              aria-label={`Cart, ${totalQuantity} items`}
              className={compactIconButtonClass}
            >
              <ShoppingBasket
                className="h-5 w-5 sm:h-[22px] sm:w-[22px]"
                strokeWidth={2.1}
                aria-hidden="true"
              />
            </button>

            <AccountChip variant="compact" />

            <button
              type="button"
              onClick={onOpenMenu}
              aria-label="Open menu"
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              className={compactIconButtonClass}
            >
              <TwoLineMenuIcon className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
