"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import {
  ChevronDown,
  CircleHelp,
  Lock,
  Search,
} from "lucide-react";
import { useAuth, useRequireAuth } from "@/components/auth-provider";
import { useCart } from "@/components/cart-provider";
import { CheckoutLogo } from "@/components/checkout-logo";
import { cn } from "@/lib/utils";

type PaymentMethod = "card" | "shop-pay" | "apple-pay" | "paypal";

const US_STATES = [
  "Alabama",
  "Alaska",
  "Arizona",
  "Arkansas",
  "California",
  "Colorado",
  "Connecticut",
  "Delaware",
  "Florida",
  "Georgia",
  "Hawaii",
  "Idaho",
  "Illinois",
  "Indiana",
  "Iowa",
  "Kansas",
  "Kentucky",
  "Louisiana",
  "Maine",
  "Maryland",
  "Massachusetts",
  "Michigan",
  "Minnesota",
  "Mississippi",
  "Missouri",
  "Montana",
  "Nebraska",
  "Nevada",
  "New Hampshire",
  "New Jersey",
  "New Mexico",
  "New York",
  "North Carolina",
  "North Dakota",
  "Ohio",
  "Oklahoma",
  "Oregon",
  "Pennsylvania",
  "Rhode Island",
  "South Carolina",
  "South Dakota",
  "Tennessee",
  "Texas",
  "Utah",
  "Vermont",
  "Virginia",
  "Washington",
  "West Virginia",
  "Wisconsin",
  "Wyoming",
];

const expressButtonClass =
  "inline-flex h-[54px] items-center justify-center rounded-[10px] transition-[filter,transform] duration-150 hover:brightness-105 active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5E4C7] motion-reduce:transition-none sm:h-[60px]";

function ShopPayMark({ onPurple = false }: { onPurple?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex items-center leading-none",
        onPurple ? "text-white" : "text-[#b3a1ff]",
      )}
    >
      <span
        className={cn(
          "font-bold lowercase tracking-[-0.04em]",
          onPurple ? "text-[18px] sm:text-[26px]" : "text-[17px]",
        )}
        style={{ fontFamily: "var(--font-inter), Inter, sans-serif" }}
      >
        shop
      </span>
      <span
        className={cn(
          "ml-1 rounded-[4px] font-bold lowercase leading-none",
          onPurple
            ? "bg-white px-1.5 py-1 text-[11px] text-[#5A31F4] sm:px-2 sm:py-1.5 sm:text-[15px]"
            : "bg-[#6f52f5] px-1.5 py-0.5 text-[11px] text-white",
        )}
      >
        Pay
      </span>
    </span>
  );
}

function PayPalWordmark({ onYellow = false }: { onYellow?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "font-bold italic leading-none tracking-[-0.04em]",
        onYellow ? "text-[19px] sm:text-[27px]" : "text-[18px]",
      )}
      style={{ fontFamily: "var(--font-inter), Inter, sans-serif" }}
    >
      <span className={onYellow ? "text-[#003087]" : "text-[#F5E4C7]"}>
        Pay
      </span>
      <span className={onYellow ? "text-[#009CDE]" : "text-[#F5E4C7]"}>
        Pal
      </span>
    </span>
  );
}

function GooglePayMark() {
  return (
    <span className="inline-flex items-center gap-1 leading-none" aria-hidden="true">
      <svg viewBox="0 0 48 48" className="h-[19px] w-[19px] sm:h-[25px] sm:w-[25px]">
        <path
          fill="#FFC107"
          d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.6 6.1 29.6 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"
        />
        <path
          fill="#FF3D00"
          d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.6 6.1 29.6 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
        />
        <path
          fill="#4CAF50"
          d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"
        />
        <path
          fill="#1976D2"
          d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.3 4.2-4.2 5.6l6.2 5.2C37 39 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"
        />
      </svg>
      <span
        className="text-[19px] font-medium leading-none text-[#5F6368] sm:text-[26px]"
        style={{ fontFamily: "var(--font-inter), Inter, sans-serif" }}
      >
        Pay
      </span>
    </span>
  );
}

function ApplePayBadge() {
  return (
    <span
      aria-hidden="true"
      className="inline-flex h-[26px] items-center gap-1 rounded-[5px] bg-white px-2 text-[#100B06]"
    >
      <svg viewBox="0 0 24 24" className="h-[14px] w-[14px] fill-current">
        <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
      </svg>
      <span className="text-[14px] font-semibold leading-none tracking-[-0.02em]">
        Pay
      </span>
    </span>
  );
}

