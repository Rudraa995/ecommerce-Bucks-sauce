"use client";


import { useEffect, useRef, useState } from "react";

import { Ban, Plus, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useCart } from "@/components/cart-provider";

const BASE_CIRCLE_COLOR = "#2B2818";
const MAX_BOTTLES = 3;
const COLOR_REVEAL_MS = 300;

type PackProduct = {
  id: string;
  name: string;
  label: string;
  bg: string;
  bottle: string;
};

type SelectedBottle = {
  id: string;
  productIndex: number;
};

const PACK_PRODUCTS: PackProduct[] = [
  {
    id: "pineapple",
    name: "Crushed Pineapple Sriracha",
    label: "Pineapple\nSriracha",
    bg: "#BE8D3F",
    bottle: "/images/processed/pineapple-bottle-cutout.png",
  },
  {
    id: "habanero",
    name: "Crushed Habanero Garlic",
    label: "Habanero\nGarlic",
    bg: "#F15726",
    bottle: "/images/processed/habanero-bottle-cutout.png",
  },
  {
    id: "cherry",
    name: "Crushed Cherry Garlic",
    label: "Cherry\nGarlic",
    bg: "#DA1F27",
    bottle: "/images/processed/cg4-bottle-cutout.png",
  },
  {
    id: "peach",
    name: "Smoked Peach Chipotle",
    label: "Peach\nChipotle",
    bg: "#EF8F4A",
    bottle: "/images/processed/jar-peach-chipotle-cutout.png",
  },
];

const SLOTS = [
  { left: "14%", top: "18%", rotate: -10, buttonLeft: 31, zIndex: 20 },
  { left: "38%", top: "7%", rotate: 0, buttonLeft: 50, zIndex: 30 },
  { left: "62%", top: "18%", rotate: 10, buttonLeft: 69, zIndex: 20 },
] as const;

