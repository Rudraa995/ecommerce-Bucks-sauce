import type { Metadata } from "next";
import { AdminLoginForm } from "@/components/admin-login-form";
import { AdminRouteGuard } from "@/components/admin-route-guard";
import { CheckoutLogo } from "@/components/checkout-logo";

export const metadata: Metadata = {
  title: "Admin Login | Bucks Sauce",
  description: "Sign in to the Bucks Sauce admin panel.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminLoginPage() {
  return (
    <AdminRouteGuard mode="guest">
      <main
        id="main-content"
        className="admin-page relative min-h-svh overflow-hidden bg-[#0B0805] text-[#F5E4C7]"
      >
        <div
          aria-hidden="true"
          className="admin-grid-bg pointer-events-none absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_78%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-32 top-1/4 h-[420px] w-[420px] rounded-full bg-[#E3A018]/[0.09] blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-40 right-[-10%] h-[460px] w-[460px] rounded-full bg-[#2F6B3A]/[0.16] blur-3xl"
        />

        <header className="absolute left-4 top-4 z-20 sm:left-6 sm:top-6">
          <CheckoutLogo imageClassName="h-[72px] sm:h-[88px] lg:h-[96px]" />
        </header>

        <div className="relative z-10 mx-auto flex min-h-svh w-full max-w-[1200px] flex-col px-5 pb-8 pt-24 sm:px-8 sm:pt-28">
          <div className="flex flex-1 flex-col items-center justify-start pb-6 pt-2">
            <div className="flex w-full max-w-[460px] flex-col items-center">
              <div className="w-full rounded-[18px] border border-[#2E261D] bg-[#14100B]/92 p-6 shadow-[0_30px_90px_rgba(0,0,0,0.45)] backdrop-blur-sm sm:p-8 md:p-9">
                <p className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.2em] text-[#E3A018]">
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full bg-[#E3A018]"
                  />
                  Admin Access
                </p>
                <h1 className="checkout-heading mt-3 text-[clamp(1.9rem,5vw,2.35rem)] leading-[1.1] text-white">
                  Welcome Back, Admin
                </h1>
                <p className="mt-2.5 text-[15px] leading-[1.55] text-[#adacaa]">
                  Sign in to access your admin dashboard.
                </p>

                <div className="mt-7">
                  <AdminLoginForm />
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </AdminRouteGuard>
  );
}
