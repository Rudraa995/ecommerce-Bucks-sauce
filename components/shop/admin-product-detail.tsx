"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  Flame,
  Menu,
  Minus,
  Plus,
  ShoppingBasket,
} from "lucide-react";
import { MobileMenu } from "@/components/mobile-menu";
import { useCart } from "@/components/cart-provider";
import { SiteFooter } from "@/components/site-footer";
import type { StorefrontProduct } from "@/lib/storefront-products";

const DISPLAY_FONT = 'var(--font-bebas), "Bebas Neue", Impact, sans-serif';
const BODY_FONT = 'var(--font-dm-sans), system-ui, sans-serif';

function formatPrice(value: number) {
  return `\u20B9${value.toFixed(2)}`;
}

export function AdminProductDetail({
  product,
}: {
  product: StorefrontProduct;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [imageIndex, setImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const { addItem, openCart, totalQuantity } = useCart();

  useEffect(() => {
    setImageIndex(0);
    setQuantity(1);
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [product.slug]);

  const images = useMemo(() => {
    const list = product.images.filter(Boolean);
    if (product.mainImage && !list.includes(product.mainImage)) {
      return [product.mainImage, ...list];
    }
    return list.length ? list : [product.mainImage].filter(Boolean);
  }, [product.images, product.mainImage]);

  const activeImage =
    images[imageIndex] ??
    product.mainImage ??
    "/images/processed/jar-peach-chipotle-cutout.png";
  const panelColor = product.accent || product.cardBg || "#EF8F4A";
  const ingredientLines = product.ingredients
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const handleAddToCart = () => {
    addItem(
      {
        id: product.id,
        name: product.name,
        image: activeImage,
        price: product.price,
      },
      quantity,
    );
    openCart();
  };

  return (
    <>
      <div className="min-h-screen bg-[#100B06] text-[#F5E4C8]">
        <header className="sticky top-0 z-40 border-b border-[#F5E4C8]/10 bg-[#100B06]/95 backdrop-blur-md">
          <div className="mx-auto flex h-[68px] max-w-[1600px] items-center gap-3 px-4 sm:px-6 lg:h-[76px] lg:px-10">
            <Link
              href="/"
              aria-label="Bucks Sauce — home"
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

            <div className="hidden flex-1 items-center justify-center md:flex">
              <Link
                href="/products"
                className="inline-flex h-11 items-center gap-2 rounded-full px-4 font-display text-[1.15rem] uppercase leading-none tracking-[0.07em] text-[#F5E4C8] transition-colors hover:text-[#E3A018] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E3A018]"
                style={{ fontFamily: DISPLAY_FONT }}
              >
                <ArrowLeft className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
                All Products
              </Link>
            </div>

            <div className="ml-auto flex items-center gap-2 md:ml-0">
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
        </header>

        <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} />

        <main
          id="main-content"
          className="mx-auto max-w-[1500px] px-4 pb-20 pt-6 sm:px-6 lg:px-10 lg:pb-28 lg:pt-10"
        >
          <Link
            href="/products"
            className="mb-6 inline-flex items-center gap-2 text-[12px] uppercase tracking-[0.16em] text-[#F5E4C8]/55 transition-colors hover:text-[#E3A018] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E3A018]"
            style={{ fontFamily: BODY_FONT }}
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
            Back to all products
          </Link>

          <div className="grid gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-12 xl:gap-16">
            <div>
              <div
                className="relative aspect-[4/5] overflow-hidden rounded-[16px] p-4 sm:p-6"
                style={{ backgroundColor: panelColor }}
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-4 z-[1] rounded-[12px] border border-dashed border-[#F5E4C8]/35 sm:inset-6"
                />
                <Image
                  src="/images/processed/bucks-antlers-logo-cutout.png"
                  alt=""
                  aria-hidden="true"
                  width={1100}
                  height={624}
                  sizes="220px"
                  className="pointer-events-none absolute right-4 top-4 z-0 w-[36%] opacity-20 sm:right-6 sm:top-6"
                />
                <span
                  className="absolute left-5 top-5 z-20 inline-flex items-center gap-1.5 rounded-full bg-[#100B06]/80 px-3 py-1.5 text-[10.5px] font-medium uppercase tracking-[0.14em] text-[#F5E4C8] backdrop-blur-sm sm:left-7 sm:top-7"
                  style={{ fontFamily: BODY_FONT }}
                >
                  <Flame className="h-3 w-3 text-[#E3A018]" aria-hidden="true" />
                  {product.heatLabel}
                </span>
                <Image
                  src={activeImage}
                  alt={`${product.name} sauce`}
                  width={900}
                  height={1100}
                  unoptimized
                  sizes="(max-width: 1024px) 92vw, 46vw"
                  className="absolute bottom-[7%] left-1/2 z-10 h-[76%] w-auto max-w-[78%] -translate-x-1/2 object-contain drop-shadow-[0_26px_32px_rgba(0,0,0,0.42)]"
                />
              </div>

              {images.length > 1 && (
                <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
                  {images.map((image, index) => (
                    <button
                      key={`${image}-${index}`}
                      type="button"
                      onClick={() => setImageIndex(index)}
                      aria-label={`View image ${index + 1}`}
                      aria-pressed={index === imageIndex}
                      className={`relative h-20 w-20 shrink-0 overflow-hidden rounded-[10px] border-2 bg-[#18110A] p-1.5 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E3A018] ${
                        index === imageIndex
                          ? "border-[#E3A018]"
                          : "border-[#F5E4C8]/15 hover:border-[#F5E4C8]/45"
                      }`}
                    >
                      <Image
                        src={image}
                        alt=""
                        fill
                        unoptimized
                        sizes="80px"
                        className="object-contain p-1"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-col">
              <div className="flex flex-wrap items-center gap-2">
                {product.labels.map((label) => (
                  <span
                    key={label}
                    className="rounded-full border border-[#F5E4C8]/20 bg-[#F5E4C8]/[0.06] px-3 py-1 text-[10.5px] font-medium uppercase tracking-[0.12em] text-[#F5E4C8]/75"
                    style={{ fontFamily: BODY_FONT }}
                  >
                    {label}
                  </span>
                ))}
              </div>

              <h1
                className="mt-3 font-display text-[clamp(2.7rem,6vw,4.8rem)] uppercase leading-[0.9] tracking-[0.02em] text-[#F5E4C8]"
                style={{ fontFamily: DISPLAY_FONT, fontWeight: 400 }}
              >
                {product.name}
              </h1>

              {product.shortDescription && (
                <p
                  className="mt-4 max-w-[560px] text-[16px] leading-relaxed text-[#F5E4C8]/70"
                  style={{ fontFamily: BODY_FONT }}
                >
                  {product.shortDescription}
                </p>
              )}

              <div className="mt-6 flex flex-wrap items-end justify-between gap-4 border-y border-dashed border-[#F5E4C8]/15 py-4">
                <div className="flex items-baseline gap-3">
                  <span
                    className="font-display text-[2.75rem] leading-none text-[#F5E4C8]"
                    style={{ fontFamily: DISPLAY_FONT, fontWeight: 400 }}
                  >
                    {formatPrice(product.price)}
                  </span>
                  {product.compareAtPrice &&
                    product.compareAtPrice > product.price && (
                      <span
                        className="text-[15px] text-[#F5E4C8]/40 line-through"
                        style={{ fontFamily: BODY_FONT }}
                      >
                        {formatPrice(product.compareAtPrice)}
                      </span>
                    )}
                </div>
                <div
                  className="flex flex-col items-end gap-1 text-[11px] uppercase tracking-[0.16em] text-[#F5E4C8]/50"
                  style={{ fontFamily: BODY_FONT }}
                >
                  <span>{product.bottleSize || "16 oz bottle"}</span>
                  {product.sku && <span>SKU {product.sku}</span>}
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <div className="inline-flex h-12 items-center rounded-[8px] border border-[#F5E4C8]/25">
                  <button
                    type="button"
                    onClick={() => setQuantity((value) => Math.max(1, value - 1))}
                    aria-label="Decrease quantity"
                    className="inline-flex h-full w-11 items-center justify-center text-[#F5E4C8] transition-colors hover:text-[#E3A018] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E3A018]"
                  >
                    <Minus className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
                  </button>
                  <span
                    className="w-9 text-center text-[15px] font-semibold text-[#F5E4C8]"
                    style={{ fontFamily: BODY_FONT }}
                  >
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((value) => Math.min(99, value + 1))}
                    aria-label="Increase quantity"
                    className="inline-flex h-full w-11 items-center justify-center text-[#F5E4C8] transition-colors hover:text-[#E3A018] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E3A018]"
                  >
                    <Plus className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleAddToCart}
                  className="inline-flex h-12 flex-1 items-center justify-between gap-3 rounded-[8px] bg-[#F5E4C8] px-5 font-display text-[1.15rem] uppercase leading-none tracking-[0.07em] text-[#100B06] transition-[background-color,transform] duration-200 hover:-translate-y-0.5 hover:bg-[#E3A018] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E3A018] active:translate-y-0 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
                  style={{ fontFamily: DISPLAY_FONT }}
                >
                  <span>Add to Cart</span>
                  <span className="flex items-center gap-2 text-[1rem]">
                    {formatPrice(product.price * quantity)}
                    <Plus className="h-4 w-4" strokeWidth={2.4} aria-hidden="true" />
                  </span>
                </button>
              </div>

              <p
                className="mt-3 text-[12px] leading-relaxed text-[#F5E4C8]/45"
                style={{ fontFamily: BODY_FONT }}
              >
                Build a 3-pack with any flavours and save {"\u20B9"}150 at checkout.
              </p>

              <div className="mt-8 space-y-7">
                {product.description && (
                  <section>
                    <h2
                      className="font-display text-[1.55rem] uppercase leading-none tracking-[0.04em] text-[#F5E4C8]"
                      style={{ fontFamily: DISPLAY_FONT, fontWeight: 400 }}
                    >
                      Description
                    </h2>
                    <p
                      className="mt-3 whitespace-pre-line text-[14.5px] leading-[1.75] text-[#F5E4C8]/70"
                      style={{ fontFamily: BODY_FONT }}
                    >
                      {product.description}
                    </p>
                  </section>
                )}

                {product.ingredients && (
                  <section>
                    <h2
                      className="font-display text-[1.55rem] uppercase leading-none tracking-[0.04em] text-[#F5E4C8]"
                      style={{ fontFamily: DISPLAY_FONT, fontWeight: 400 }}
                    >
                      Ingredients
                    </h2>
                    <div className="mt-3 rounded-[12px] border border-[#F5E4C8]/12 bg-[#18110A] px-4 py-4">
                      {ingredientLines.map((line) => (
                        <p
                          key={line}
                          className="whitespace-pre-line text-[14px] leading-[1.75] text-[#F5E4C8]/70"
                          style={{ fontFamily: BODY_FONT }}
                        >
                          {line}
                        </p>
                      ))}
                    </div>
                  </section>
                )}
              </div>
            </div>
          </div>

          <div className="mt-16 flex flex-wrap items-center justify-between gap-4 border-t border-dashed border-[#F5E4C8]/15 pt-8">
            <p
              className="font-display text-[1.8rem] uppercase leading-none tracking-[0.03em] text-[#F5E4C8]"
              style={{ fontFamily: DISPLAY_FONT, fontWeight: 400 }}
            >
              Explore more flavours
            </p>
            <Link
              href="/products"
              className="inline-flex h-11 items-center rounded-[8px] border border-[#F5E4C8]/55 px-5 font-display text-[1.05rem] uppercase leading-none tracking-[0.07em] text-[#F5E4C8] transition-colors hover:border-[#F5E4C8] hover:bg-[#F5E4C8]/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E3A018]"
              style={{ fontFamily: DISPLAY_FONT }}
            >
              View All Products
            </Link>
          </div>
        </main>
      </div>
      <SiteFooter />
    </>
  );
}
