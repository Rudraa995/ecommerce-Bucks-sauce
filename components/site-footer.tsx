"use client";


import { useState } from "react";
import Link from "next/link";
import { useRequireAuth } from "@/components/auth-provider";

const DISPLAY_FONT =
  '"Peperoncino Sans Custom", var(--font-anton), "Anton", sans-serif';

const FOOTER_LINKS = [
  { label: "Shop", href: "/shop" },
  { label: "Become a Retailer", href: "/wholesale" },
  { label: "About", href: "/about" },
  { label: "FAQ", href: "/faq" },
  { label: "Contact", href: "/contact" },
];

function PlayIcon() {
  return (
    <svg
      width="19"
      height="21"
      viewBox="0 0 19 21"
      fill="none"
      aria-hidden="true"
      className="h-4 w-4"
    >
      <path
        d="M3.4 2.3c0-1.1 1.2-1.8 2.2-1.2l11.5 7.1c1 .6 1 2.1 0 2.7l-11.5 7.1c-1 .6-2.2-.1-2.2-1.2V2.3Z"
        fill="currentColor"
      />
    </svg>
  );
}

function InstagramIcon() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="h-full w-full"
    >
      <path
        d="M12 2.163C15.204 2.163 15.584 2.175 16.85 2.233C20.102 2.381 21.621 3.924 21.769 7.152C21.827 8.417 21.838 8.797 21.838 12.001C21.838 15.206 21.826 15.585 21.769 16.85C21.62 20.075 20.105 21.621 16.85 21.769C15.584 21.827 15.206 21.839 12 21.839C8.796 21.839 8.416 21.827 7.151 21.769C3.891 21.62 2.38 20.07 2.232 16.849C2.174 15.584 2.162 15.205 2.162 12C2.162 8.796 2.175 8.417 2.232 7.151C2.381 3.924 3.896 2.38 7.151 2.232C8.417 2.175 8.796 2.163 12 2.163ZM12 0C8.741 0 8.333 0.014 7.053 0.072C2.695 0.272 0.273 2.69 0.073 7.052C0.014 8.333 0 8.741 0 12C0 15.259 0.014 15.668 0.072 16.948C0.272 21.306 2.69 23.728 7.052 23.928C8.333 23.986 8.741 24 12 24C15.259 24 15.668 23.986 16.948 23.928C21.302 23.728 23.73 21.31 23.927 16.948C23.986 15.668 24 15.259 24 12C24 8.741 23.986 8.333 23.928 7.053C23.732 2.699 21.311 0.273 16.949 0.073C15.668 0.014 15.259 0 12 0ZM12 5.838C8.597 5.838 5.838 8.597 5.838 12C5.838 15.403 8.597 18.163 12 18.163C15.403 18.163 18.162 15.404 18.162 12C18.162 8.597 15.403 5.838 12 5.838ZM12 16C9.791 16 8 14.21 8 12C8 9.791 9.791 8 12 8C14.209 8 16 9.791 16 12C16 14.21 14.209 16 12 16ZM18.406 4.155C17.61 4.155 16.965 4.8 16.965 5.595C16.965 6.39 17.61 7.035 18.406 7.035C19.201 7.035 19.845 6.39 19.845 5.595C19.845 4.8 19.201 4.155 18.406 4.155Z"
        fill="currentColor"
      />
    </svg>
  );
}

function FacebookIcon() {
  return (
    <svg
      width="13"
      height="26"
      viewBox="0 0 13 26"
      fill="none"
      aria-hidden="true"
      className="h-full w-full"
    >
      <path
        d="M13 0.00472749L9.3884 0C5.88605 0 3.62361 2.51018 3.62361 6.39955V9.34818H0V14.6841H3.62361L3.61924 26H8.68924L8.69361 14.6841H12.8514L12.8482 9.34936H8.69361V6.84745C8.69361 5.64436 8.95689 5.03573 10.4044 5.03573L12.9891 5.03454L13 0.00472749Z"
        fill="currentColor"
      />
    </svg>
  );
}

