"use client";


import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import { faCreditCard, faGauge, faEnvelope, faBox, faGear, faBagShopping, faStore, faTags, faUsers, faWarehouse, faXmark } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CheckoutLogo } from "@/components/checkout-logo";
import { ADMIN_NAV_ITEMS, type AdminNavIconKey } from "@/lib/admin/navigation";
import { cn } from "@/lib/utils";

const NAV_ICONS: Record<AdminNavIconKey, IconDefinition> = {
  dashboard: faGauge,
  products: faBox,
  categories: faTags,
  orders: faBagShopping,
  customers: faUsers,
  payments: faCreditCard,
  inventory: faWarehouse,
  enquiries: faEnvelope,
  subscribers: faUsers,
  settings: faGear,
};

type AdminSidebarProps = {
  collapsed: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
};

export function AdminSidebar({
  collapsed,
  mobileOpen,
  onCloseMobile,
}: AdminSidebarProps) {
  const pathname = usePathname();

  return (
    <aside
      aria-label="Admin navigation"
      className={cn(
        "fixed inset-y-0 left-0 z-50 flex w-[268px] flex-col border-r border-[#211B13] bg-[#120E09] text-[#F5E4C7] transition-[width,transform] duration-200 ease-out lg:translate-x-0",
        collapsed ? "lg:w-[84px]" : "lg:w-[268px]",
        mobileOpen ? "translate-x-0" : "-translate-x-full",
      )}
    >
      {/* Brand */}
      <div
        className={cn(
          "flex h-[68px] shrink-0 items-center gap-3 border-b border-white/[0.06] px-[18px]",
          collapsed && "lg:justify-center lg:px-0",
        )}
      >
        <CheckoutLogo
          className="focus-visible:outline-[#E3A018]"
          imageClassName={cn(
            "h-[42px] w-auto",
            collapsed && "lg:h-[38px]",
          )}
        />
        <div
          className={cn(
            "min-w-0 flex-1 leading-none",
            collapsed && "lg:hidden",
          )}
        >
          <p className="admin-display text-[21px] tracking-[0.05em] text-[#FBF3E4]">
            BUCKS SAUCE
          </p>
          <p className="mt-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#8F8575]">
            Admin Console
          </p>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#A69D8E] transition-colors hover:bg-[var(--admin-card)]/[0.06] hover:text-[#F5E4C7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018] lg:hidden"
        >
          <FontAwesomeIcon icon={faXmark} fixedWidth aria-hidden="true" className="h-[18px] w-[18px]" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-5">
        <p
          className={cn(
            "px-3 pb-2 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[#736A5C]",
            collapsed && "lg:hidden",
          )}
        >
          Workspace
        </p>
        <ul className="space-y-1">
          {ADMIN_NAV_ITEMS.map((item) => {
            const Icon = NAV_ICONS[item.icon];
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  title={item.label}
                  aria-label={item.label}
                  aria-current={active ? "page" : undefined}
                  onClick={onCloseMobile}
                  className={cn(
                    "group relative flex h-11 items-center gap-3 rounded-[10px] px-3 text-[14px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]",
                    collapsed && "lg:justify-center lg:px-0",
                    active
                      ? "bg-[#E3A018]/[0.14] text-[#FBF3E4]"
                      : "text-[#A69D8E] hover:bg-[var(--admin-card)]/[0.05] hover:text-[#F5E4C7]",
                  )}
                >
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-[#E3A018]"
                    />
                  )}
                  <FontAwesomeIcon icon={Icon}
                    fixedWidth
                    aria-hidden="true"
                    className={cn(
                      "h-[18px] w-[18px] shrink-0 transition-colors",
                      active
                        ? "text-[#E3A018]"
                        : "text-[#8A8173] group-hover:text-[#D8C9AE]",
                    )}
                  />
                  <span
                    className={cn(
                      "truncate",
                      collapsed && "lg:hidden",
                    )}
                  >
                    {item.label}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Footer */}
      <div className="shrink-0 border-t border-white/[0.06] p-3">
        <Link
          href="/"
          title="Visit storefront"
          aria-label="Visit storefront"
          className={cn(
            "group flex h-10 items-center gap-3 rounded-[10px] px-3 text-[13px] font-medium text-[#A69D8E] transition-colors hover:bg-[var(--admin-card)]/[0.05] hover:text-[#F5E4C7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]",
            collapsed && "lg:justify-center lg:px-0",
          )}
        >
          <FontAwesomeIcon icon={faStore}
            fixedWidth
            aria-hidden="true"
            className="h-[17px] w-[17px] shrink-0 text-[#8A8173] group-hover:text-[#D8C9AE]"
          />
          <span className={cn("truncate", collapsed && "lg:hidden")}>
            Visit storefront
          </span>
        </Link>
        <div
          className={cn(
            "mt-2 flex items-center gap-2 rounded-[10px] bg-[var(--admin-card)]/[0.03] px-3 py-2.5 text-[11.5px] leading-[1.4] text-[#8A8173]",
            collapsed && "lg:hidden",
          )}
        >
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#5FA36C]"
          />
          Admin workspace · Local data
        </div>
      </div>
    </aside>
  );
}
