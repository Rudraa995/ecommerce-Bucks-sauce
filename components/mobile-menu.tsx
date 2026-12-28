"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, X } from "lucide-react";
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

          <p className="mt-auto pt-10 font-body text-sm leading-relaxed text-cream/60">
            Small-batch sauce. No shortcuts.
          </p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
