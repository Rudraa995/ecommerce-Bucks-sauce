"use client";


import { useCallback, useEffect, useId, useRef, useState } from "react";
import { LogOut } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth, type AuthUser } from "@/components/auth-provider";
import { cn } from "@/lib/utils";

/** Best available human label for an account: display username, username, name, then email. */
export function getAccountDisplayName(user: AuthUser): string {
  const username = user.displayUsername?.trim() || user.username?.trim();
  if (username) return username;
  const name = user.name?.trim();
  if (name) return name;
  return user.email.split("@")[0] || "Account";
}

/** One or two uppercase initials for the account avatar. */
export function getAccountInitials(user: AuthUser): string {
  const cleaned = getAccountDisplayName(user)
    .replace(/[^A-Za-z0-9]+/g, " ")
    .trim();
  if (!cleaned) return "BS";
  const parts = cleaned.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}

type AccountChipProps = {
  variant?: "full" | "compact";
  className?: string;
};

type PopoverPosition = {
  top: number;
  left: number;
  width: number;
};

/**
 * Account control shown beside the cart once a visitor is signed in. The
 * `full` variant (desktop nav) shows the username next to the avatar; the
 * `compact` variant (mobile + compact header) shows just the avatar initials.
 * Both open a details popover with the account email and a Sign out action.
 */
export function AccountChip({ variant = "full", className }: AccountChipProps) {
  const { user, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<PopoverPosition | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const popoverId = useId();

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const margin = 12;
    const width = Math.min(288, window.innerWidth - margin * 2);
    const left = Math.max(
      margin,
      Math.min(rect.right - width, window.innerWidth - width - margin),
    );
    const top = rect.bottom + 8;
    setPosition({ top, left, width });
  }, []);

  const close = useCallback(() => {
    setOpen(false);
    setError(null);
  }, []);

  const toggle = useCallback(() => {
    if (open) {
      close();
      return;
    }
    updatePosition();
    setError(null);
    setOpen(true);
  }, [close, open, updatePosition]);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (popoverRef.current?.contains(target) || triggerRef.current?.contains(target)) {
        return;
      }
      close();
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        close();
        triggerRef.current?.focus();
      }
    };

    const handleReflow = () => close();

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", handleReflow);
    window.addEventListener("scroll", handleReflow, true);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", handleReflow);
      window.removeEventListener("scroll", handleReflow, true);
    };
  }, [open, close]);

  // Close the popover if the session ends elsewhere (for example another tab).
  useEffect(() => {
    if (!user) close();
  }, [user, close]);

  const handleSignOut = useCallback(async () => {
    if (signingOut) return;
    setSigningOut(true);
    setError(null);
    try {
      await signOut();
      close();
    } catch {
      setError("Could not sign you out. Please try again.");
    } finally {
      setSigningOut(false);
    }
  }, [close, signOut, signingOut]);

  const pathname = usePathname();
  if (!user) {
    const isCompact = variant === "compact";
    const loginHref = `/login?next=${encodeURIComponent(pathname || "/")}`;
    return (
      <Link
        href={loginHref}
        className={cn(
          "shrink-0 items-center justify-center text-cream transition-[transform,border-color,background-color] duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-mustard motion-reduce:transition-none",
          isCompact
            ? "inline-flex h-12 w-12 rounded-full border border-cream/40 bg-cream/10 font-display text-[16px] text-white uppercase leading-none tracking-[0.12em] hover:border-cream/80 hover:bg-cream/20 active:scale-95 sm:h-13 sm:w-13"
            : "inline-flex gap-2 rounded-full border border-cream/40 bg-[#100B06]/30 px-5 py-2.5 hover:border-cream/80 hover:bg-cream/10 active:scale-[0.98]",
        )}
        aria-label="Log in"
      >
        <span className={cn("font-display uppercase leading-none tracking-[0.12em]", isCompact ? "text-[16px]" : "text-[16px] lg:text-[18px]")}>
          Login
        </span>
      </Link>
    );
  }

  const displayName = getAccountDisplayName(user);
  const initials = getAccountInitials(user);
  const handle = user.username?.trim();
  const isCompact = variant === "compact";

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={toggle}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={popoverId}
        aria-label={`Account: ${displayName}. ${open ? "Close" : "Open"} account details`}
        className={cn(
          "shrink-0 items-center justify-center text-cream transition-[transform,border-color,background-color] duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-mustard motion-reduce:transition-none",
          isCompact
            ? "inline-flex h-10 w-10 rounded-full border border-cream/40 bg-cream/10 font-display text-[15px] text-white uppercase leading-none tracking-[0.02em] hover:border-cream/80 hover:bg-cream/20 active:scale-95 sm:h-11 sm:w-11"
            : "inline-flex gap-2 rounded-full border border-cream/40 bg-[#100B06]/30 py-1 pl-1 pr-3 hover:border-cream/80 hover:bg-cream/10 active:scale-[0.98]",
          className,
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            "inline-flex shrink-0 items-center justify-center rounded-full bg-cream font-display uppercase leading-none text-ember",
            isCompact ? "h-full w-full bg-transparent text-[15px] sm:text-[16px]" : "h-8 w-8 text-[14px] tracking-[0.02em]",
          )}
        >
          {initials}
        </span>
        {!isCompact && (
          <span className="max-w-[112px] truncate font-body text-[13px] font-medium tracking-[0.01em] text-cream lg:max-w-[150px] lg:text-[14px]">
            {displayName}
          </span>
        )}
      </button>

      {open && position && (
        <div
          ref={popoverRef}
          id={popoverId}
          role="dialog"
          aria-label="Account details"
          style={{
            position: "fixed",
            top: position.top,
            left: position.left,
            width: position.width,
          }}
          className="z-[70] rounded-[12px] border border-[#403932] bg-[#15100A] p-4 text-[#F5E4C7] shadow-[0_24px_60px_rgba(0,0,0,0.55)]"
        >
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F5E4C7] font-display text-[16px] uppercase leading-none text-[#100B06]"
            >
              {initials}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-body text-[15px] font-semibold leading-[1.3] text-[#F5E4C7]">
                {displayName}
              </p>
              {handle && handle.toLowerCase() !== displayName.toLowerCase() && (
                <p className="truncate font-body text-[12px] leading-[1.35] text-[#adacaa]">
                  @{handle}
                </p>
              )}
              <p className="truncate font-body text-[13px] leading-[1.35] text-[#adacaa]">
                {user.email}
              </p>
            </div>
          </div>

          {error && (
            <p role="alert" className="mt-3 font-body text-[13px] leading-[1.4] text-[#ffb4ab]">
              {error}
            </p>
          )}

          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="mt-4 inline-flex h-10 w-full items-center justify-center gap-2 rounded-[10px] border border-[#403932] px-4 font-body text-[14px] font-medium text-[#F5E4C7] transition-colors hover:border-[#F5E4C7]/70 hover:bg-[#F5E4C7]/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5E4C7] disabled:cursor-wait disabled:opacity-70"
          >
            <LogOut className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            {signingOut ? "Signing out..." : "Sign out"}
          </button>
        </div>
      )}
    </>
  );
}
