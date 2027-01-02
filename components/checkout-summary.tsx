"use client";


import { useEffect, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import { ArrowDown, Tag } from "lucide-react";
import { useRequireAuth } from "@/components/auth-provider";
import { useCart } from "@/components/cart-provider";
import {
  PRODUCT_COLORS,
  PRODUCT_IMAGES,
  formatMoney,
  getCartPricing,
} from "@/lib/cart-pricing";

/**
 * Sticky order summary shown on the right of the checkout (and on top of the
 * form on smaller screens). Reads the shared cart so every product added from
 * the shop, product pages or build-a-pack appears here with its quantity,
 * line pricing and the 3-pack savings applied.
 */
export function CheckoutSummary() {
  const requireAuth = useRequireAuth();
  const { items } = useCart();
  const pricing = getCartPricing(items);
  const { totalQuantity, savingsCents, totalCents, lineItems } = pricing;

  const listRef = useRef<HTMLDivElement>(null);
  const [showScrollHint, setShowScrollHint] = useState(false);
  const [discountCode, setDiscountCode] = useState("");
  const [discountMessage, setDiscountMessage] = useState<string | null>(null);

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;

    const update = () => {
      const remaining = el.scrollHeight - el.scrollTop - el.clientHeight;
      setShowScrollHint(remaining > 8);
    };

    update();
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    const observer =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(update) : null;
    observer?.observe(el);

    return () => {
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      observer?.disconnect();
    };
  }, [items]);

  const handleScrollHint = () => {
    const el = listRef.current;
    if (!el) return;
    const reduce = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    el.scrollBy({
      top: Math.max(el.clientHeight * 0.7, 220),
      behavior: reduce ? "auto" : "smooth",
    });
  };

  const handleDiscountSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!(await requireAuth())) return;
    if (!discountCode.trim()) return;
    setDiscountMessage("Discount codes aren't available at this time.");
  };

  return (
    <aside
      aria-label="Order summary"
      className="min-w-0 lg:col-start-2 lg:row-start-1 lg:sticky lg:top-3 lg:self-start"
    >
      <h2 className="sr-only">Order summary</h2>

      <div className="relative">
        <div
          ref={listRef}
          className="checkout-summary-scroll max-h-[300px] overflow-y-auto overscroll-contain sm:max-h-[356px]"
        >
          <ul className="flex flex-col gap-5 py-2.5 pr-2">
            {items.map((item, index) => {
              const line = lineItems[index];
              const hasSavings = line.savingsCents > 0;
              const background = PRODUCT_COLORS[item.id] ?? "#3A2F24";
              const thumbnail = PRODUCT_IMAGES[item.id];

              return (
                <li key={item.id} className="flex items-start gap-[21px]">
                  <div
                    className="relative h-20 w-20 shrink-0 overflow-visible rounded-[10px] border border-[#F5E4C7]/80"
                    style={{ backgroundColor: background }}
                  >
                    {thumbnail ? (
                      <Image
                        src={thumbnail}
                        alt=""
                        fill
                        sizes="80px"
                        draggable={false}
                        className="select-none rounded-[9px] object-cover"
                      />
                    ) : (
                      <img
                        src={item.image}
                        alt=""
                        width={80}
                        height={80}
                        draggable={false}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full select-none rounded-[9px] object-contain p-1.5"
                      />
                    )}
                    <span
                      aria-hidden="true"
                      className="absolute -right-2 -top-2 inline-flex h-6 min-w-6 items-center justify-center rounded-full border border-white/80 bg-[#8b8783] px-1 text-[13px] font-bold leading-none text-white"
                    >
                      {item.quantity}
                    </span>
                    <span className="sr-only">
                      Quantity: {item.quantity}.
                    </span>
                  </div>

                  <div className="relative min-w-0 flex-1 pt-[7px]">
                    <p className="pr-[72px] text-[18px] font-medium leading-[1.25] text-white">
                      {item.name}
                    </p>
                    <div className="absolute right-0 top-[9px] flex flex-col items-end gap-[6px] text-right">
                      {hasSavings && (
                        <span className="text-[14px] leading-none text-[#adacaa] line-through">
                          {formatMoney(line.originalCents)}
                        </span>
                      )}
                      <span className="text-[16px] font-medium leading-none text-white">
                        {formatMoney(line.totalCents)}
                      </span>
                    </div>
                    <p className="mt-1 text-[14px] leading-[1.25] text-[#adacaa]">
                      1 bottle (16oz)
                    </p>
                    {hasSavings && (
                      <p className="mt-[2px] flex items-center gap-1.5 text-[14px] leading-[1.2] text-[#d6d3cf]">
                        <Tag
                          aria-hidden="true"
                          strokeWidth={1.8}
                          className="h-[15px] w-[15px] shrink-0"
                        />
                        <span className="tracking-[0.01em]">
                          3 PACK COMBO SALE (-{formatMoney(line.savingsCents)})
                        </span>
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        {showScrollHint && (
          <button
            type="button"
            onClick={handleScrollHint}
            className="absolute bottom-[18px] left-1/2 z-10 inline-flex -translate-x-1/2 items-center gap-2.5 whitespace-nowrap rounded-full bg-[#aaa59f] px-6 py-3 text-[15px] font-medium leading-none text-[#1a1510] shadow-[0_4px_14px_rgba(0,0,0,0.35)] transition-colors hover:bg-[#c2bdb7] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5E4C7]"
          >
            Scroll for more items
            <ArrowDown
              aria-hidden="true"
              strokeWidth={2.2}
              className="h-4 w-4"
            />
          </button>
        )}
      </div>

      <form
        onSubmit={handleDiscountSubmit}
        className="mt-[26px] flex h-[60px] items-center rounded-[10px] border border-[#403932] bg-transparent transition-colors focus-within:border-[#F5E4C7]"
      >
        <label htmlFor="checkout-discount" className="sr-only">
          Discount code
        </label>
        <input
          id="checkout-discount"
          type="text"
          value={discountCode}
          onChange={(event) => {
            setDiscountCode(event.target.value);
            if (discountMessage) setDiscountMessage(null);
          }}
          placeholder="Discount code"
          autoComplete="off"
          className="h-full min-w-0 flex-1 bg-transparent pl-4 pr-2 text-[18px] text-white outline-none placeholder:text-[#adacaa]"
        />
        <button
          type="submit"
          disabled={!discountCode.trim()}
          className="mr-2 h-[42px] shrink-0 rounded-[8px] border border-[#403932] bg-[#221c16] px-4 text-[16px] font-medium text-[#878582] transition-colors enabled:text-white enabled:hover:border-[#F5E4C7] disabled:cursor-default"
        >
          Apply
        </button>
      </form>
      {discountMessage && (
        <p role="status" className="mt-2 text-[14px] text-[#adacaa]">
          {discountMessage}
        </p>
      )}

      <dl className="mt-6 space-y-2 text-[18px] leading-[1.45] text-white">
        <div className="flex items-baseline justify-between gap-4">
          <dt>
            Subtotal · {totalQuantity} {totalQuantity === 1 ? "item" : "items"}
          </dt>
          <dd>{formatMoney(totalCents)}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-4">
          <dt>Shipping</dt>
          <dd className="text-[#adacaa]">Enter shipping address</dd>
        </div>
      </dl>

      <div className="mt-5 flex items-baseline justify-between gap-4">
        <span className="checkout-heading text-[20px] font-bold leading-none">
          Total
        </span>
        <span className="flex items-baseline gap-2">
          <span className="text-[14px] text-[#adacaa]">INR</span>
          <span className="checkout-heading text-[20px] font-bold leading-none">
            {formatMoney(totalCents)}
          </span>
        </span>
      </div>

      {savingsCents > 0 && (
        <p className="mt-3 flex items-center gap-1.5 text-[15px] font-bold uppercase leading-none tracking-[0.02em] text-white">
          <Tag
            aria-hidden="true"
            strokeWidth={2}
            className="h-[15px] w-[15px] shrink-0"
          />
          TOTAL SAVINGS {formatMoney(savingsCents)}
        </p>
      )}
    </aside>
  );
}
