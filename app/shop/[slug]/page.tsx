"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Image from "next/image";
import { ArrowLeft, ArrowRight, Menu, ShoppingBasket, X, Zap } from "lucide-react";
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

  const arrowImages = safeImages.slice(0, 3);

  return (
    <main className="min-h-screen bg-[#120C08] text-[#F5E4C8]">
      {/* Banner */}
      <div className="fixed top-0 left-0 right-0 z-40 flex h-[50px] items-center overflow-hidden bg-black text-cream">
        <div className="marquee-track flex w-max items-center gap-[60px] whitespace-nowrap font-display text-[22px] font-normal uppercase leading-none tracking-[0.08em]">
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

      {/* Content */}
      <div className="mx-auto max-w-[1536px] px-[10px] pt-[60px]">
        <div className="flex gap-[12px] max-[899px]:flex-col">
          {/* LEFT IMAGE PANEL */}
          <div className="relative h-[780px] w-[744px] max-[899px]:h-auto max-[899px]:w-full">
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

            <div className="h-[780px] w-[744px] overflow-hidden rounded-[10px] max-[899px]:h-[500px] max-[899px]:w-full">
              <div
                className="h-full w-full transition-opacity duration-300"
                style={{ opacity: fade ? 1 : 0 }}
              >
                <ImgOrPlaceholder
                  src={safeImages[imgIndex % safeImages.length]}
                  alt={product.name}
                  width={744}
                  height={780}
                  className="h-full w-full object-cover"
                />
              </div>
            </div>

            {/* arrows */}
            <button
              type="button"
              onClick={() => switchImage(Math.max(0, imgIndex - 1))}
              className="absolute right-[20px] top-[326px] flex h-[60px] w-[60px] items-center justify-center rounded-full bg-[#F5E4C8] text-[#120C08] text-[24px]"
              aria-label="Previous image"
            >
              ←
            </button>
            <button
              type="button"
              onClick={() => switchImage(Math.min(safeImages.length - 1, imgIndex + 1))}
              className="absolute right-[20px] top-[395px] flex h-[60px] w-[60px] items-center justify-center rounded-full bg-[#F5E4C8] text-[#120C08] text-[24px]"
              aria-label="Next image"
            >
              →
            </button>
          </div>

          {/* RIGHT COLUMN */}
          <div className="relative w-[744px] max-[899px]:w-full">
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                backgroundImage: "url(/images/shop/antler-pattern-circle.svg)",
                backgroundRepeat: "repeat",
                opacity: 0.07,
              }}
            />
            <div style={{ opacity: 1, background: "transparent" }}>
              {/* Title */}
              <div className="relative mt-[40px] text-center">
                <h1
                  style={{
                    fontFamily: "'Bebas Neue', sans-serif",
                    fontWeight: 400,
                    fontSynthesis: "none",
                    fontSize: 110,
                    lineHeight: "96px",
                    letterSpacing: "0.5px",
                    color: "#F5E4C8",
                    margin: 0,
                    display: "flex",
                    flexDirection: "column",
                    gap: "4px",
                    alignItems: "center",
                  }}
                >
                  {product.titleLines.map((line, i) => (
                    <span key={i}>{line}</span>
                  ))}
                </h1>
                {/* mascot */}
                <div className="pointer-events-none absolute right-0 top-[60px]">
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
                  fontFamily: "'Bebas Neue', sans-serif",
                  fontWeight: 400,
                  fontSize: 19,
                  lineHeight: "18px",
                  color: "#F5E4C8",
                }}
              >
                {product.taglineLines.map((line, i) => (
                  <span key={i}>
                    {line}
                    <br />
                  </span>
                ))}
              </p>

              {/* Cards */}
              <div className="mt-[24px] flex gap-[12px]" style={{ marginTop: 390 - 40 - 38 - 96 * 3 ? 24 : 24 }}>
                <div className="flex-1 rounded-[10px] border border-[#F5E4C8] p-[20px]" style={{ minHeight: 197 }}>
                  <h3
                    style={{
                      fontFamily: "'Bebas Neue', sans-serif",
                      fontWeight: 400,
                      fontSize: 34,
                      color: "#F5E4C8",
                      margin: 0,
                    }}
                  >
                    TASTE PROFILE
                  </h3>
                  <ul className="mt-[12px] space-y-[6px]">
                    {product.tasteProfile.map((b, i) => (
                      <li key={i} className="flex items-center gap-[8px] text-[17px] leading-[20px]">
                        <span className="inline-block h-[10px] w-[10px] rounded-full bg-[#F0914A]" />
                        {b}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="flex-1 rounded-[10px] border border-[#F5E4C8] p-[20px]" style={{ minHeight: 197 }}>
                  <h3
                    style={{
                      fontFamily: "'Bebas Neue', sans-serif",
                      fontWeight: 400,
                      fontSize: 34,
                      color: "#F5E4C8",
                      margin: 0,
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
                          style={{ fontSize: 14, fontFamily: "Inter Tight, Inter, sans-serif", fontWeight: 700 }}
                        >
                          {it.label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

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
                    style={{ height: 76, fontFamily: "'Bebas Neue', sans-serif", fontSize: 24, fontWeight: 400 }}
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
