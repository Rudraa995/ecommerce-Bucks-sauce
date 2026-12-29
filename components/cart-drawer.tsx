"use client";

import { useEffect } from "react";
import { Minus, Plus, X } from "lucide-react";
import { useCart } from "@/components/cart-provider";
import { cn } from "@/lib/utils";

const DISCOUNT_THRESHOLD = 3;
const DISCOUNT_PER_BOTTLE = 0.8;

const PRODUCT_COLORS: Record<string, string> = {
  "crushed-pineapple-02": "#BE8D3F",
  "crushed-habanero-garlic-03": "#F15726",
  "crushed-cherry-garlic-04": "#DA1F27",
  "smoked-peach-01": "#EF8F4A",
};

export function CartDrawer() {
  const {
    items,
    isOpen,
    closeCart,
    removeItem,
    setQuantity,
    totalQuantity,
    addedName,
    clearAdded,
  } = useCart();

  const discounted = totalQuantity >= DISCOUNT_THRESHOLD;

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeCart();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [isOpen, closeCart]);

  const total = items.reduce((sum, item) => {
    const unit = discounted ? item.price - DISCOUNT_PER_BOTTLE : item.price;
    return sum + unit * item.quantity;
  }, 0);

  return (
    <>
      {addedName && (
        <div className="fixed bottom-4 right-4 z-[60] rounded-[10px] border border-[#120C08] bg-[#F5E4C8] px-4 py-3 text-[#120C08] shadow-lg">
          <div className="flex items-center gap-3">
            <span className="font-bold">Successfully added to cart</span>
            <span className="text-sm">{addedName}</span>
            <button
              type="button"
              onClick={clearAdded}
              className="ml-2 font-bold"
              aria-label="Dismiss"
            >
              ×
            </button>
          </div>
        </div>
      )}
      {/* Overlay */}
      <div
        className={cn(
          "fixed inset-0 z-40 bg-black/60 transition-opacity duration-350",
          isOpen
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none",
        )}
        onClick={closeCart}
        aria-hidden="true"
      />

      {/* Drawer */}
      <aside
        className={cn(
          "fixed z-50 flex flex-col bg-[#F5E4C8] text-[#120C08] border border-[#120C08] transition-transform duration-[350ms] ease-out",
          "top-0 right-0 bottom-0 w-full",
          "md:top-[10px] md:right-[10px] md:bottom-[10px] md:w-[704px] md:rounded-[10px]",
          isOpen
            ? "translate-x-0 visible"
            : "translate-x-[calc(100%+20px)] invisible",
        )}
        aria-label="Cart"
      >
        {/* Close button */}
        <button
          type="button"
          onClick={closeCart}
          aria-label="Close cart"
          className="absolute top-[10px] right-[10px] z-10 flex h-[48px] w-[48px] items-center justify-center rounded-[10px] border border-[#120C08] bg-[#F5E4C8] text-[#120C08] font-display font-bold text-[20px] hover:bg-[#120C08] hover:text-[#F5E4C8]"
        >
          X
        </button>

        {/* Scrollable product list */}
        <div className="flex-1 overflow-y-auto px-[10px] pt-[10px] pb-[10px] [scrollbar-width:thin] [&::-webkit-scrollbar]:w-[4px] [&::-webkit-scrollbar-thumb]:bg-[#120C08]">
          {items.length === 0 ? (
            <div className="flex h-full items-center justify-center text-center text-[21px] text-[#6B5D4F]">
              No product added to cart
            </div>
          ) : (
            items.map((item) => {
              const unitPrice = discounted
                ? item.price - DISCOUNT_PER_BOTTLE
                : item.price;
              return (
                <div
                  key={item.id}
                  className="flex gap-[10px] p-[10px] border-b border-dashed border-[#C9B89C]"
                >
                  <div
                  className="h-[198px] w-[198px] max-md:h-[110px] max-md:w-[110px] shrink-0 overflow-hidden rounded-[10px] p-[8px] box-border"
                  style={{
                    backgroundColor: PRODUCT_COLORS[item.id] ?? "#F5E4C8",
                  }}
                >
                  <img
                    src={item.image}
                    alt={item.name}
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "contain",
                      objectPosition: "center",
                    }}
                  />
                </div>
                  <div className="flex flex-1 flex-col gap-1">
                    <div className="font-display font-bold uppercase leading-none text-[32px] max-md:text-[22px]">
                      {item.name}
                    </div>
                    <div className="font-sans text-[21px] max-md:text-[16px]">
                      1 bottle (16oz)
                    </div>
                    {discounted && (
                      <div className="font-sans text-[16px] text-[#6B5D4F] max-md:text-[13px]">
                        3 PACK COMBO SALE (-$0.80)
                      </div>
                    )}
                    <div className="mt-auto flex flex-wrap items-end justify-between gap-2">
                      <div className="flex items-center gap-[10px]">
                        <div className="flex h-[58px] w-[122px] max-md:h-[44px] max-md:w-[90px] items-center justify-between rounded-[10px] border border-[#120C08] px-3">
                          <button
                            type="button"
                            onClick={() =>
                              setQuantity(item.id, item.quantity - 1)
                            }
                            disabled={item.quantity <= 1}
                            className="font-bold"
                            aria-label="Decrease quantity"
                          >
                            -
                          </button>
                          <span className="font-sans text-[21px] max-md:text-[16px]">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setQuantity(item.id, item.quantity + 1)
                            }
                            aria-label="Increase quantity"
                          >
                            +
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          className="flex h-[58px] max-md:h-[44px] items-center rounded-[10px] border border-[#120C08] px-4"
                        >
                          Remove
                        </button>
                      </div>
                      <div className="flex flex-col items-end">
                        {discounted && (
                          <div className="text-[16px] text-[#6B5D4F] line-through max-md:text-[13px]">
                            ${item.price.toFixed(2)}
                          </div>
                        )}
                        <div className="text-[21px] font-bold max-md:text-[18px]">
                          ${unitPrice.toFixed(2)}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Summary */}
        <div className="shrink-0 px-[10px] pb-[10px]">
          <div className="border-t border-dashed border-[#C9B89C]" />
          <div className="flex h-[54px] items-center justify-between text-[21px] max-md:text-[16px]">
            <div className="flex items-center gap-2">
              <span className="text-[#F0582A]">★</span>
              <span>BEST VALUE</span>
            </div>
            <div>Buy a 3-pack and save</div>
          </div>
          <div className="border-t border-dashed border-[#C9B89C]" />
          <div className="flex h-[32px] items-center justify-between text-[21px] max-md:text-[16px]">
            <span>Shipping</span>
            <span>Calculated at Checkout</span>
          </div>
          <div className="flex h-[32px] items-center justify-between text-[26px] font-bold max-md:text-[20px]">
            <span>Total</span>
            <span>${total.toFixed(2)}</span>
          </div>
        </div>

        {/* Checkout area */}
        <div className="shrink-0 bg-[#120C08] p-[10px]">
          <button
            type="button"
            disabled={items.length === 0}
            onClick={() => {}}
            className={cn(
              "flex h-[72px] w-full items-center justify-between rounded-[10px] bg-[#F5E4C8] px-[20px] font-display font-bold uppercase text-[26px] max-md:text-[20px]",
              items.length === 0
                ? "cursor-not-allowed opacity-50"
                : "hover:brightness-105 active:scale-[0.99]",
            )}
          >
            <span>PROCEED TO CHECKOUT</span>
            <span>→</span>
          </button>
        </div>
      </aside>
    </>
  );
}