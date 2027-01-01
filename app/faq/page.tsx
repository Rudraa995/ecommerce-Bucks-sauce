import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "FAQ — Bucks Sauce",
  description: "Frequently asked questions about Bucks Sauce.",
};

const FAQS = [
  {
    question: "What makes Bucks Sauce different?",
    answer:
      "Every bottle is made in small batches with real fruit and peppers, no high-fructose corn syrup, no artificial additives, and no seed oils.",
  },
  {
    question: "How spicy are the sauces?",
    answer:
      "Each sauce has a heat level listed on its product page, ranging from mild and fruity to bold and fiery. Check the heat meter to pick your comfort zone.",
  },
  {
    question: "How should I store my sauce?",
    answer:
      "Store unopened bottles in a cool, dry place. Once opened, refrigerate and enjoy within a few months for the best flavour.",
  },
  {
    question: "Do you offer a 3-pack discount?",
    answer:
      "Yes. Any complete group of three bottles saves ₹50, and the discount is applied automatically in your cart and at checkout.",
  },
  {
    question: "Where do you ship?",
    answer:
      "We currently ship across India. Delivery details and timelines are confirmed after your order is placed.",
  },
  {
    question: "Can I order wholesale?",
    answer:
      "Absolutely. Visit our Wholesale page to become a retailer or stock Bucks Sauce in your store.",
  },
];

export default function FaqPage() {
  return (
    <main id="main-content" className="min-h-svh bg-[#100B06] px-5 pb-24 pt-28 text-[#F5E4C7] sm:px-8 lg:pt-36">
      <div className="mx-auto w-full max-w-3xl">
        <p className="text-center text-sm uppercase tracking-[0.25em] text-[#adacaa]">
          Need help?
        </p>
        <h1 className="mt-3 text-center font-display text-[clamp(2.5rem,7vw,5rem)] uppercase leading-[0.95]">
          Frequently Asked Questions
        </h1>

        <div className="mt-12 flex flex-col gap-3">
          {FAQS.map((faq) => (
            <details
              key={faq.question}
              className="group rounded-[10px] border border-[#403932] bg-[#15100A] px-5 py-4 open:border-[#F5E4C7]/40"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[18px] font-medium text-[#F5E4C7] marker:content-none">
                {faq.question}
                <span
                  aria-hidden="true"
                  className="shrink-0 text-[22px] leading-none text-[#adacaa] transition-transform duration-200 group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <p className="mt-3 text-[16px] leading-[1.55] text-[#adacaa]">
                {faq.answer}
              </p>
            </details>
          ))}
        </div>

        <div className="mt-12 text-center">
          <p className="text-[16px] text-[#adacaa]">Still have a question?</p>
          <Link
            href="/contact"
            className="mt-4 inline-flex h-12 items-center justify-center rounded-[10px] bg-[#F5E4C7] px-6 text-[16px] font-medium text-[#100B06] transition-[filter] hover:brightness-95"
          >
            Contact us
          </Link>
        </div>
      </div>
    </main>
  );
}