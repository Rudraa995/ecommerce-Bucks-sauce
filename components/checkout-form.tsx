"use client";


import { useEffect, useState, type FormEvent } from "react";
import {
  ChevronDown,
  CircleHelp,
  Lock,
  Search,
  X,
} from "lucide-react";
import Image from "next/image";
import { useAuth, useRequireAuth } from "@/components/auth-provider";
import { useCart } from "@/components/cart-provider";
import { CheckoutLogo } from "@/components/checkout-logo";
import { TermsPoliciesDialog } from "@/components/terms-policies-dialog";
import { cn } from "@/lib/utils";

const COUNTRIES = ["India"];

type PaymentMethod = "card" | "upi";

const INDIAN_STATES = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
  "Andaman and Nicobar Islands",
  "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Jammu and Kashmir",
  "Ladakh",
  "Lakshadweep",
  "Puducherry",
];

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

function PhonePeMark() {
  return (
    <span
      aria-hidden="true"
      className="inline-flex items-center leading-none text-white"
      style={{ fontFamily: "var(--font-inter), Inter, sans-serif" }}
    >
      <span className="text-[15px] font-bold tracking-[-0.02em]">PhonePe</span>
    </span>
  );
}

function PaytmMark() {
  return (
    <span
      aria-hidden="true"
      className="inline-flex items-center leading-none"
      style={{ fontFamily: "var(--font-inter), Inter, sans-serif" }}
    >
      <span className="text-[17px] font-bold tracking-[-0.03em] text-[#00BAF2]">
        Pay
      </span>
      <span className="text-[17px] font-bold tracking-[-0.03em] text-[#002970]">
        tm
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

function MoreCardsMark({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onClick();
      }}
      aria-label="View 5 more accepted card networks"
      aria-haspopup="dialog"
      className="inline-flex h-[25px] w-[28px] cursor-pointer items-center justify-center rounded-[4px] bg-[#2b2622] text-[11px] font-medium leading-none text-white transition-colors hover:bg-[#403932] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5E4C7]"
    >
      +5
    </button>
  );
}

function RuPayMark() {
  return (
    <span
      aria-hidden="true"
      className="inline-flex h-[30px] w-[62px] items-center justify-center rounded-[4px] bg-white text-[13px] font-extrabold italic leading-none tracking-[-0.03em]"
      style={{ fontFamily: "var(--font-inter), Inter, sans-serif" }}
    >
      <span className="text-[#097939]">Ru</span>
      <span className="text-[#F37021]">Pay</span>
    </span>
  );
}

function DiscoverMark() {
  return (
    <span
      aria-hidden="true"
      className="inline-flex h-[30px] w-[62px] items-center justify-center gap-1 rounded-[4px] bg-white text-[8px] font-extrabold uppercase leading-none tracking-[-0.02em] text-[#231F20]"
      style={{ fontFamily: "var(--font-inter), Inter, sans-serif" }}
    >
      Discover
      <span className="h-[8px] w-[8px] rounded-full bg-[#F58220]" />
    </span>
  );
}

function DinersClubMark() {
  return (
    <span
      aria-hidden="true"
      className="inline-flex h-[30px] w-[62px] flex-col items-center justify-center rounded-[4px] bg-[#0079BE] text-[8px] font-bold uppercase leading-[1.1] tracking-[-0.02em] text-white"
      style={{ fontFamily: "var(--font-inter), Inter, sans-serif" }}
    >
      <span>Diners</span>
      <span>Club</span>
    </span>
  );
}

function JcbMark() {
  return (
    <span
      aria-hidden="true"
      className="inline-flex h-[30px] w-[62px] items-center justify-center overflow-hidden rounded-[4px] bg-white text-[13px] font-extrabold italic leading-none"
      style={{ fontFamily: "var(--font-inter), Inter, sans-serif" }}
    >
      <span className="inline-flex h-full flex-1 items-center justify-center bg-[#0F6CB6] text-white">
        J
      </span>
      <span className="inline-flex h-full flex-1 items-center justify-center bg-[#E01F2D] text-white">
        C
      </span>
      <span className="inline-flex h-full flex-1 items-center justify-center bg-[#00A651] text-white">
        B
      </span>
    </span>
  );
}

