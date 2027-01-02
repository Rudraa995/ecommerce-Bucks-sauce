"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowUpRight,
  Flame,
  Menu,
  Plus,
  Search,
  ShoppingBasket,
  X,
} from "lucide-react";
import { MobileMenu } from "@/components/mobile-menu";
import { useCart } from "@/components/cart-provider";
import type { StorefrontProduct } from "@/lib/storefront-products";

const DISPLAY_FONT = 'var(--font-bebas), "Bebas Neue", Impact, sans-serif';
const BODY_FONT = 'var(--font-dm-sans), system-ui, sans-serif';

type SearchFieldProps = {
  id: string;
  value: string;
  onChange: (value: string) => void;
  className?: string;
};

function SearchField({ id, value, onChange, className = "" }: SearchFieldProps) {
  return (
    <div className={`relative ${className}`}>
      <Search
        className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#F5E4C8]/55"
        strokeWidth={2.2}
        aria-hidden="true"
      />
      <input
        id={id}
        type="text"
        role="searchbox"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") onChange("");
        }}
        placeholder="Search flavours, heat..."
        aria-label="Search products"
        autoComplete="off"
        className="h-11 w-full rounded-full border border-[#F5E4C8]/20 bg-[#F5E4C8]/[0.06] pl-11 pr-10 text-[15px] text-[#F5E4C8] outline-none transition-colors duration-200 placeholder:text-[#F5E4C8]/40 focus:border-[#E3A018] focus:bg-[#F5E4C8]/10"
        style={{ fontFamily: BODY_FONT }}
      />
      {value.length > 0 && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-[#F5E4C8]/60 transition-colors hover:bg-[#F5E4C8]/10 hover:text-[#F5E4C8] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E3A018]"
        >
          <X className="h-4 w-4" strokeWidth={2.3} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

export function ProductsBrowser({
  initialProducts,
}: {
  initialProducts: StorefrontProduct[];
}) {
  const [query, setQuery] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [products, setProducts] = useState<StorefrontProduct[]>(initialProducts);
  const { addItem, openCart, totalQuantity } = useCart();
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    let active = true;
    const loadProducts = async () => {
      try {
        const res = await fetch("/api/products", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as { products?: StorefrontProduct[] };
        if (active && Array.isArray(data.products)) {
          setProducts(data.products);
        }
      } catch {
        // Keep the server-rendered products if the refresh fails.
      }
    };
    loadProducts();
    const onFocus = () => {
      loadProducts();
    };
    window.addEventListener("focus", onFocus);
    return () => {
      active = false;
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  const normalizedQuery = query.trim().toLowerCase();

  const filtered = useMemo(() => {
    if (!normalizedQuery) return products;
    return products.filter((product) =>
      [
        product.name,
        product.tagline,
        product.shortDescription,
        product.description,
        product.ingredients,
        product.heatLabel,
        ...product.labels,
      ].some((value) => value.toLowerCase().includes(normalizedQuery)),
    );
  }, [normalizedQuery, products]);

  const handleAddToCart = (product: StorefrontProduct) => {
    addItem(
      {
        id: product.id,
        name: product.name,
        image: product.mainImage || product.images[0] || "/images/processed/jar-peach-chipotle-cutout.png",
        price: product.price,
      },
      1,
    );
    openCart();
  };

  return (
    <div className="min-h-screen bg-[#100B06] text-[#F5E4C8]">
      {/* Products page navbar: logo, search and cart */}
      <header className="sticky top-0 z-40 border-b border-[#F5E4C8]/10 bg-[#100B06]/95 backdrop-blur-md">
        <div className="mx-auto flex h-[68px] max-w-[1600px] items-center gap-3 px-4 sm:px-6 lg:h-[76px] lg:px-10">
          <Link
            href="/"
            aria-label="Bucks Sauce – home"
            className="inline-flex shrink-0 items-center rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E3A018]"
          >
            <Image
              src="/images/processed/bucks-antlers-logo-cutout.png"
              alt="Bucks Sauce"
              width={1100}
              height={624}
              priority
              sizes="(max-width: 640px) 96px, 120px"
              className="h-auto w-[96px] select-none object-contain sm:w-[112px] lg:w-[124px]"
            />
          </Link>

          <div className="hidden flex-1 items-center justify-center px-4 md:flex">
            <SearchField
              id="products-search-desktop"
              value={query}
              onChange={setQuery}
              className="w-full max-w-[440px]"
            />
          </div>

          <div className="ml-auto flex items-center gap-2 md:ml-0">
            <Link
              href="/shop"
              className="hidden h-11 items-center rounded-full px-4 font-display text-[1.15rem] uppercase leading-none tracking-[0.07em] text-[#F5E4C8] transition-colors hover:text-[#E3A018] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E3A018] lg:inline-flex"
              style={{ fontFamily: DISPLAY_FONT }}
            >
              Shop
            </Link>
            <button
              type="button"
              onClick={openCart}
              aria-label={`Open cart, ${totalQuantity} items`}
              className="relative inline-flex h-11 w-11 items-center justify-center rounded-[10px] border border-[#F5E4C8]/60 bg-transparent text-[#F5E4C8] transition-colors duration-200 hover:bg-[#F5E4C8] hover:text-[#100B06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E3A018]"
            >
              <ShoppingBasket className="h-5 w-5" strokeWidth={2.1} aria-hidden="true" />
              {totalQuantity > 0 && (
                <span
                  className="absolute -right-1.5 -top-1.5 flex h-[20px] min-w-[20px] items-center justify-center rounded-full bg-[#E3A018] px-1 text-[11px] font-bold leading-none text-[#100B06]"
                  style={{ fontFamily: BODY_FONT }}
                >
                  {totalQuantity}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              className="inline-flex h-11 w-11 items-center justify-center rounded-[10px] border border-[#F5E4C8]/60 bg-transparent text-[#F5E4C8] transition-colors duration-200 hover:bg-[#F5E4C8] hover:text-[#100B06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E3A018] md:hidden"
            >
              <Menu className="h-5 w-5" strokeWidth={2.3} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Mobile search row */}
        <div className="px-4 pb-3 sm:px-6 md:hidden">
          <SearchField
            id="products-search-mobile"
            value={query}
            onChange={setQuery}
            className="w-full"
          />
        </div>
      </header>

      <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} />

      {/* Product grid */}
      <section
        aria-label="Products"
        className="mx-auto max-w-[1600px] px-4 pb-20 pt-8 sm:px-6 lg:px-10 lg:pb-28 lg:pt-12"
      >
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <h2
            className="font-display text-[clamp(2rem,4vw,3rem)] uppercase leading-none tracking-[0.02em] text-[#F5E4C8]"
            style={{ fontFamily: DISPLAY_FONT, fontWeight: 400 }}
          >
            {normalizedQuery ? "Search Results" : "All Flavours"}
          </h2>
          <p
            className="text-[12px] uppercase tracking-[0.18em] text-[#F5E4C8]/50"
            style={{ fontFamily: BODY_FONT }}
            aria-live="polite"
          >
            {filtered.length} {filtered.length === 1 ? "product" : "products"}
            {normalizedQuery ? ` for "${query.trim()}"` : ""}
          </p>
        </div>

        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-[14px] border border-dashed border-[#F5E4C8]/20 bg-[#18110A] px-6 py-16 text-center sm:py-20">
            <span className="flex h-14 w-14 items-center justify-center rounded-full border border-[#F5E4C8]/20 bg-[#F5E4C8]/5 text-[#E3A018]">
              <Search className="h-6 w-6" strokeWidth={2.1} aria-hidden="true" />
            </span>
            <h3
              className="mt-5 font-display text-[2rem] uppercase leading-none tracking-[0.03em] text-[#F5E4C8]"
              style={{ fontFamily: DISPLAY_FONT }}
            >
              No sauce matches &ldquo;{query.trim()}&rdquo;
            </h3>
            <p className="mt-3 max-w-[420px] text-sm leading-relaxed text-[#F5E4C8]/60">
              Try a flavour name like peach, pineapple, habanero or cherry, or
              clear the search to see every bottle.
            </p>
            <button
              type="button"
              onClick={() => setQuery("")}
              className="mt-6 inline-flex h-11 items-center justify-center rounded-[8px] bg-[#F5E4C8] px-6 font-display text-[1.05rem] uppercase tracking-[0.07em] text-[#100B06] transition-colors hover:bg-[#E3A018] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E3A018]"
              style={{ fontFamily: DISPLAY_FONT }}
            >
              Clear Search
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:gap-6 xl:grid-cols-4">
            {filtered.map((product, index) => (
              <motion.article
                key={product.id}
                initial={
                  reduceMotion ? false : { opacity: 0, y: 22 }
                }
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: reduceMotion ? 0 : 0.5,
                  delay: reduceMotion ? 0 : index * 0.07,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="group flex h-full flex-col overflow-hidden rounded-[14px] border border-[#F5E4C8]/12 bg-[#18110A] transition-[border-color,transform] duration-300 hover:-translate-y-1 hover:border-[#F5E4C8]/35 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
              >
                {/* Bottle photo on the flavour colour panel */}
                <div
                  className="relative aspect-[4/5] overflow-hidden p-3 sm:p-3.5"
                  style={{ backgroundColor: product.accent }}
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-3 z-[1] rounded-[10px] border border-dashed border-[#F5E4C8]/35 sm:inset-3.5"
                  />
                  <Image
                    src="/images/processed/bucks-antlers-logo-cutout.png"
                    alt=""
                    aria-hidden="true"
                    width={1100}
                    height={624}
                    sizes="180px"
                    className="pointer-events-none absolute right-3 top-3 z-0 w-[36%] opacity-20"
                  />
                  <span
                    className="absolute left-4 top-4 z-20 inline-flex items-center gap-1.5 rounded-full bg-[#100B06]/80 px-3 py-1.5 text-[10.5px] font-medium uppercase tracking-[0.14em] text-[#F5E4C8] backdrop-blur-sm"
                    style={{ fontFamily: BODY_FONT }}
                  >
                    <Flame className="h-3 w-3 text-[#E3A018]" aria-hidden="true" />
                    {product.heatLabel}
                  </span>
                  <Image
                    src={product.mainImage || product.images[0] || "/images/processed/jar-peach-chipotle-cutout.png"}
                    alt={`${product.name} sauce bottle`}
                    width={459}
                    height={1100}
                    unoptimized
                    sizes="(max-width: 640px) 80vw, (max-width: 1280px) 40vw, 22vw"
                    className="absolute bottom-[8%] left-1/2 z-10 h-[76%] w-auto max-w-[74%] -translate-x-1/2 object-contain drop-shadow-[0_22px_26px_rgba(0,0,0,0.4)] transition-transform duration-500 ease-out group-hover:scale-[1.06] motion-reduce:transition-none"
                  />
                </div>

                {/* Name, price and actions */}
                <div className="flex flex-1 flex-col gap-2.5 p-5">
                  <h3
                    className="min-h-[1.9em] font-display text-[1.7rem] uppercase leading-[0.95] tracking-[0.025em] text-[#F5E4C8] xl:text-[1.8rem]"
                    style={{ fontFamily: DISPLAY_FONT, fontWeight: 400 }}
                  >
                    {product.name}
                  </h3>
                  <p
                    className="line-clamp-2 min-h-[3.25em] text-[13.5px] leading-relaxed text-[#F5E4C8]/60"
                    style={{ fontFamily: BODY_FONT }}
                  >
                    {product.tagline}
                  </p>

                  <div className="mt-1 flex items-baseline justify-between gap-2 border-t border-dashed border-[#F5E4C8]/15 pt-3">
                    <span className="flex items-baseline gap-2">
                      <span
                        className="font-display text-[1.9rem] leading-none text-[#F5E4C8]"
                        style={{ fontFamily: DISPLAY_FONT, fontWeight: 400 }}
                      >
                        ₹{product.price.toFixed(2)}
                      </span>
                      {product.compareAtPrice && product.compareAtPrice > product.price ? (
                        <span
                          className="text-[12px] text-[#F5E4C8]/40 line-through"
                          style={{ fontFamily: BODY_FONT }}
                        >
                          ₹{product.compareAtPrice.toFixed(2)}
                        </span>
                      ) : null}
                    </span>
                    <span
                      className="text-[10.5px] uppercase tracking-[0.16em] text-[#F5E4C8]/45"
                      style={{ fontFamily: BODY_FONT }}
                    >
                      {product.bottleSize || "16 oz bottle"}
                    </span>
                  </div>

                  <div className="mt-auto flex flex-col gap-2 pt-2">
                    <Link
                      href={`/shop/${product.slug}`}
                      className="inline-flex h-11 w-full items-center justify-between rounded-[8px] border border-[#F5E4C8]/55 px-4 font-display text-[1.05rem] uppercase leading-none tracking-[0.07em] text-[#F5E4C8] transition-colors duration-200 hover:border-[#F5E4C8] hover:bg-[#F5E4C8]/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E3A018]"
                      style={{ fontFamily: DISPLAY_FONT }}
                    >
                      View Details
                      <ArrowUpRight className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleAddToCart(product)}
                      className="inline-flex h-11 w-full items-center justify-between rounded-[8px] bg-[#F5E4C8] px-4 font-display text-[1.05rem] uppercase leading-none tracking-[0.07em] text-[#100B06] transition-[background-color,transform] duration-200 hover:-translate-y-0.5 hover:bg-[#E3A018] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E3A018] active:translate-y-0 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
                      style={{ fontFamily: DISPLAY_FONT }}
                    >
                      Add to Cart
                      <Plus className="h-4 w-4" strokeWidth={2.4} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
