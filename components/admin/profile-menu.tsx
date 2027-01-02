"use client";


import { faChevronDown, faArrowUpRightFromSquare, faRightFromBracket, faShieldHalved } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getAdminSession, logoutAdmin, type AdminSession } from "@/lib/admin-auth";
import { useDismiss } from "@/lib/admin/use-dismiss";
import { cn } from "@/lib/utils";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "BA";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function ProfileMenu() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [session, setSession] = useState<AdminSession | null>(null);
  const menuRef = useDismiss<HTMLDivElement>(open, () => setOpen(false));

  useEffect(() => {
    setSession(getAdminSession());
  }, []);

  const displayName = session?.displayName ?? "Bucks Sauce Admin";
  const username = session?.username ?? "admin";
  const initials = getInitials(displayName);
  const sessionLabel = session?.remember
    ? "Remembered session"
    : "Browser session";

  const handleLogout = () => {
    logoutAdmin();
    setOpen(false);
    router.replace("/admin/login");
  };

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label="Open admin profile menu"
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex h-9 items-center gap-2 rounded-[10px] border border-transparent px-1 transition-colors hover:bg-[var(--admin-row-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018] sm:h-10 sm:gap-2.5 sm:pl-1.5 sm:pr-2"
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1D1811] text-[11.5px] font-semibold tracking-[0.02em] text-[#F5E4C7] ring-2 ring-[#E3A018]/50">
          {initials}
        </span>
        <span className="hidden min-w-0 text-left lg:block">
          <span className="block max-w-[150px] truncate text-[13px] font-semibold leading-[1.25] text-[var(--admin-text)]">
            {displayName}
          </span>
          <span className="block text-[11px] leading-[1.3] text-[var(--admin-muted)]">
            Administrator
          </span>
        </span>
        <FontAwesomeIcon icon={faChevronDown}
          aria-hidden="true"
          className={cn(
            "hidden h-4 w-4 shrink-0 text-[var(--admin-muted)] transition-transform duration-150 lg:block",
            open && "rotate-180",
          )}
        />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Admin profile"
          className="absolute right-0 top-[calc(100%+10px)] z-50 w-[252px] overflow-hidden rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-card)] shadow-[0_18px_48px_rgba(35,27,15,0.14)]"
        >
          <div className="border-b border-[var(--admin-border)] px-4 py-4">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#1D1811] text-[13px] font-semibold text-[#F5E4C7] ring-2 ring-[#E3A018]/50">
                {initials}
              </span>
              <div className="min-w-0">
                <p className="truncate text-[13.5px] font-semibold text-[var(--admin-text)]">
                  {displayName}
                </p>
                <p className="truncate text-[12px] text-[var(--admin-muted)]">
                  @{username} · Administrator
                </p>
              </div>
            </div>
            <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#F5F1E9] px-2.5 py-1 text-[11px] font-medium text-[#6E6558]">
              <FontAwesomeIcon icon={faShieldHalved}
                aria-hidden="true"
                className="h-3.5 w-3.5 text-[var(--admin-green)]"
              />
              {sessionLabel}
            </p>
          </div>

          <div className="p-1.5">
            <Link
              href="/"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 rounded-[9px] px-3 py-2.5 text-[13px] font-medium text-[var(--admin-text)] transition-colors hover:bg-[#F7F4EE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
            >
              <FontAwesomeIcon icon={faArrowUpRightFromSquare}
                aria-hidden="true"
                className="h-4 w-4 text-[#8A8173]"
              />
              Visit storefront
            </Link>
            <button
              type="button"
              role="menuitem"
              onClick={handleLogout}
              className="mt-0.5 flex w-full items-center gap-2.5 rounded-[9px] px-3 py-2.5 text-left text-[13px] font-medium text-[#A02019] transition-colors hover:bg-[#FBEAE8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B3261E]"
            >
              <FontAwesomeIcon icon={faRightFromBracket}
                aria-hidden="true"
                className="h-4 w-4"
              />
              Logout
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