function UnionPayMark() {
  return (
    <span
      aria-hidden="true"
      className="inline-flex h-[30px] w-[62px] items-center justify-center overflow-hidden rounded-[4px] text-[9px] font-extrabold italic leading-none text-white"
      style={{ fontFamily: "var(--font-inter), Inter, sans-serif" }}
    >
      <span className="inline-flex h-full flex-1 items-center justify-center bg-[#E21836]">
        Union
      </span>
      <span className="inline-flex h-full flex-1 items-center justify-center bg-[#00447C]">
        Pay
      </span>
    </span>
  );
}

const MORE_CARD_NETWORKS = [
  { name: "RuPay", Mark: RuPayMark },
  { name: "Discover", Mark: DiscoverMark },
  { name: "Diners Club", Mark: DinersClubMark },
  { name: "JCB", Mark: JcbMark },
  { name: "UnionPay", Mark: UnionPayMark },
];

export function CheckoutForm() {
  const requireAuth = useRequireAuth();
  const { user } = useAuth();
  const { items: cartItems } = useCart();
  const [stateValue, setStateValue] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("card");
  const [upiPopupOpen, setUpiPopupOpen] = useState(false);
  const [qrPopupOpen, setQrPopupOpen] = useState(false);
  const [moreCardsOpen, setMoreCardsOpen] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  const [orderNotice, setOrderNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!upiPopupOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setUpiPopupOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [upiPopupOpen]);

  useEffect(() => {
    if (!qrPopupOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setQrPopupOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [qrPopupOpen]);

  useEffect(() => {
    if (!moreCardsOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMoreCardsOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [moreCardsOpen]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!(await requireAuth())) return;
    try {
      const formData = new FormData(event.currentTarget);
      const read = (key: string) => {
        const value = formData.get(key);
        return typeof value === "string" ? value.trim() : "";
      };
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cartItems.map((i) => ({ id: i.id, quantity: i.quantity })),
          phone: read("mobileNumber") || user?.phoneNumber || undefined,
          email: user?.email,
          firstName: read("firstName"),
          lastName: read("lastName"),
          address: read("address"),
          apartment: read("apartment"),
          city: read("city"),
          state: read("state"),
          zip: read("zip"),
          country: read("country"),
          paymentMethod,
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


      {/* Delivery address */}
      <section aria-labelledby="checkout-delivery-heading" className="mt-[34px]">
        <h2
          id="checkout-delivery-heading"
          className="checkout-heading text-[24px] leading-[1.25] text-white"
        >
          Delivery address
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
              defaultValue="India"
              required
              autoComplete="country-name"
              className="checkout-input checkout-input--select checkout-input--country"
            >
              {COUNTRIES.map((country) => (
                <option key={country} value={country}>
                  {country}
                </option>
              ))}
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
                First name
              </label>
              <input
                id="checkout-first-name"
                name="firstName"
                type="text"
                autoComplete="given-name"
                required
                placeholder="First name"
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

          <div>
            <label htmlFor="checkout-mobile-number" className="sr-only">
              Mobile number
            </label>
            <input
              id="checkout-mobile-number"
              name="mobileNumber"
              type="tel"
              value={user?.phoneNumber ?? ""}
              disabled
              readOnly
              placeholder="Mobile number"
              className="checkout-input cursor-not-allowed opacity-70"
            />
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
              Apartment, suite, etc.
            </label>
            <input
              id="checkout-apartment"
              name="apartment"
              type="text"
              autoComplete="address-line2"
              required
              placeholder="Apartment, suite, etc."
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
                {INDIAN_STATES.map((state) => (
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
      </section>

      {/* Payment methods */}
      <section aria-labelledby="checkout-payment-heading" className="mt-10">
        <h2
          id="checkout-payment-heading"
          className="checkout-heading text-[24px] leading-[1.25] text-white"
        >
          Payment methods
        </h2>
        <p className="mt-1.5 text-[16px] leading-[1.4] text-[#adacaa]">
          All transactions are secure and encrypted.
        </p>

        <div className="mt-4 overflow-hidden rounded-[10px] border border-[#403932] bg-[#100B06]">
          <div
            className={cn(
              "relative",
              paymentMethod === "upi" &&
                "z-10 -mx-px -mt-px rounded-t-[10px] border border-b-0 border-[#F5E4C7] bg-[#100B06]",
            )}
          >
            <label className="flex min-h-[64px] cursor-pointer items-center gap-3 px-4 py-3">
              <input
                type="radio"
                name="payment-method"
                value="upi"
                checked={paymentMethod === "upi"}
                onChange={() => {
                  setPaymentMethod("upi");
                  setUpiPopupOpen(true);
                }}
                aria-haspopup="dialog"
                aria-expanded={upiPopupOpen}
                className="checkout-radio"
              />
              <span className="checkout-strong text-[18px] leading-[1.2] text-white">
                Pay by any UPI app
              </span>
            </label>
          </div>

          {paymentMethod === "upi" && (
            <div className="px-[18px] pb-4 pt-3">
              <button
                type="button"
                onClick={() => setUpiPopupOpen(true)}
                aria-haspopup="dialog"
                className="inline-flex h-[46px] items-center justify-center rounded-[10px] border border-[#403932] bg-[#1a140e] px-4 text-[16px] leading-none text-white transition-colors hover:border-[#F5E4C7] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5E4C7] motion-reduce:transition-none"
              >
                Choose UPI app
              </button>
            </div>
          )}

          <div className="border-t border-[#403932]">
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
                  onChange={() => {
                    setPaymentMethod("card");
                    setUpiPopupOpen(false);
                  }}
                  className="checkout-radio"
                />
                <span className="checkout-strong text-[18px] leading-[1.2] text-white">
                  Credit card or debit card
                </span>
                <span
                  aria-hidden="true"
                  className="ml-auto flex shrink-0 items-center gap-1.5"
                >
                  <VisaMark />
                  <MastercardMark />
                  <AmexMark />
                  <MoreCardsMark onClick={() => setMoreCardsOpen(true)} />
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
            </div>
            )}
          </div>
        </div>

        {upiPopupOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-5 py-6"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setUpiPopupOpen(false);
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="upi-popup-heading"
              className="w-full max-w-[380px] rounded-[10px] border border-[#403932] bg-[#100B06] p-5 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3
                    id="upi-popup-heading"
                    className="checkout-heading text-[22px] leading-[1.25] text-white"
                  >
                    Pay by any UPI app
                  </h3>
                  <p className="mt-1 text-[15px] leading-[1.4] text-[#adacaa]">
                    Choose a UPI app to continue.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setUpiPopupOpen(false)}
                  aria-label="Close UPI options"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] border border-[#403932] text-[#adacaa] transition-colors hover:border-[#F5E4C7] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5E4C7]"
                >
                  <X
                    aria-hidden="true"
                    strokeWidth={1.8}
                    className="h-[18px] w-[18px]"
                  />
                </button>
              </div>

              <div className="mt-5 grid grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => setUpiPopupOpen(false)}
                  aria-label="Pay with Google Pay (GPay)"
                  className="inline-flex h-[58px] items-center justify-center rounded-[10px] border border-[#403932] bg-white px-2 transition-[filter,transform] duration-150 hover:brightness-105 active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5E4C7] motion-reduce:transition-none"
                >
                  <GooglePayMark />
                </button>
                <button
                  type="button"
                  onClick={() => setUpiPopupOpen(false)}
                  aria-label="Pay with PhonePe"
                  className="inline-flex h-[58px] items-center justify-center rounded-[10px] border border-[#403932] bg-[#5F259F] px-2 transition-[filter,transform] duration-150 hover:brightness-110 active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5E4C7] motion-reduce:transition-none"
                >
                  <PhonePeMark />
                </button>
                <button
                  type="button"
                  onClick={() => setUpiPopupOpen(false)}
                  aria-label="Pay with Paytm"
                  className="inline-flex h-[58px] items-center justify-center rounded-[10px] border border-[#403932] bg-white px-2 transition-[filter,transform] duration-150 hover:brightness-105 active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5E4C7] motion-reduce:transition-none"
                >
                  <PaytmMark />
                </button>
              </div>

              <div className="mt-5 flex flex-col items-center gap-3">
                <div className="w-full border-t border-[#403932] pt-4 text-center text-[13px] uppercase tracking-[0.12em] text-[#adacaa]">
                  ---or---
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setUpiPopupOpen(false);
                    setQrPopupOpen(true);
                  }}
                  className="inline-flex h-11 w-full items-center justify-center rounded-[10px] border border-[#403932] px-4 text-[15px] font-medium text-[#F5E4C7] transition-colors hover:border-[#F5E4C7] hover:bg-[#F5E4C7]/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5E4C7]"
                >
                  Scan QR code
                </button>
              </div>
            </div>
          </div>
        )}

        {moreCardsOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-5 py-6"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setMoreCardsOpen(false);
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="more-cards-popup-heading"
              className="w-full max-w-[380px] rounded-[10px] border border-[#403932] bg-[#100B06] p-5 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3
                    id="more-cards-popup-heading"
                    className="checkout-heading text-[22px] leading-[1.25] text-white"
                  >
                    More accepted cards
                  </h3>
                  <p className="mt-1 text-[15px] leading-[1.4] text-[#adacaa]">
                    We also accept these card networks.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setMoreCardsOpen(false)}
                  aria-label="Close more card networks"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] border border-[#403932] text-[#adacaa] transition-colors hover:border-[#F5E4C7] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5E4C7]"
                >
                  <X
                    aria-hidden="true"
                    strokeWidth={1.8}
                    className="h-[18px] w-[18px]"
                  />
                </button>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-2.5">
                {MORE_CARD_NETWORKS.map(({ name, Mark }) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => {
                      setPaymentMethod("card");
                      setUpiPopupOpen(false);
                      setMoreCardsOpen(false);
                    }}
                    aria-label={`Pay with ${name}`}
                    className="inline-flex h-[58px] items-center justify-center gap-2 rounded-[10px] border border-[#403932] bg-[#1a140e] px-3 text-[13px] font-medium text-white transition-[filter,transform] duration-150 hover:border-[#F5E4C7] active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5E4C7] motion-reduce:transition-none"
                  >
                    <Mark />
                    <span className="sr-only">{name}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {qrPopupOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-5 py-6"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setQrPopupOpen(false);
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="qr-popup-heading"
              className="w-full max-w-[360px] rounded-[10px] border border-[#403932] bg-[#100B06] p-5 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-4">
                <h3
                  id="qr-popup-heading"
                  className="checkout-heading text-[22px] leading-[1.25] text-white"
                >
                  Scan QR code
                </h3>
                <button
                  type="button"
                  onClick={() => setQrPopupOpen(false)}
                  aria-label="Close QR code"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] border border-[#403932] text-[#adacaa] transition-colors hover:border-[#F5E4C7] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5E4C7]"
                >
                  <X
                    aria-hidden="true"
                    strokeWidth={1.8}
                    className="h-[18px] w-[18px]"
                  />
                </button>
              </div>
              <div className="mt-5 flex justify-center">
                <Image
                  src="/images/processed/qrcode.jpeg"
                  alt="UPI QR code"
                  width={260}
                  height={260}
                  className="h-auto w-full max-w-[260px] rounded-[8px] border border-[#403932] bg-white p-2"
                />
              </div>
            </div>
          </div>
        )}
      </section>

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

      <button
        type="button"
        onClick={() => setTermsOpen(true)}
        aria-haspopup="dialog"
        className="mt-20 text-[16px] leading-[1.4] text-[#F5E4C7] underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5E4C7]"
      >
        Terms and policies
      </button>

      {termsOpen && <TermsPoliciesDialog onClose={() => setTermsOpen(false)} />}
    </form>
  );
}