function BuzzworthyLogo() {
  return (
    <svg
      viewBox="0 0 35 35"
      fill="currentColor"
      aria-hidden="true"
      className="h-full w-full"
    >
      <path d="M17.5,35C27.2,35,35,27.2,35,17.5S27.2,0,17.5,0S0,7.8,0,17.5S7.8,35,17.5,35z M9.2,21l2.5-15.4l3.7,4.3c0.9,0.9,2.2,1.6,4.1,1.7h1.8c0.1,0,0.3,0,0.4,0c5.1,0,7,2.5,6,8.7c-0.8,5.1-4.1,8.3-8.6,8.5l0,0c-0.2,0-0.5,0-0.7,0h-3C9.9,28.7,8.7,25,9.2,21z M17.9,23.8c1.9,0,3.3-1.6,3.7-3.8c0.4-2.3-0.6-3.9-2.5-3.9c-1.8,0-3.3,1.6-3.7,3.9C15.1,22.2,16.1,23.8,17.9,23.8z" />
    </svg>
  );
}

const navLinkClass =
  "group relative flex h-full w-full items-center px-[5px] py-2.5 font-normal uppercase leading-[1.5] tracking-[-0.02em] text-[#F5E4C7] transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#FFF1D6] lg:py-[5px]";

const socialClass =
  "flex flex-1 items-center justify-center rounded-[10px] border-2 border-[#F5E4C7] bg-transparent px-3 py-6 text-[#F5E4C7] transition-colors duration-200 hover:border-[#F5E4C7] hover:bg-[#F5E4C7] hover:text-[#100B06] active:border-[#F5E4C7] active:bg-[#F5E4C7] active:text-[#100B06] focus-visible:border-[#F5E4C7] focus-visible:bg-[#F5E4C7] focus-visible:text-[#100B06] focus-visible:outline-none lg:min-h-[72px] lg:px-5 lg:py-3";

