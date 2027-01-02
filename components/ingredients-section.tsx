"use client";


import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import type { ProductDetail } from "@/lib/product-details";

const FRUIT_COUNT = 12;
const BEBAS = "var(--font-bebas), 'Bebas Neue', sans-serif";
const INTER_TIGHT = "var(--font-inter-tight), 'Inter Tight', sans-serif";

function parseIngredients(raw: string): string[] {
  const items: string[] = [];
  let depth = 0;
  let current = "";
  for (const ch of raw.replace(/\.$/, "")) {
    if (ch === "(") depth += 1;
    if (ch === ")") depth = Math.max(0, depth - 1);
    if (ch === "," && depth === 0) {
      if (current.trim()) items.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  if (current.trim()) items.push(current.trim());
  return items;
}

export function IngredientsSection({ product }: { product: ProductDetail }) {
  const [tab, setTab] = useState<"ingredients" | "nutrition">("ingredients");
  const [front, setFront] = useState<"ingredients" | "nutrition">("ingredients");
  const [sliding, setSliding] = useState(false);
  const ringRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const visibleRef = useRef(true);
  const hoveringRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    const ring = ringRef.current;
    if (!ring) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const observer = new IntersectionObserver(
      (entries) => {
        visibleRef.current = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 },
    );
    observer.observe(ring);

    let raf = 0;
    let last = performance.now();
    let x = 0;
    const itemWidth = 200 + 80; // fruit width + gap
    const totalWidth = itemWidth * FRUIT_COUNT;

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (visibleRef.current) {
        const speed = hoveringRef.current ? 0.2 : 1;
        x -= 56 * speed * dt;
        if (x <= -totalWidth) x += totalWidth;
        ring.style.transform = `translate3d(${x}px, -50%, 0)`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, []);

  const switchTab = (next: "ingredients" | "nutrition") => {
    if (next === tab || sliding) return;
    setTab(next);
    setSliding(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setFront(next);
      setSliding(false);
    }, 380);
  };

  const handleFlipTo = (next: "ingredients" | "nutrition") => {
    if (next === front || sliding) return;
    switchTab(next);
  };

  const fruitAngle = (i: number) =>
    -12 + (24 / (FRUIT_COUNT - 1)) * (i % FRUIT_COUNT);

  const handleFruitMove = (e: React.MouseEvent<HTMLDivElement>, i: number) => {
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    const rx = -y * 24;
    const ry = x * 24;
    el.style.transform = `perspective(600px) rotate(${fruitAngle(i)}deg) rotateX(${rx}deg) rotateY(${ry}deg) scale(1.12)`;
    hoveringRef.current = true;
  };

  const handleFruitLeave = (el: HTMLDivElement, i: number) => {
    el.style.transform = `perspective(600px) rotate(${fruitAngle(i)}deg) scale(1)`;
    hoveringRef.current = false;
  };

  const isIngredientsFront = front === "ingredients";

  const getCardStyle = (
    card: "ingredients" | "nutrition",
  ): React.CSSProperties => {
    const isFront = front === card;
    if (isFront) {
      return {
        zIndex: sliding ? 15 : 20,
        transform: sliding
          ? "translate3d(115%, -16px, 0) rotate(10deg) scale(0.96)"
          : "translate3d(0, 0, 0) rotate(0deg) scale(1)",
        opacity: sliding ? 0.65 : 1,
        boxShadow: "0 28px 60px rgba(0, 0, 0, 0.55)",
        cursor: "default",
      };
    }
    return {
      zIndex: 10,
      transform: sliding
        ? "translate3d(0, 0, 0) rotate(0deg) scale(1)"
        : "translate3d(42px, 14px, 0) rotate(7deg) scale(0.95)",
      opacity: sliding ? 1 : 0.72,
      boxShadow: "0 18px 40px rgba(0, 0, 0, 0.4)",
      cursor: "pointer",
    };
  };

  const ingredientList = parseIngredients(product.ingredients);
  const n = product.nutrition;

  const nutritionRows = [
    { label: "Total Fat", value: n.totalFat, dv: n.totalFatDV, bold: true },
    {
      label: "Saturated Fat",
      value: n.saturatedFat,
      dv: n.saturatedFatDV,
      indent: true,
    },
    { label: "Trans Fat", value: n.transFat, indent: true },
    {
      label: "Cholesterol",
      value: n.cholesterol,
      dv: n.cholesterolDV,
      bold: true,
    },
    { label: "Sodium", value: n.sodium, dv: n.sodiumDV, bold: true },
    {
      label: "Total Carbohydrate",
      value: n.totalCarbohydrate,
      dv: n.totalCarbohydrateDV,
      bold: true,
    },
    {
      label: "Dietary Fiber",
      value: n.dietaryFiber,
      dv: n.dietaryFiberDV,
      indent: true,
    },
    { label: "Total Sugars", value: n.totalSugars, indent: true },
    {
      label: `Includes ${n.addedSugars} Added Sugars`,
      value: "",
      dv: n.addedSugarsDV,
      deepIndent: true,
    },
    { label: "Protein", value: n.protein, bold: true },
  ];

  const cleanBadges = [
    { icon: product.icons.hfc, label: "NO HFC" },
    { icon: product.icons.gluten, label: "GLUTEN FREE" },
    { icon: product.icons.additives, label: "NO ADDITIVES" },
    { icon: product.icons.seedOil, label: "NO SEED OILS" },
  ];

  return (
    <section
      ref={sectionRef}
      aria-label="Ingredients and nutrition facts"
      className="relative overflow-hidden bg-[#120C08] px-[10px] pb-[90px] pt-[100px] md:pb-[130px] md:pt-[130px]"
    >
      <div className="mx-auto max-w-[1536px] text-center">
        <div
          style={{
            fontFamily: BEBAS,
            fontWeight: 400,
            fontSize: "clamp(22px, 2.4vw, 32px)",
            letterSpacing: "0.06em",
            color: product.accent,
            marginBottom: 4,
          }}
        >
          STARTS WITH REAL INGREDIENTS
        </div>

        <svg
          viewBox="0 0 1100 340"
          width="100%"
          style={{ maxWidth: 1000, height: "auto", overflow: "visible" }}
          className="mx-auto"
          role="img"
          aria-label="Built on fire"
        >
          <defs>
            <path id="made-with-fire-arc" d="M 60 300 Q 550 150 1040 300" />
          </defs>
          <text
            fontFamily={BEBAS}
            fontWeight="400"
            fontSize="190"
            fill="#F5E4C8"
          >
            <textPath
              href="#made-with-fire-arc"
              startOffset="50%"
              textAnchor="middle"
              textLength="940"
              lengthAdjust="spacingAndGlyphs"
            >
              BUILT ON FIRE
            </textPath>
          </text>
        </svg>

        {/* Tabs */}
        <div
          role="tablist"
          aria-label="Product details tabs"
          className="mx-auto mt-[12px] flex items-center justify-center gap-[56px] sm:gap-[100px]"
        >
          {(["ingredients", "nutrition"] as const).map((t) => {
            const active = tab === t;
            return (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => switchTab(t)}
                className="relative px-4 py-2 uppercase transition-opacity duration-200 hover:opacity-100"
                style={{
                  fontFamily: BEBAS,
                  fontWeight: 400,
                  fontSize: "clamp(22px, 2vw, 28px)",
                  letterSpacing: "0.06em",
                  color: "#F5E4C8",
                  opacity: active ? 1 : 0.55,
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                }}
              >
                {t}
                {active && (
                  <svg
                    className="pointer-events-none absolute left-1/2 top-1/2 h-[68px] w-[166px] -translate-x-1/2 -translate-y-1/2 sm:h-[80px] sm:w-[196px]"
                    viewBox="0 0 188 80"
                    aria-hidden="true"
                  >
                    <ellipse
                      cx="94"
                      cy="40"
                      rx="90"
                      ry="35"
                      fill="none"
                      stroke={product.accent}
                      strokeWidth="2.5"
                      strokeDasharray="440"
                      strokeDashoffset="440"
                      style={{
                        animation: "drawEllipse 0.45s ease-out forwards",
                      }}
                    />
                  </svg>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Floating fruit ticker behind the card deck */}
      <div className="relative mt-[60px] flex min-h-[540px] items-center justify-center md:mt-[80px] md:min-h-[600px]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-[-10vw] top-1/2 z-0 h-[280px] -translate-y-1/2 overflow-visible"
        >
          <div
            ref={ringRef}
            className="pointer-events-auto absolute left-0 top-1/2 flex items-center gap-[80px]"
            style={{
              transform: "translate3d(0px, -50%, 0)",
              willChange: "transform",
            }}
          >
            {Array.from({ length: FRUIT_COUNT * 2 }, (_, i) => {
              const angle = fruitAngle(i);
              return (
                <div
                  key={i}
                  onMouseMove={(e) => handleFruitMove(e, i)}
                  onMouseLeave={(e) => handleFruitLeave(e.currentTarget, i)}
                  className="flex h-[200px] w-[200px] shrink-0 items-center justify-center transition-transform duration-200 ease-out"
                  style={{
                    transform: `perspective(600px) rotate(${angle}deg)`,
                    opacity: 0.72,
                  }}
                >
                  <Image
                    src={
                      i % 2 === 0 ? product.fruitImage : product.chefIcon
                    }
                    alt=""
                    width={200}
                    height={200}
                    className="h-[165px] w-[165px] select-none object-contain drop-shadow-[0_18px_28px_rgba(0,0,0,0.45)]"
                    draggable={false}
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* Tilted 2-card flipping deck */}
        <div className="relative z-10 mx-auto w-full max-w-[490px] px-2 sm:px-0">
          <div className="relative min-h-[520px] w-full sm:min-h-[540px]">
            {/* Ingredients Card */}
            <div
              role={isIngredientsFront ? "tabpanel" : "button"}
              tabIndex={isIngredientsFront ? 0 : 0}
              aria-label={
                isIngredientsFront
                  ? "Ingredients list"
                  : "Show ingredients card"
              }
              onClick={() => !isIngredientsFront && handleFlipTo("ingredients")}
              onKeyDown={(e) => {
                if (!isIngredientsFront && (e.key === "Enter" || e.key === " ")) {
                  e.preventDefault();
                  handleFlipTo("ingredients");
                }
              }}
              className="absolute inset-0 flex flex-col justify-between rounded-[14px] border border-[#120C08] bg-[#F5E4C8] p-[10px] text-[#120C08] transition-all duration-[420ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={getCardStyle("ingredients")}
            >
              <div className="flex h-full flex-col justify-between rounded-[10px] border border-dashed border-[#120C08]/35 p-6 sm:p-7">
                <div>
                  <div className="flex items-center justify-between gap-2 border-b border-dashed border-[#120C08]/30 pb-3">
                    <h3
                      className="uppercase leading-none"
                      style={{
                        fontFamily: BEBAS,
                        fontSize: "clamp(34px, 4vw, 46px)",
                        color: "#120C08",
                      }}
                    >
                      Real Ingredients
                    </h3>
                    <span
                      className="rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-[0.08em] text-[#120C08]"
                      style={{
                        backgroundColor: product.accent,
                        fontFamily: INTER_TIGHT,
                      }}
                    >
                      Small Batch
                    </span>
                  </div>

                  <p
                    className="mt-4 text-[14px] font-medium uppercase tracking-[0.05em] text-[#5B4D3E]"
                    style={{ fontFamily: INTER_TIGHT }}
                  >
                    Everything inside — nothing you can&apos;t pronounce:
                  </p>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {ingredientList.map((item, i) => (
                      <span
                        key={`${item}-${i}`}
                        className="rounded-[8px] border border-[#120C08]/20 bg-[#120C08]/[0.04] px-3 py-1.5 text-[14px] font-medium leading-snug text-[#120C08]"
                        style={{ fontFamily: INTER_TIGHT }}
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Clean label promise strip */}
                <div className="mt-6 grid grid-cols-4 gap-2 border-t border-dashed border-[#120C08]/30 pt-4">
                  {cleanBadges.map((b) => (
                    <div
                      key={b.label}
                      className="flex flex-col items-center gap-1.5 text-center"
                    >
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#120C08] p-2">
                        <Image
                          src={b.icon}
                          alt={b.label}
                          width={24}
                          height={24}
                          className="h-full w-full object-contain"
                        />
                      </div>
                      <span
                        className="text-[10px] font-bold uppercase leading-tight tracking-[0.04em] text-[#120C08]"
                        style={{ fontFamily: INTER_TIGHT }}
                      >
                        {b.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Nutrition Facts Card */}
            <div
              role={!isIngredientsFront ? "tabpanel" : "button"}
              tabIndex={0}
              aria-label={
                !isIngredientsFront
                  ? "Nutrition facts"
                  : "Show nutrition facts card"
              }
              onClick={() => isIngredientsFront && handleFlipTo("nutrition")}
              onKeyDown={(e) => {
                if (isIngredientsFront && (e.key === "Enter" || e.key === " ")) {
                  e.preventDefault();
                  handleFlipTo("nutrition");
                }
              }}
              className="absolute inset-0 flex flex-col rounded-[14px] border border-[#120C08] bg-[#F5E4C8] p-[10px] text-[#120C08] transition-all duration-[420ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={getCardStyle("nutrition")}
            >
              <div
                className="flex h-full flex-col justify-between rounded-[10px] border-2 border-[#120C08] p-5 sm:p-6"
                style={{ fontFamily: INTER_TIGHT }}
              >
                <div>
                  <h3
                    className="border-b-[6px] border-[#120C08] pb-1 uppercase leading-none"
                    style={{
                      fontFamily: BEBAS,
                      fontSize: "clamp(38px, 4.5vw, 50px)",
                    }}
                  >
                    Nutrition Facts
                  </h3>
                  <div className="mt-1 flex justify-between text-[13px] font-medium">
                    <span>{n.servingsPerContainer} servings per container</span>
                  </div>
                  <div className="flex justify-between border-b-[4px] border-[#120C08] pb-1.5 text-[15px] font-bold">
                    <span>Serving size</span>
                    <span>{n.servingSize}</span>
                  </div>

                  <div className="flex items-end justify-between border-b-[3px] border-[#120C08] py-1.5">
                    <div>
                      <div className="text-[12px] font-bold uppercase">
                        Amount per serving
                      </div>
                      <div className="text-[26px] font-bold leading-none">
                        Calories
                      </div>
                    </div>
                    <div
                      className="leading-none"
                      style={{ fontFamily: BEBAS, fontSize: 52 }}
                    >
                      {n.calories}
                    </div>
                  </div>

                  <div className="border-b border-[#120C08] py-1 text-right text-[11px] font-bold">
                    % Daily Value*
                  </div>

                  <ul className="divide-y divide-[#120C08]/25 text-[13px] leading-[1.4]">
                    {nutritionRows.map((row) => (
                      <li
                        key={row.label}
                        className="flex items-center justify-between py-[3px]"
                      >
                        <span
                          className={
                            row.deepIndent
                              ? "pl-7"
                              : row.indent
                                ? "pl-4"
                                : ""
                          }
                        >
                          <span className={row.bold ? "font-bold" : ""}>
                            {row.label}
                          </span>
                          {row.value ? ` ${row.value}` : ""}
                        </span>
                        {row.dv ? (
                          <span className="font-bold">{row.dv}</span>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </div>

                <p className="mt-3 border-t-[3px] border-[#120C08] pt-2 text-[10px] leading-tight text-[#4A3F33]">
                  * The % Daily Value (DV) tells you how much a nutrient in a
                  serving of food contributes to a daily diet. 2,000 calories a
                  day is used for general nutrition advice.
                </p>
              </div>
            </div>
          </div>

          {/* Click hint below deck */}
          <p
            className="mt-8 text-center text-[12px] uppercase tracking-[0.14em] text-[#F5E4C8]/60"
            style={{ fontFamily: INTER_TIGHT }}
          >
            Click the card behind or switch tabs to flip
          </p>
        </div>
      </div>

      <style>{`
        @keyframes drawEllipse {
          to { stroke-dashoffset: 0; }
        }
      `}</style>
    </section>
  );
}
