"use client";


import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, LogOut, X } from "lucide-react";
import {
  getAccountDisplayName,
  getAccountInitials,
} from "@/components/account-chip";
import { useAuth } from "@/components/auth-provider";
import { BrandLogo } from "@/components/brand-logo";
import { NAV_LINKS } from "@/components/site-header";

const MotionLink = motion.create(Link);

type MobileMenuProps = {
  open: boolean;
  onClose: () => void;
};

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function MobileMenu({ open, onClose }: MobileMenuProps) {
  const reduceMotion = useReducedMotion();
  const { user, signOut } = useAuth();
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    setSignOutError(null);
    try {
      await signOut();
      onClose();
    } catch {
      setSignOutError("Could not sign you out. Please try again.");
    } finally {
      setSigningOut(false);
    }
  };

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          id="mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-ember px-5 pb-8 pt-4 sm:px-8 lg:px-10"
          initial={{ opacity: 0, y: reduceMotion ? 0 : -24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: reduceMotion ? 0 : -24 }}
          transition={{ duration: reduceMotion ? 0 : 0.24, ease: EASE_OUT }}
        >
          <div className="flex items-center justify-between">
            <BrandLogo variant="header" />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-cream/20 text-cream transition-transform duration-200 hover:scale-105 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-mustard"
            >
              <X className="h-5 w-5" strokeWidth={2.3} aria-hidden="true" />
            </button>
          </div>

          <nav aria-label="Mobile" className="mt-12 flex flex-col">
            {NAV_LINKS.map((link, index) => {
              const motionProps = {
                className:
                  "group flex items-center justify-between border-b border-cream/10 py-5 font-display text-[2.65rem] uppercase leading-none tracking-[0.025em] text-cream focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-mustard",
                initial: { opacity: 0, x: reduceMotion ? 0 : -16 },
                animate: { opacity: 1, x: 0 },
                transition: {
                  delay: reduceMotion ? 0 : 0.05 + index * 0.05,
                  duration: reduceMotion ? 0 : 0.24,
                  ease: EASE_OUT,
                },
              };
              const content = (
                <>
                  {link.label}
                  <ArrowUpRight
                    className="h-7 w-7 text-mustard transition-transform duration-200 group-hover:translate-x-1 group-hover:-translate-y-1"
                    strokeWidth={2.2}
                    aria-hidden="true"
                  />
                </>
              );

              return link.href.startsWith("/") ? (
                <MotionLink
                  key={link.href}
                  href={link.href}
                  onClick={onClose}
                  {...motionProps}
                >
                  {content}
                </MotionLink>
              ) : (
                <motion.a
                  key={link.href}
                  href={link.href}
                  onClick={onClose}
                  {...motionProps}
                >
                  {content}
                </motion.a>
              );
            })}

            <motion.a
              href="#cart"
              onClick={onClose}
              className="group flex items-center justify-between border-b border-cream/10 py-5 font-display text-[2.65rem] uppercase leading-none tracking-[0.025em] text-cream focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-mustard"
              initial={{ opacity: 0, x: reduceMotion ? 0 : -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{
                delay: reduceMotion ? 0 : 0.05 + NAV_LINKS.length * 0.05,
                duration: reduceMotion ? 0 : 0.24,
                ease: EASE_OUT,
              }}
            >
              Cart (0)
              <ArrowUpRight
                className="h-7 w-7 text-mustard transition-transform duration-200 group-hover:translate-x-1 group-hover:-translate-y-1"
                strokeWidth={2.2}
                aria-hidden="true"
              />
            </motion.a>
          </nav>

          {user && (
            <motion.div
              className="mt-6 rounded-[12px] border border-cream/20 bg-cream/[0.04] p-4"
              initial={{ opacity: 0, x: reduceMotion ? 0 : -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{
                delay: reduceMotion ? 0 : 0.05 + (NAV_LINKS.length + 1) * 0.05,
                duration: reduceMotion ? 0 : 0.24,
                ease: EASE_OUT,
              }}
            >
              <div className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-cream font-display text-[18px] uppercase leading-none tracking-[0.02em] text-ember"
                >
                  {getAccountInitials(user)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-body text-[16px] font-medium leading-[1.3] text-cream">
                    {getAccountDisplayName(user)}
                  </p>
                  <p className="truncate font-body text-[13px] leading-[1.4] text-cream/60">
                    {user.email}
                  </p>
                </div>
              </div>
              {signOutError && (
                <p role="alert" className="mt-3 font-body text-[13px] text-[#ffb4ab]">
                  {signOutError}
                </p>
              )}
              <button
                type="button"
                onClick={handleSignOut}
                disabled={signingOut}
                className="mt-3 inline-flex h-10 w-full items-center justify-center gap-2 rounded-[10px] border border-cream/30 px-4 font-body text-[14px] font-medium text-cream transition-colors hover:border-cream hover:bg-cream hover:text-ember focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mustard disabled:cursor-wait disabled:opacity-70"
              >
                <LogOut className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                {signingOut ? "Signing out..." : "Sign out"}
              </button>
            </motion.div>
          )}

          <p className="mt-auto pt-10 font-body text-sm leading-relaxed text-cream/60">
            Small-batch sauce. No shortcuts.
          </p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