function VisaMark() {
  return (
    <span
      aria-hidden="true"
      className="inline-flex h-[25px] w-[38px] items-center justify-center rounded-[4px] bg-[#1434CB] text-[11px] font-bold italic leading-none tracking-[-0.03em] text-white"
      style={{ fontFamily: "var(--font-inter), Inter, sans-serif" }}
    >
      VISA
    </span>
  );
}

function MastercardMark() {
  return (
    <span
      aria-hidden="true"
      className="inline-flex h-[25px] w-[38px] items-center justify-center rounded-[4px] bg-[#1a1a1a]"
    >
      <span className="h-[13px] w-[13px] rounded-full bg-[#EB001B]" />
      <span className="-ml-1.5 h-[13px] w-[13px] rounded-full bg-[#F79E1B] opacity-90 mix-blend-screen" />
    </span>
  );
}

function AmexMark() {
  return (
    <span
      aria-hidden="true"
      className="inline-flex h-[25px] w-[42px] items-center justify-center rounded-[4px] bg-[#1F72CD] text-[10px] font-extrabold leading-none tracking-[-0.04em] text-white"
      style={{ fontFamily: "var(--font-inter), Inter, sans-serif" }}
    >
      AMEX
    </span>
  );
}

function MoreCardsMark() {
  return (
    <span
      aria-hidden="true"
      className="inline-flex h-[25px] w-[28px] items-center justify-center rounded-[4px] bg-[#2b2622] text-[11px] font-medium leading-none text-white"
    >
      +5
    </span>
  );
}

type PaymentOptionProps = {
  value: PaymentMethod;
  selected: boolean;
  onSelect: (value: PaymentMethod) => void;
  label: string;
  subtitle?: string;
  trailing: ReactNode;
  divided: boolean;
};

function PaymentOption({
  value,
  selected,
  onSelect,
  label,
  subtitle,
  trailing,
  divided,
}: PaymentOptionProps) {
  return (
    <div
      className={cn(
        "relative",
        selected
          ? "z-10 -m-px rounded-[10px] border border-[#F5E4C7] bg-[#100B06]"
          : divided && "border-t border-[#403932]",
      )}
    >
      <label className="flex min-h-[64px] cursor-pointer items-center gap-3 px-4 py-3">
        <input
          type="radio"
          name="payment-method"
          value={value}
          checked={selected}
          onChange={() => onSelect(value)}
          className="checkout-radio"
        />
        <span className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1">
          <span className="checkout-strong text-[18px] leading-[1.2] text-white">
            {label}
          </span>
          {subtitle && (
            <span className="text-[15px] leading-[1.3] text-[#adacaa] sm:text-[16px]">
              · {subtitle}
            </span>
          )}
        </span>
        <span className="ml-auto flex shrink-0 items-center">{trailing}</span>
      </label>
    </div>
  );
}

