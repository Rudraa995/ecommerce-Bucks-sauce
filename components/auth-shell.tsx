import type { ReactNode } from "react";
import Link from "next/link";

import { CheckoutLogo } from "@/components/checkout-logo";

type AuthShellProps = {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
};

/** Standalone dark/cream account screen shared by login and signup. */
export function AuthShell({
  eyebrow = "Bucks Sauce Account",
  title,
  subtitle,
  children,
  footer,
}: AuthShellProps) {
  return (
    <main
      id="main-content"
      className="checkout-page relative min-h-svh overflow-hidden bg-[#100B06] text-white"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-32 -top-32 h-[360px] w-[360px] rounded-full bg-[#F5E4C7]/[0.07] blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-40 -left-32 h-[380px] w-[380px] rounded-full bg-[#E3A018]/[0.08] blur-3xl"
      />

      <header className="pointer-events-auto absolute left-4 top-4 z-20 sm:left-6 sm:top-6">
        <CheckoutLogo imageClassName="h-[96px] sm:h-[112px]" />
      </header>
      <div className="relative mx-auto flex min-h-svh w-full max-w-[560px] flex-col px-5 pb-10 pt-20 sm:px-6 sm:pt-24">

        <div className="flex flex-1 flex-col justify-center py-10">
          <section className="rounded-[16px] border border-[#403932] bg-[#15100A]/90 p-6 shadow-[0_24px_80px_rgba(0,0,0,0.4)] sm:p-9">
            <p className="text-[12px] font-medium uppercase tracking-[0.22em] text-[#F5E4C7]/80">
              {eyebrow}
            </p>
            <h1 className="checkout-heading mt-2 text-[clamp(2rem,8vw,2.6rem)] leading-[1.08] text-white">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-3 text-[15px] leading-[1.55] text-[#adacaa]">
                {subtitle}
              </p>
            )}

            <div className="mt-7">{children}</div>
          </section>

          {footer && (
            <div className="mt-6 text-center text-[15px] leading-[1.5] text-[#adacaa]">
              {footer}
            </div>
          )}
        </div>

        <p className="text-center text-[12px] leading-[1.5] text-[#adacaa]/70">
          Small-batch sauce. No shortcuts.
        </p>
      </div>
    </main>
  );
}