export function SiteFooter() {
  const requireAuth = useRequireAuth();
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!(await requireAuth())) return;
    if (!email.trim()) return;
    try {
      const res = await fetch("/api/subscribers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), source: "Footer" }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || "Could not subscribe.");
      }
      setStatus("Thanks for subscribing to the Bucks Club.");
      setEmail("");
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "Could not subscribe.");
    }
  }

  return (
    <footer className="relative w-full overflow-x-clip bg-[#100B06] px-[5px] pt-5 text-[#F5E4C7] lg:px-2.5">
      <div className="flex flex-col gap-8 lg:gap-5">
        <div className="grid grid-cols-2 gap-[5px] lg:grid-cols-[minmax(234px,15fr)_minmax(0,35fr)_minmax(0,35fr)_minmax(192px,15fr)] lg:gap-2.5">
          {/* Logo tile */}
          <div className="order-1 col-span-1 flex items-center justify-center rounded-[10px] border border-dashed border-[#F5E4C7]/30 p-6 lg:px-12 lg:py-8">
            <img
              src="/images/brand/footer-logo.svg"
              alt="Bucks Sauce"
              width={136}
              height={164}
              loading="lazy"
              className="h-auto w-[136px] select-none"
            />
          </div>

          {/* Footer navigation */}
          <nav
            aria-label="Footer"
            className="order-3 col-span-2 h-full lg:order-2 lg:col-span-1"
          >
            <ul className="flex h-full flex-col">
              {FOOTER_LINKS.map((link) => (
                <li
                  key={link.href}
                  className="w-full border-t border-dashed border-[#F5E4C7]/30 last:border-b lg:flex lg:flex-1"
                >
                  <Link
                    href={link.href}
                    className={`${navLinkClass} text-[18px] lg:text-[1.3889vw]`}
                    style={{ fontFamily: DISPLAY_FONT }}
                  >
                    <span className="relative inline-flex shrink-0 origin-left scale-0 text-[#F5E4C7] transition-transform duration-300 group-hover:scale-100 group-focus-visible:scale-100">
                      <PlayIcon />
                    </span>
                    <span className="inline-block -translate-x-4 leading-[0.8] transition-transform duration-300 group-hover:translate-x-2.5 group-focus-visible:translate-x-2.5">
                      {link.label}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Newsletter */}
          <div className="order-4 col-span-2 mt-6 flex flex-col lg:order-3 lg:col-span-1 lg:mt-0">
            <h2
              className="text-[30px] uppercase leading-none tracking-[-0.02em] lg:text-[2.5vw]"
              style={{ fontFamily: DISPLAY_FONT }}
            >
              Join the Bucks Club
            </h2>
            <p className="footer-body mt-8 text-base leading-6 text-[#F5E4C7]/60">
              New flavors. Restocks. Fire recipes. Merch drops.
            </p>

            <form onSubmit={handleSubmit} className="relative mt-10 lg:mt-auto">
              <label htmlFor="footer-email" className="sr-only">
                Email address
              </label>
              <input
                id="footer-email"
                type="email"
                name="email"
                placeholder="Your email..."
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                className="footer-body flex w-full rounded-[10px] border border-dashed border-[#F5E4C7]/30 bg-transparent px-8 py-6 text-[18px] leading-[1.5] tracking-[-0.02em] text-[#F5E4C7] outline-none transition-colors duration-300 placeholder:text-[#F5E4C7]/50 hover:bg-[#F5E4C7]/5 focus:border-[#F5E4C7]/50 focus:bg-[#F5E4C7]/5 active:bg-[#F5E4C7]/10 lg:text-[1.3889vw]"
              />
              <button
                type="submit"
                aria-label="Subscribe to newsletter"
                className="group absolute right-2.5 top-1/2 z-[2] flex h-16 w-16 -translate-y-1/2 items-center justify-center rounded-full border border-dashed border-[#F5E4C7]/30 bg-transparent text-[#F5E4C7] transition-colors duration-200 hover:border-[#F5E4C7] hover:bg-[#F5E4C7] hover:text-[#100B06] active:border-[#F5E4C7] active:bg-[#F5E4C7] active:text-[#100B06] focus-visible:border-[#F5E4C7] focus-visible:bg-[#F5E4C7] focus-visible:text-[#100B06] focus-visible:outline-none"
              >
                <span
                  aria-hidden="true"
                  className="footer-arrow block h-[15px] w-[23px] transition-transform duration-300 group-hover:translate-x-0.5"
                />
              </button>
              <span aria-live="polite" className="sr-only">
                {status}
              </span>
            </form>
          </div>

          {/* Socials */}
          <div className="order-2 col-span-1 flex flex-col gap-[5px] lg:order-4 lg:col-span-1 lg:gap-3">
            <a
              href="https://www.instagram.com/buckssauce/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Bucks Sauce on Instagram"
              className={socialClass}
            >
              <span className="flex h-6 w-6 items-center justify-center">
                <InstagramIcon />
              </span>
            </a>

            <a
              href="https://www.facebook.com/people/Bucks-Sauce/61585508764010/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Bucks Sauce on Facebook"
              className={socialClass}
            >
              <span className="flex h-6 w-6 items-center justify-center">
                <FacebookIcon />
              </span>
            </a>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="relative z-10 flex w-full flex-col items-center justify-between gap-8 border-t border-dashed border-[#F5E4C7]/30 py-6 lg:flex-row">
          <p className="footer-body text-center text-base leading-6 lg:text-left">
            © 2026. Bucks Sauce Co. All rights reserved.
          </p>

          <a
            href="https://buzzworthystudio.com"
            target="_blank"
            rel="noopener noreferrer"
            className="footer-body group relative inline-flex items-center text-[#F5E4C7]"
          >
            <span className="relative inline-flex items-center justify-center">
              Website by
              <span className="ml-1 inline-block transition-all duration-400 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:translate-y-[150%] group-hover:opacity-0">
                Buzzworthy
              </span>
              <span className="absolute right-5 top-1/2 size-[2.7em] -translate-y-1/2 rotate-90 scale-0 transition-all duration-400 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:rotate-0 group-hover:scale-100">
                <BuzzworthyLogo />
              </span>
            </span>
          </a>
        </div>
      </div>
    </footer>
  );
}
