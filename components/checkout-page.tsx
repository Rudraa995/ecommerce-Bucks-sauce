"use client";


import Link from "next/link";
import { useCart } from "@/components/cart-provider";
import { CheckoutForm } from "@/components/checkout-form";
import { CheckoutLogo } from "@/components/checkout-logo";
import { CheckoutSummary } from "@/components/checkout-summary";

/**
 * Standalone checkout page opened from the cart drawer in a new tab. The cart
 * lives in localStorage (shared across tabs), so the order summary on the
 * right always reflects the products the customer added.
 */
export function CheckoutPage() {
  const { items, hydrated } = useCart();

  if (!hydrated) {
    return (
      <main
        id="main-content"
        className="checkout-page min-h-svh bg-[#100B06] text-white"
      >
        <p role="status" className="sr-only">
          Loading checkout
        </p>
      </main>
    );
  }

  if (items.length === 0) {
    return (
      <main
        id="main-content"
        className="checkout-page min-h-svh bg-[#100B06] text-white"
      >
        <h1 className="sr-only">Checkout</h1>
        <div className="mx-auto flex min-h-svh w-full max-w-[624px] flex-col items-center justify-center px-5 py-16 text-center">
          <CheckoutLogo imageClassName="h-[168px]" />
          <h2 className="checkout-heading mt-8 text-[32px] leading-[1.15] text-white">
            Your cart is empty
          </h2>
          <p className="mt-3 max-w-[420px] text-[17px] leading-[1.5] text-[#adacaa]">
            Add a bottle, or build a 3-pack and save ₹50, then your order
            summary will appear here.
          </p>
          <Link
            href="/shop"
            className="mt-8 inline-flex h-[56px] min-w-[240px] items-center justify-center rounded-[10px] bg-[#F5E4C7] px-8 text-[18px] font-medium text-[#100B06] transition-[filter,transform] duration-150 hover:brightness-95 active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F5E4C7] motion-reduce:transition-none"
          >
            Continue shopping
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main
      id="main-content"
      className="checkout-page min-h-svh bg-[#100B06] text-white"
    >
      <h1 className="sr-only">Checkout</h1>
      <div className="mx-auto w-full max-w-[1264px] px-5 pb-16 pt-3 lg:pb-24">
        <div className="flex justify-center pb-5 lg:hidden">
          <CheckoutLogo imageClassName="h-[120px]" />
        </div>

        <div className="grid grid-cols-1 gap-x-[100px] gap-y-10 lg:grid-cols-[minmax(0,624fr)_minmax(0,500fr)] lg:gap-y-0">
          {/* Order summary comes first in the DOM so it sits on top on mobile;
              on desktop CSS places it in the right-hand column. */}
          <CheckoutSummary />
          <CheckoutForm />
        </div>
      </div>
    </main>
  );
}
