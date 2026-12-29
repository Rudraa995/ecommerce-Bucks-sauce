"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Image from "next/image";
import { Menu, ShoppingBasket, Zap } from "lucide-react";
import { getProductDetail } from "@/lib/product-details";
import { useCart } from "@/components/cart-provider";
import { MobileMenu } from "@/components/mobile-menu";

function ImgOrPlaceholder({
  src,
  alt,
  width,
  height,
  className,
  style,
}: {
  src: string;
  alt?: string;
  width?: number;
  height?: number;
  className?: string;
  style?: React.CSSProperties;
}) {
  if (!src) {
    return (
      <div
        className={`flex items-center justify-center bg-[#1a120d] text-[#6B5D4F] ${className ?? ""}`}
        style={style}
      >
        <span className="text-xs uppercase">placeholder</span>
      </div>
    );
  }
  return (
    <Image
      src={src}
      alt={alt ?? ""}
      width={width ?? 400}
      height={height ?? 400}
      className={className}
      style={style}
    />
  );
}

const BEBAS = "var(--font-bebas), 'Bebas Neue', sans-serif";

export default function ProductDetailPage() {
  const params = useParams();
  const router = useRouter();
  const slug = (params?.slug as string) ?? "";
  const product = useMemo(() => getProductDetail(slug), [slug]);
  const { addItem, openCart, totalQuantity } = useCart();

  const [imgIndex, setImgIndex] = useState(0);
  const [fade, setFade] = useState(true);
  const [pack, setPack] = useState<"1" | "3">("1");
  const [qty, setQty] = useState(1);
  const [menuOpen, setMenuOpen] = useState(false);

  const images = useMemo(() => {
    if (!product) return [];
    return [product.mainBottle, ...product.gallery].filter(Boolean);
  }, [product]);

  const safeImages = images.length ? images : [""];

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [slug]);

  useEffect(() => {
    if (!product) router.replace("/shop");
  }, [product, router]);

  if (!product) return null;

  const bottleCount = qty * (pack === "3" ? 3 : 1);
  const price = product.price * bottleCount;

  const switchImage = (next: number) => {
    setFade(false);
    setTimeout(() => {
      setImgIndex(next);
      setFade(true);
    }, 150);
  };

  const goPrev = () =>
    switchImage((imgIndex - 1 + safeImages.length) % safeImages.length);
  const goNext = () => switchImage((imgIndex + 1) % safeImages.length);

  const handleAddToCart = () => {
    addItem(
      {
        id: product.id,
        name: product.name,
        image: product.mainBottle,
        price: product.price,
      },
      bottleCount,
    );
    openCart();
  };

  return (
    <main
      className="min-h-screen bg-[#120C08] text-[#F5E4C8]"
      style={{
        backgroundImage: product.patternBg ? `url(${product.patternBg})` : undefined,
        backgroundRepeat: "repeat",
        backgroundSize: "auto",
      }}
    >
      {/* Banner */}
      <div className="fixed top-0 left-0 right-0 z-40 flex h-[50px] items-center overflow-hidden bg-black text-cream">
        <div
          className="marquee-track flex w-max items-center gap-[60px] whitespace-nowrap text-[22px] uppercase leading-none tracking-[0.08em]"
          style={{
            fontFamily: BEBAS,
            fontWeight: 400,
            fontSynthesis: "none",
          }}
        >
          {Array.from({ length: 6 }, (_, i) => (
            <span key={i} className="flex items-center gap-[60px]">
              <Zap className="h-4 w-4 text-[#7D7263]" />
              <span className="text-[#7D7263]">BUILD YOUR OWN 3-PACK &amp;</span>
              <span className="text-[#F5E4C8]">SAVE $4</span>
              <Zap className="h-4 w-4 text-[#7D7263]" />
            </span>
          ))}
        </div>
      </div>

      {/* Top right buttons */}
      <div className="fixed top-[10px] right-[10px] z-50 flex gap-[4px]">
        <button
          type="button"
          onClick={openCart}
          aria-label={`Cart, ${totalQuantity} items`}
          className="relative flex h-[60px] w-[60px] items-center justify-center rounded-[10px] border-[1.5px] border-[#F5E4C8] bg-[#120C08] text-[#F5E4C8]"
        >
          <ShoppingBasket className="h-5 w-5" strokeWidth={2.1} />
          {totalQuantity > 0 && (
            <span className="absolute right-[12px] top-[12px] h-[8px] w-[8px] rounded-full bg-[#F0914A]" />
          )}
        </button>
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-label="Open menu"
          className="flex h-[60px] w-[60px] items-center justify-center rounded-[10px] border-[1.5px] border-[#F5E4C8] bg-[#120C08] text-[#F5E4C8]"
        >
          <Menu className="h-5 w-5" strokeWidth={2.3} />
        </button>
      </div>

      <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} />

      <div className="mx-auto max-w-[1536px] px-[10px] pt-[60px]">
        <div className="grid grid-cols-2 max-[899px]:grid-cols-1 gap-[12px] items-stretch">
          {/* LEFT IMAGE PANEL */}
          <div
            className="relative h-full min-h-0 overflow-hidden rounded-[10px] max-[899px]:aspect-[4/5] max-[899px]:h-auto"
            style={{ backgroundColor: product.accent }}
          >
            {/* logo tab */}
            <div className="absolute left-0 top-[-8px] z-20 flex h-[68px] w-[146px] items-center justify-center rounded-br-[10px] bg-[#120C08]">
              <ImgOrPlaceholder
                src={product.logo}
                alt="logo"
                width={114}
                height={56}
                className="h-[56px] w-[114px] object-contain"
              />
            </div>

            <div
              className="absolute inset-0 transition-opacity duration-300"
              style={{ opacity: fade ? 1 : 0 }}
            >
              <ImgOrPlaceholder
                src={safeImages[imgIndex % safeImages.length]}
                alt={product.name}
                width={744}
                height={780}
                className="absolute inset-0 h-full w-full object-cover"
                style={{ objectPosition: "center bottom" }}
              />
            </div>
            {/* arrows */}
            <div className="absolute right-[20px] top-1/2 z-30 flex -translate-y-1/2 flex-col gap-[10px]">
              <button
                type="button"
                onClick={goPrev}
                className="flex h-[60px] w-[60px] items-center justify-center rounded-full bg-[#F5E4C8] text-[#120C08] text-[24px]"
                aria-label="Previous image"
              >
                ←
              </button>
              <button
                type="button"
                onClick={goNext}
                className="flex h-[60px] w-[60px] items-center justify-center rounded-full bg-[#F5E4C8] text-[#120C08] text-[24px]"
                aria-label="Next image"
              >
                →
              </button>
            </div>
          </div>

          {/* RIGHT COLUMN */}
          <div className="relative w-full">
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                backgroundImage: "url(/images/shop/antler-pattern-circle.svg)",
                backgroundRepeat: "repeat",
                opacity: 0.07,
              }}
            />
            <div style={{ opacity: 1, background: "transparent", position: "relative" }}>
              {/* Title */}
              <div className="relative mt-[40px] text-center">
                <h1
                  style={{
                    fontFamily: BEBAS,
                    fontWeight: 400,
                    fontSynthesis: "none",
                    fontSize: 110,
                    lineHeight: slug === "crushed-pineapple-sriracha" ? "80px" : "96px",
                    letterSpacing: "0.5px",
                    color: "#F5E4C8",
                    margin: 0,
                    display: "flex",
                    flexDirection: "column",
                    gap: slug === "crushed-pineapple-sriracha" ? "0px" : "4px",
                    alignItems: "center",
                    textShadow: "none",
                    WebkitTextStroke: "none",
                  }}
                >
                  {product.titleLines.map((line, i) => (
                    <span key={i}>{line}</span>
                  ))}
                </h1>
                {/* mascot overlapping end of title */}
                <div className="pointer-events-none absolute right-0 top-[60%]">
                  <ImgOrPlaceholder
                    src={product.mascot}
                    alt=""
                    width={176}
                    height={172}
                    className="h-[172px] w-[176px] object-contain"
                    style={{ background: "transparent" }}
                  />
                </div>
              </div>

              {/* Tagline */}
              <p
                className="text-center"
                style={{
                  marginTop: 38,
                  fontFamily: BEBAS,
                  fontWeight: 400,
                  fontSynthesis: "none",
                  fontSize: 19,
                  lineHeight: "18px",
                  color: "#F5E4C8",
                  textShadow: "none",
                  WebkitTextStroke: "none",
                }}
              >
                {product.taglineLines.map((line, i) => (
                  <span key={i}>
                    {line}
                    {slug === "crushed-pineapple-sriracha" ? " " : <br />}
                  </span>
                ))}
              </p>

              {/* Cards */}
              <div className="mt-[24px] flex gap-[12px]">
                <div
                  className="flex-1 rounded-[10px] border border-[#F5E4C8] p-[20px]"
                  style={{ minHeight: 197 }}
                >
                  <h3
                    style={{
                      fontFamily: BEBAS,
                      fontWeight: 400,
                      fontSynthesis: "none",
                      fontSize: 34,
                      color: "#F5E4C8",
                      margin: 0,
                      textShadow: "none",
                      WebkitTextStroke: "none",
                    }}
                  >
                    TASTE PROFILE
                  </h3>
                  <ul className="mt-[12px] space-y-[6px]">
                    {product.tasteProfile.map((b, i) => (
                      <li
                        key={i}
                        className="flex items-center gap-[8px] text-[17px] leading-[20px]"
                      >
                        <span className="inline-block h-[10px] w-[10px] rounded-full bg-[#F0914A]" />
                        {b}
                      </li>
                    ))}
                  </ul>
                </div>
                <div
                  className="flex-1 rounded-[10px] border border-[#F5E4C8] p-[20px]"
                  style={{ minHeight: 197 }}
                >
                  <h3
                    style={{
                      fontFamily: BEBAS,
                      fontWeight: 400,
                      fontSynthesis: "none",
                      fontSize: 34,
                      color: "#F5E4C8",
                      margin: 0,
                      textShadow: "none",
                      WebkitTextStroke: "none",
                    }}
                  >
                    PAIRS WITH
                  </h3>
                  <p className="mt-[12px] text-[17px] leading-[24px]">
                    {product.pairsWith}
                  </p>
                </div>
              </div>

              {/* Bottom row */}
              <div className="mt-[12px] flex gap-[12px]">
                {/* icons card */}
                <div
                  className="flex-1 rounded-[10px] border border-[#F5E4C8] p-[20px]"
                  style={{ height: 162 }}
                >
                  <div className="flex items-center justify-around">
                    {[
                      { icon: product.icons.hfc, label: "NO HFC" },
                      { icon: product.icons.gluten, label: "GLUTEN FREE" },
                      { icon: product.icons.additives, label: "NO ADDITIVES" },
                      { icon: product.icons.seedOil, label: "NO SEED OILS" },
                    ].map((it, i) => (
                      <div key={i} className="flex flex-col items-center gap-[6px]">
                        <div className="flex h-[60px] w-[60px] items-center justify-center">
                          <ImgOrPlaceholder
                            src={it.icon}
                            alt={it.label}
                            width={60}
                            height={60}
                            className="h-[60px] w-[60px] object-contain"
                          />
                        </div>
                        <span
                          className="text-center uppercase"
                          style={{
                            fontSize: 14,
                            fontFamily: "Inter Tight, Inter, sans-serif",
                            fontWeight: 700,
                          }}
                        >
                          {it.label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* right column */}
                <div className="flex-1 flex flex-col gap-[12px]">
                  <div
                    className="flex items-center rounded-[10px] border border-[#F5E4C8]"
                    style={{ height: 76 }}
                  >
                    <select
                      value={pack}
                      onChange={(e) => setPack(e.target.value as "1" | "3")}
                      className="h-full flex-1 bg-transparent px-[12px] text-[19px] outline-none"
                      style={{ fontFamily: "Inter, sans-serif" }}
                    >
                      <option value="1">1 bottle (16oz)</option>
                      <option value="3">3-pack</option>
                    </select>
                    <div className="h-full w-[1px] bg-[#F5E4C8]" />
                    <div className="flex h-full items-center gap-[8px] px-[12px]">
                      <button
                        type="button"
                        onClick={() => setQty((q) => Math.max(1, q - 1))}
                        className="text-[19px]"
                      >
                        -
                      </button>
                      <span className="text-[19px]">{qty}</span>
                      <button
                        type="button"
                        onClick={() => setQty((q) => q + 1)}
                        className="text-[19px]"
                      >
                        +
                      </button>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddToCart}
                    className="flex items-center justify-between rounded-[10px] bg-[#F0914A] px-[20px] text-[#F5E4C8]"
                    style={{
                      height: 76,
                      fontFamily: BEBAS,
                      fontWeight: 400,
                      fontSynthesis: "none",
                      fontSize: 24,
                      textShadow: "none",
                      WebkitTextStroke: "none",
                    }}
                  >
                    <span>ADD TO CART</span>
                    <span>${price.toFixed(2)}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}