"use client";


import { faLaptop, faMoon, faSun } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { useDismiss } from "@/lib/admin/use-dismiss";
import { cn } from "@/lib/utils";

const OPTIONS = [
  { value: "light", label: "Light", icon: faSun },
  { value: "dark", label: "Dark", icon: faMoon },
  { value: "system", label: "System", icon: faLaptop },
] as const;

export function ThemeToggle() {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const ref = useDismiss<HTMLDivElement>(open, () => setOpen(false));

  useEffect(() => setMounted(true), []);

  const isDark = resolvedTheme === "dark";
  const Icon = mounted && isDark ? faMoon : faSun;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label="Change color theme"
        title="Change color theme"
        aria-haspopup="menu"
        aria-expanded={open}
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-card)] text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-accent)] sm:h-10 sm:w-10"
      >
        <FontAwesomeIcon icon={Icon} aria-hidden="true" className="h-[17px] w-[17px]" />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Color theme"
          className="absolute right-0 top-[calc(100%+10px)] z-50 w-[150px] overflow-hidden rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-card)] py-1.5 shadow-[0_18px_48px_rgba(35,27,15,0.14)]"
        >
          {OPTIONS.map((option) => {
            const OptionIcon = option.icon;
            const active = theme === option.value;
            return (
              <button
                key={option.value}
                type="button"
                role="menuitem"
                onClick={() => {
                  setTheme(option.value);
                  setOpen(false);
                }}
                className={cn(
                  "flex w-full items-center gap-2.5 px-3 py-2 text-left text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-accent)]",
                  active
                    ? "bg-[var(--admin-row-hover)] text-[var(--admin-text)]"
                    : "text-[var(--admin-muted)] hover:bg-[var(--admin-row-hover)] hover:text-[var(--admin-text)]",
                )}
              >
                <FontAwesomeIcon icon={OptionIcon} aria-hidden="true" className="h-4 w-4" />
                {option.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