function BottleOutline() {
  return (
    <svg viewBox="0 0 459 1100" className="h-auto w-full" aria-hidden="true">
      <path
        d="M208 10 C170 10 140 18 134 32 L113 39 C108 43 108 85 116 98 L129 120 L133 255 C133 295 80 330 48 385 C20 432 10 475 10 540 L10 1000 C10 1055 50 1091 72 1091 L387 1091 C409 1091 449 1055 449 1000 L449 540 C449 475 439 432 411 385 C379 330 326 295 326 255 L330 120 L343 98 C351 85 351 43 346 39 L325 32 C319 18 289 10 251 10 Z"
        fill="none"
        stroke="#F5E4C7"
        strokeOpacity="0.24"
        strokeWidth="4"
        strokeDasharray="10 12"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const BUILD_PACK_PRODUCTS = [
  { id: "crushed-pineapple-02", name: "Crushed Pineapple Sriracha", image: "/images/processed/pineapple-bottle-cutout.png", price: 200 },
  { id: "crushed-habanero-garlic-03", name: "Crushed Habanero Garlic", image: "/images/processed/habanero-bottle-cutout.png", price: 200 },
  { id: "crushed-cherry-garlic-04", name: "Crushed Cherry Garlic", image: "/images/processed/cg4-bottle-cutout.png", price: 200 },
  { id: "smoked-peach-01", name: "Smoked Peach Chipotle", image: "/images/processed/jar-peach-chipotle-cutout.png", price: 200 },
];

export function BuildPack() {
  const [selected, setSelected] = useState<SelectedBottle[]>([]);
  const [circleColor, setCircleColor] = useState(BASE_CIRCLE_COLOR);
  const [isAdding, setIsAdding] = useState(false);
  const addTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { addItem, openCart } = useCart();

  useEffect(() => {
    return () => {
      if (addTimeoutRef.current) clearTimeout(addTimeoutRef.current);
    };
  }, []);

  const isFull = selected.length >= MAX_BOTTLES;
  const remaining = MAX_BOTTLES - selected.length;

  const counts = PACK_PRODUCTS.map(
    (_, productIndex) =>
      selected.filter((item) => item.productIndex === productIndex).length,
  );

  const addBottle = (productIndex: number) => {
    if (isAdding || isFull) return;

    const product = PACK_PRODUCTS[productIndex];
    setIsAdding(true);
    setCircleColor(product.bg);

    addTimeoutRef.current = setTimeout(() => {
      setSelected((current) => {
        if (current.length >= MAX_BOTTLES) return current;
        return [
          ...current,
          {
            id: `${product.id}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            productIndex,
          },
        ];
      });
      setCircleColor(BASE_CIRCLE_COLOR);
      setIsAdding(false);
    }, COLOR_REVEAL_MS);
  };

  const removeBottle = (index: number) => {
    setSelected((current) => current.filter((_, itemIndex) => itemIndex !== index));
  };

  return (
    <section
      id="build-pack"
      aria-labelledby="build-pack-heading"
      className="scroll-mt-16 bg-[#110B07] px-3 py-5 text-[#F5E4C7] sm:px-4 sm:py-7 lg:px-5"
    >
      <div className="mx-auto w-full max-w-[1880px] rounded-[16px] border border-dashed border-[#F5E4C7]/10 bg-[#110B07] px-5 py-12 sm:px-10 lg:px-16 lg:py-16 xl:px-20">
        <div className="grid grid-cols-1 items-center gap-14 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-8">
          <div className="flex flex-col items-start">
            <h2
              id="build-pack-heading"
              className="uppercase"
              style={{
                fontFamily: "var(--font-anton), Impact, sans-serif",
                fontSize: "clamp(72px, 8vw, 160px)",
                lineHeight: 0.9,
                letterSpacing: "0.005em",
                color: "#F5E4C7",
              }}
            >
              <span className="block">Build your</span>
              <span className="block">
                <span
                  className="mr-[0.12em] inline-flex items-center justify-center rounded-[0.1em] bg-[#F5E4C7] px-[0.16em] text-[#100B06]"
                  style={{ lineHeight: 0.9 }}
                >
                  3
                </span>
                Pack &amp;
              </span>
              <span
                className="block text-transparent"
                style={{ WebkitTextStroke: "1.6px #F5E4C7" }}
              >
                Save ₹50
              </span>
            </h2>

            <div className="mt-14 grid w-full max-w-[560px] grid-cols-4 gap-2.5 sm:mt-16 sm:gap-3">
              {PACK_PRODUCTS.map((product, productIndex) => {
                const count = counts[productIndex];
                const isSelected = count > 0;

                return (
                  <div key={product.id} className="group flex flex-col items-center">
                    <h3
                      className={cn(
                        "mb-3 whitespace-pre-line text-center uppercase leading-[0.95] transition-colors duration-300",
                        isFull ? "text-[#F5E4C7]/70" : "text-[#F5E4C7]",
                      )}
                      style={{
                        fontFamily: "Oswald, sans-serif",
                        fontWeight: 700,
                        fontSize: "clamp(12px, 1.35vw, 25px)",
                      }}
                    >
                      {product.label}
                    </h3>

                    <button
                      type="button"
                      aria-label={
                        isFull
                          ? `${product.name} — 3-pack is full`
                          : `Add ${product.name} to 3-pack`
                      }
                      aria-disabled={isFull}
                      onClick={() => addBottle(productIndex)}
                      className={cn(
                        "relative block aspect-[132/200] w-full overflow-hidden rounded-[8px] transition-all duration-300",
                        isFull ? "cursor-not-allowed" : "cursor-pointer hover:brightness-105",
                      )}
                      style={{ backgroundColor: product.bg }}
                    >
                      <img
                        src={product.bottle}
                        alt=""
                        aria-hidden="true"
                        loading="lazy"
                        decoding="async"
                        className="pointer-events-none absolute left-1/2 top-[8%] z-[1] h-[83%] w-auto -translate-x-1/2 object-contain drop-shadow-[0_8px_10px_rgba(0,0,0,0.35)]"
                      />

                      {isFull && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 z-[5] rounded-[8px] bg-[#100B06]/45 transition-colors duration-300 group-hover:bg-[#100B06]/35"
                        />
                      )}

                      <span
                        className="absolute bottom-[3%] left-1/2 z-10 flex aspect-square w-[34%] -translate-x-1/2 items-center justify-center rounded-full bg-[#F5E4C7] text-[#100B06] shadow-[0_2px_6px_rgba(0,0,0,0.25)]"
                        style={{
                          fontFamily: "Oswald, sans-serif",
                          fontWeight: 700,
                          fontSize: "clamp(17px, 1.6vw, 24px)",
                          lineHeight: 1,
                        }}
                      >
                        {isFull ? (
                          <>
                            <span className="flex items-center justify-center group-hover:hidden">
                              {isSelected ? (
                                count
                              ) : (
                                <Plus
                                  className="h-1/2 w-1/2"
                                  strokeWidth={2.8}
                                  aria-hidden="true"
                                />
                              )}
                            </span>
                            <Ban
                              className="hidden h-1/2 w-1/2 group-hover:block"
                              strokeWidth={2.5}
                              aria-hidden="true"
                            />
                          </>
                        ) : isSelected ? (
                          count
                        ) : (
                          <Plus
                            className="h-1/2 w-1/2"
                            strokeWidth={2.8}
                            aria-hidden="true"
                          />
                        )}
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex justify-center lg:justify-end">
            <div
              className="relative aspect-square w-full max-w-[780px] rounded-full"
              style={{
                backgroundColor: circleColor,
                transition: "background-color 280ms ease",
              }}
            >
              {SLOTS.map((slot, slotIndex) => {
                const item = selected[slotIndex];
                const product = item ? PACK_PRODUCTS[item.productIndex] : null;

                return (
                  <div
                    key={slotIndex}
                    className="absolute"
                    style={{
                      left: slot.left,
                      top: slot.top,
                      width: "24%",
                      zIndex: slot.zIndex,
                    }}
                  >
                    {item && product ? (
                      <div
                        key={item.id}
                        className="relative"
                        style={{ transformOrigin: "50% 65%" }}
                      >
                        <div style={{ transform: `rotate(${slot.rotate}deg)` }}>
                          <img
                            src={product.bottle}
                            alt={`${product.name} bottle added to 3-pack`}
                            loading="lazy"
                            decoding="async"
                            className="h-auto w-full object-contain drop-shadow-[0_20px_24px_rgba(0,0,0,0.45)]"
                          />
                        </div>
                        <button
                          type="button"
                          aria-label={`Remove ${product.name} from 3-pack`}
                          onClick={() => removeBottle(slotIndex)}
                          className="absolute z-10 flex aspect-square w-[22%] -translate-x-1/2 -translate-y-[12%] items-center justify-center rounded-full border border-[#F5E4C7]/80 bg-[#100B06] text-[#F5E4C7] shadow-[0_3px_8px_rgba(0,0,0,0.35)] transition-colors duration-200 hover:bg-[#F5E4C7] hover:text-[#100B06]"
                          style={{
                            left: `${slot.buttonLeft}%`,
                            top: "0%",
                          }}
                        >
                          <X className="h-1/2 w-1/2" strokeWidth={2.2} aria-hidden="true" />
                        </button>
                      </div>
                    ) : (
                      <div style={{ transform: `rotate(${slot.rotate}deg)` }}>
                        <BottleOutline />
                      </div>
                    )}
                  </div>
                );
              })}

              <button
                type="button"
                disabled={!isFull}
                onClick={() => {
                  if (!isFull) return;
                  selected.forEach((b) => {
                    const p = BUILD_PACK_PRODUCTS[b.productIndex];
                    if (p) addItem(p);
                  });
                  openCart();
                }}
                className={cn(
                  "absolute bottom-[13%] left-1/2 z-40 flex w-[54%] -translate-x-1/2 items-center justify-center rounded-[8px] bg-[#F5E4C7] uppercase transition-all duration-200",
                  isFull
                    ? "cursor-pointer text-[#100B06] hover:brightness-105 active:scale-[0.99]"
                    : "cursor-not-allowed text-[#8D8370]",
                )}
                style={{
                  height: "clamp(44px, 4.4vw, 66px)",
                  fontFamily: "Oswald, sans-serif",
                  fontWeight: 700,
                  fontSize: "clamp(15px, 1.5vw, 25px)",
                  letterSpacing: "0.01em",
                }}
              >
                {isFull ? "Add to cart ₹550.00" : `Add ${remaining} more`}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
