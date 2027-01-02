"use client";


import { faChevronRight, faBars } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { GlobalSearch } from "@/components/admin/global-search";
import { NotificationsMenu } from "@/components/admin/notifications-menu";
import { ProfileMenu } from "@/components/admin/profile-menu";
import { ThemeToggle } from "@/components/admin/theme-toggle";
import { getAdminPageTitle } from "@/lib/admin/navigation";

type AdminHeaderProps = {
  onToggleSidebar: () => void;
};

export function AdminHeader({ onToggleSidebar }: AdminHeaderProps) {
  const pathname = usePathname();
  const pageTitle = getAdminPageTitle(pathname);

  return (
    <header className="sticky top-0 z-30 flex h-[68px] shrink-0 items-center gap-2 border-b border-[var(--admin-border)] bg-[var(--admin-card)]/92 px-4 backdrop-blur-md sm:gap-3 sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={onToggleSidebar}
        aria-label="Toggle sidebar"
        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-card)] text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018] sm:h-10 sm:w-10"
      >
        <FontAwesomeIcon icon={faBars}
          aria-hidden="true"
          className="h-[17px] w-[17px]"
        />
      </button>

      <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
        <ol className="flex items-center gap-2 text-[13px]">
          <li className="hidden shrink-0 text-[var(--admin-muted)] sm:block">
            <Link
              href="/admin/dashboard"
              className="rounded-sm transition-colors hover:text-[var(--admin-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
            >
              Admin
            </Link>
          </li>
          <li className="hidden shrink-0 sm:block" aria-hidden="true">
            <FontAwesomeIcon icon={faChevronRight} className="h-3.5 w-3.5 text-[var(--admin-muted)]" />
          </li>
          <li className="truncate font-medium text-[var(--admin-text)]">{pageTitle}</li>
        </ol>
      </nav>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        <GlobalSearch />
        <ThemeToggle />
        <NotificationsMenu />
        <ProfileMenu />
      </div>
    </header>
  );
}