export function CheckoutForm() {
  const requireAuth = useRequireAuth();
  const { user } = useAuth();
  const { items: cartItems } = useCart();
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("card");
  const [stateValue, setStateValue] = useState("");
  const [saveInfoVisible, setSaveInfoVisible] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [orderNotice, setOrderNotice] = useState<string | null>(null);

  const showExpressNotice = (message: string) => {
    setNotice(message);
  };

  const handleExpressClick = async (message: string) => {
    if (!(await requireAuth())) return;
    showExpressNotice(message);
  };

  const handleSignInClick = async () => {
    if (!(await requireAuth())) return;
    showExpressNotice(
      user?.email ? `Signed in as ${user.email}.` : "You're signed in.",
    );
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!(await requireAuth())) return;
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cartItems.map((i) => ({
            id: i.id,
            name: i.name,
            price: i.price,
            quantity: i.quantity,
            image: i.image,
          })),
        }),
      });
      if (res.ok) {
        setOrderNotice(
          "Order saved. Online payment isn't connected yet — please contact us to finish your order.",
        );
      } else {
        setOrderNotice("Could not save your order. Please try again.");
      }
    } catch {
      setOrderNotice("Could not save your order. Please try again.");
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate={false}
      className="min-w-0 lg:col-start-1 lg:row-start-1"
    >
      <div className="hidden justify-center pt-[9px] lg:flex">
        <CheckoutLogo imageClassName="h-[192px]" />
      </div>

      <div className="mt-7 text-center text-[18px] leading-none text-[#adacaa] lg:mt-[32px]">
        Express checkout
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2.5 sm:gap-3 lg:mt-[18px]">
        <button
          type="button"
          onClick={() =>
            handleExpressClick(
              "Express checkout isn't available yet. Please use the form below.",
            )
          }
          aria-label="Express checkout with Shop Pay"
          className={cn(expressButtonClass, "bg-[#5A31F4] px-2")}
        >
          <ShopPayMark onPurple />
        </button>
        <button
          type="button"
          onClick={() =>
            handleExpressClick(
              "Express checkout isn't available yet. Please use the form below.",
            )
          }
          aria-label="Express checkout with PayPal"
          className={cn(expressButtonClass, "bg-[#FFC439] px-2")}
        >
          <PayPalWordmark onYellow />
        </button>
        <button
          type="button"
          onClick={() =>
            handleExpressClick(
              "Express checkout isn't available yet. Please use the form below.",
            )
          }
          aria-label="Express checkout with Google Pay"
          className={cn(expressButtonClass, "bg-white px-2")}
        >
          <GooglePayMark />
        </button>
      </div>
      {notice && (
        <p
          role="status"
          aria-live="polite"
          className="mt-2 text-center text-[13px] leading-[1.35] text-[#adacaa]"
        >
          {notice}
        </p>
      )}

      <div className="mt-7 flex items-center gap-4 text-[16px] leading-none text-[#adacaa]">
        <span aria-hidden="true" className="h-px flex-1 bg-[#403932]" />
        <span>OR</span>
        <span aria-hidden="true" className="h-px flex-1 bg-[#403932]" />
      </div>

      {/* Contact */}
      <section aria-labelledby="checkout-contact-heading" className="mt-8">
        <div className="flex items-baseline justify-between gap-4">
          <h2
            id="checkout-contact-heading"
            className="checkout-heading text-[24px] leading-[1.25] text-white"
          >
            Contact
          </h2>
          <button
            type="button"
            onClick={handleSignInClick}
            className="rounded-[4px] text-[18px] leading-[1.25] text-[#F5E4C7] transition-colors hover:text-white hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F5E4C7]"
          >
            Sign in
          </button>
        </div>

        <div className="relative mt-4">
          <label htmlFor="checkout-email" className="sr-only">
            Email or mobile phone number
          </label>
          <input
            id="checkout-email"
            name="email"
            type="text"
            inputMode="email"
            autoComplete="email"
            required
            placeholder="Email or mobile phone number"
            className="checkout-input checkout-input--icon"
          />
          <CircleHelp
            aria-hidden="true"
            strokeWidth={1.7}
            className="pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#adacaa]"
          />
        </div>

        <label className="mt-[22px] inline-flex w-fit cursor-pointer items-center gap-3">
          <input type="checkbox" name="news-email" className="checkout-checkbox" />
          <span className="text-[18px] leading-[1.3] text-white">
            Email me with news and offers
          </span>
        </label>
      </section>

      {/* Delivery */}
      <section aria-labelledby="checkout-delivery-heading" className="mt-[34px]">
        <h2
          id="checkout-delivery-heading"
          className="checkout-heading text-[24px] leading-[1.25] text-white"
        >
          Delivery
        </h2>

        <div className="mt-4 flex flex-col gap-[13px]">
          <div className="relative">
            <label
              htmlFor="checkout-country"
              className="pointer-events-none absolute left-4 top-[9px] z-10 text-[12px] leading-none text-[#adacaa]"
            >
              Country/Region
            </label>
            <select
              id="checkout-country"
              name="country"
              defaultValue="United States"
              autoComplete="country-name"
              className="checkout-input checkout-input--select checkout-input--country"
            >
              <option value="United States">United States</option>
              <option value="Canada">Canada</option>
            </select>
            <ChevronDown
              aria-hidden="true"
              strokeWidth={1.7}
              className="pointer-events-none absolute right-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#adacaa]"
            />
          </div>

          <div className="grid grid-cols-2 gap-[13px]">
            <div>
              <label htmlFor="checkout-first-name" className="sr-only">
                First name (optional)
              </label>
              <input
                id="checkout-first-name"
                name="firstName"
                type="text"
                autoComplete="given-name"
                placeholder="First name (optional)"
                className="checkout-input"
              />
            </div>
            <div>
              <label htmlFor="checkout-last-name" className="sr-only">
                Last name
              </label>
              <input
                id="checkout-last-name"
                name="lastName"
                type="text"
                autoComplete="family-name"
                required
                placeholder="Last name"
                className="checkout-input"
              />
            </div>
          </div>

          <div className="relative">
            <label htmlFor="checkout-address" className="sr-only">
              Address
            </label>
            <input
              id="checkout-address"
              name="address"
              type="text"
              autoComplete="address-line1"
              required
              placeholder="Address"
              className="checkout-input checkout-input--icon"
            />
            <Search
              aria-hidden="true"
              strokeWidth={1.7}
              className="pointer-events-none absolute right-4 top-1/2 h-[19px] w-[19px] -translate-y-1/2 text-[#adacaa]"
            />
          </div>

          <div>
            <label htmlFor="checkout-apartment" className="sr-only">
              Apartment, suite, etc. (optional)
            </label>
            <input
              id="checkout-apartment"
              name="apartment"
              type="text"
              autoComplete="address-line2"
              placeholder="Apartment, suite, etc. (optional)"
              className="checkout-input"
            />
          </div>

          <div className="grid grid-cols-3 gap-[13px]">
            <div>
              <label htmlFor="checkout-city" className="sr-only">
                City
              </label>
              <input
                id="checkout-city"
                name="city"
                type="text"
                autoComplete="address-level2"
                required
                placeholder="City"
                className="checkout-input"
              />
            </div>
            <div className="relative">
              <label htmlFor="checkout-state" className="sr-only">
                State
              </label>
              <select
                id="checkout-state"
                name="state"
                required
                autoComplete="address-level1"
                value={stateValue}
                onChange={(event) => setStateValue(event.target.value)}
                className={cn(
                  "checkout-input checkout-input--select",
                  !stateValue && "checkout-input--placeholder",
                )}
              >
                <option value="">State</option>
                {US_STATES.map((state) => (
                  <option key={state} value={state}>
                    {state}
                  </option>
                ))}
              </select>
              <ChevronDown
                aria-hidden="true"
                strokeWidth={1.7}
                className="pointer-events-none absolute right-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#adacaa]"
              />
            </div>
            <div>
              <label htmlFor="checkout-zip" className="sr-only">
                ZIP code
              </label>
              <input
                id="checkout-zip"
                name="zip"
                type="text"
                inputMode="numeric"
                autoComplete="postal-code"
                required
                placeholder="ZIP code"
                className="checkout-input"
              />
            </div>
          </div>
        </div>

        <label className="mt-[22px] inline-flex w-fit cursor-pointer items-center gap-3">
          <input type="checkbox" name="news-text" className="checkout-checkbox" />
          <span className="text-[18px] leading-[1.3] text-white">
            Text me with news and offers
          </span>
        </label>
      </section>

      {/* Shipping method */}
      <section aria-labelledby="checkout-shipping-heading" className="mt-8">
        <h2
          id="checkout-shipping-heading"
          className="checkout-heading text-[20px] leading-[1.25] text-white"
        >
          Shipping method
        </h2>
        <div className="mt-5 flex min-h-[64px] items-center justify-center rounded-[10px] bg-[#251D13] px-4 py-4 text-center text-[16px] leading-[1.35] text-[#adacaa]">
          Enter your shipping address to view available shipping methods.
        </div>
      </section>

      {/* Payment */}
      <section aria-labelledby="checkout-payment-heading" className="mt-10">
        <h2
          id="checkout-payment-heading"
          className="checkout-heading text-[24px] leading-[1.25] text-white"
        >
          Payment
        </h2>
        <p className="mt-1.5 text-[16px] leading-[1.4] text-[#adacaa]">
          All transactions are secure and encrypted.
        </p>

        <div className="mt-4 overflow-hidden rounded-[10px] border border-[#403932] bg-[#100B06]">
          <div
            className={cn(
              "relative",
              paymentMethod === "card" &&
                "z-10 -mx-px -mt-px rounded-t-[10px] border border-b-0 border-[#F5E4C7] bg-[#100B06]",
            )}
          >
            <label className="flex min-h-[66px] cursor-pointer items-center gap-3 px-4 py-3">
              <input
                type="radio"
                name="payment-method"
                value="card"
                checked={paymentMethod === "card"}
                onChange={() => setPaymentMethod("card")}
                className="checkout-radio"
              />
              <span className="checkout-strong text-[18px] leading-[1.2] text-white">
                Credit card
              </span>
              <span
                aria-hidden="true"
                className="ml-auto flex shrink-0 items-center gap-1.5"
              >
                <VisaMark />
                <MastercardMark />
                <AmexMark />
                <MoreCardsMark />
              </span>
            </label>
          </div>

          {paymentMethod === "card" && (
            <div className="px-[18px] pb-5 pt-[18px]">
              <div className="flex flex-col gap-[13px]">
                <div className="relative">
                  <label htmlFor="checkout-card-number" className="sr-only">
                    Card number
                  </label>
                  <input
                    id="checkout-card-number"
                    name="cardNumber"
                    type="text"
                    inputMode="numeric"
                    autoComplete="cc-number"
                    required
                    placeholder="Card number"
                    className="checkout-input checkout-input--icon"
                  />
                  <Lock
                    aria-hidden="true"
                    strokeWidth={1.7}
                    className="pointer-events-none absolute right-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#adacaa]"
                  />
                </div>

                <div className="grid grid-cols-1 gap-[13px] sm:grid-cols-2">
                  <div>
                    <label htmlFor="checkout-card-exp" className="sr-only">
                      Expiration date (MM / YY)
                    </label>
                    <input
                      id="checkout-card-exp"
                      name="cardExpiry"
                      type="text"
                      inputMode="numeric"
                      autoComplete="cc-exp"
                      required
                      placeholder="Expiration date (MM / YY)"
                      className="checkout-input"
                    />
                  </div>
                  <div className="relative">
                    <label htmlFor="checkout-card-cvc" className="sr-only">
                      Security code
                    </label>
                    <input
                      id="checkout-card-cvc"
                      name="cardCvc"
                      type="text"
                      inputMode="numeric"
                      autoComplete="cc-csc"
                      required
                      placeholder="Security code"
                      className="checkout-input checkout-input--icon"
                    />
                    <CircleHelp
                      aria-hidden="true"
                      strokeWidth={1.7}
                      className="pointer-events-none absolute right-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#adacaa]"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="checkout-card-name" className="sr-only">
                    Name on card
                  </label>
                  <input
                    id="checkout-card-name"
                    name="cardName"
                    type="text"
                    autoComplete="cc-name"
                    required
                    placeholder="Name on card"
                    className="checkout-input"
                  />
                </div>
              </div>

              <label className="mt-5 inline-flex w-fit cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  name="billing-same"
                  defaultChecked
                  className="checkout-checkbox"
                />
                <span className="text-[18px] leading-[1.3] text-white">
                  Use shipping address as billing address
                </span>
              </label>
            </div>
          )}

          <div className="border-t border-[#403932]">
            <PaymentOption
              value="shop-pay"
              selected={paymentMethod === "shop-pay"}
              onSelect={setPaymentMethod}
              label="Shop Pay"
              subtitle="Pay in full or in installments"
              trailing={<ShopPayMark />}
              divided={false}
            />
            <PaymentOption
              value="apple-pay"
              selected={paymentMethod === "apple-pay"}
              onSelect={setPaymentMethod}
              label="Apple Pay"
              trailing={<ApplePayBadge />}
              divided
            />
            <PaymentOption
              value="paypal"
              selected={paymentMethod === "paypal"}
              onSelect={setPaymentMethod}
              label="PayPal"
              trailing={<PayPalWordmark />}
              divided
            />
          </div>
        </div>
      </section>

      {/* Save my information */}
      {saveInfoVisible && (
        <div className="mt-[70px] flex items-center justify-between gap-6">
          <div className="min-w-0">
            <p className="checkout-heading text-[18px] font-bold leading-[1.35] text-white">
              Save my information for a faster checkout
            </p>
            <p className="mt-1 text-[14px] leading-[1.35] text-[#adacaa]">
              By paying, you agree to create a Shop account subject to Shop&apos;s{" "}
              <span className="underline underline-offset-2">Terms</span> and{" "}
              <span className="underline underline-offset-2">Privacy Policy</span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSaveInfoVisible(false)}
            className="inline-flex h-[52px] shrink-0 items-center justify-center rounded-[10px] border border-[#403932] px-6 text-[16px] font-semibold text-white transition-colors hover:border-[#F5E4C7] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5E4C7]"
          >
            Not now
          </button>
        </div>
      )}

      <button
        type="submit"
        className="mt-[68px] inline-flex h-[60px] w-full items-center justify-center rounded-[10px] bg-[#F5E4C7] px-6 text-[18px] font-medium text-[#100B06] transition-[filter,transform] duration-150 hover:brightness-95 active:scale-[0.995] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F5E4C7] motion-reduce:transition-none"
      >
        Pay now
      </button>
      {orderNotice && (
        <p
          role="status"
          aria-live="polite"
          className="mt-4 rounded-[10px] border border-[#403932] px-4 py-3 text-[15px] leading-[1.4] text-[#d6d3cf]"
        >
          {orderNotice}
        </p>
      )}

      <p className="mt-20 text-[16px] leading-[1.4] text-[#F5E4C7]">
        Terms and policies
      </p>
    </form>
  );
}
