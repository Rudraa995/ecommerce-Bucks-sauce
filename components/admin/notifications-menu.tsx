"use client";


import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import { faTriangleExclamation, faBell, faCheckDouble, faCircleCheck, faBagShopping, faCircleXmark } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import { useEffect, useMemo, useState } from "react";
import {
  getDefaultNotifications,
  loadAdminNotifications,
  saveAdminNotifications,
} from "@/lib/admin/notifications";
import type { AdminNotification, NotificationType } from "@/lib/admin/types";
import { useDismiss } from "@/lib/admin/use-dismiss";
import { cn } from "@/lib/utils";

const NOTIFICATION_STYLES: Record<
  NotificationType,
  { icon: IconDefinition; iconWrap: string }
> = {
  order: {
    icon: faBagShopping,
    iconWrap: "bg-[#EEF5EF] text-[var(--admin-green)]",
  },
  stock: {
    icon: faTriangleExclamation,
    iconWrap: "bg-[#FDF3DC] text-[#A66B00]",
  },
  payment: {
    icon: faCircleCheck,
    iconWrap: "bg-[#EEF5EF] text-[var(--admin-green)]",
  },
  cancelled: {
    icon: faCircleXmark,
    iconWrap: "bg-[#FBEAE8] text-[#B3261E]",
  },
};

export function NotificationsMenu() {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<AdminNotification[]>(
    getDefaultNotifications,
  );
  const [hydrated, setHydrated] = useState(false);
  const menuRef = useDismiss<HTMLDivElement>(open, () => setOpen(false));

  useEffect(() => {
    setNotifications(loadAdminNotifications());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    saveAdminNotifications(notifications);
  }, [notifications, hydrated]);

  const unread = useMemo(
    () => notifications.filter((notification) => !notification.read),
    [notifications],
  );

  const markAsRead = (id: string) => {
    setNotifications((current) =>
      current.map((notification) =>
        notification.id === id
          ? { ...notification, read: true }
          : notification,
      ),
    );
  };

  const markAllAsRead = () => {
    setNotifications((current) =>
      current.map((notification) => ({ ...notification, read: true })),
    );
  };

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={
          unread.length > 0
            ? `Notifications, ${unread.length} unread`
            : "Notifications"
        }
        aria-haspopup="menu"
        aria-expanded={open}
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-card)] text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018] sm:h-10 sm:w-10"
      >
        <FontAwesomeIcon icon={faBell} aria-hidden="true" className="h-[17px] w-[17px]" />
        {unread.length > 0 && (
          <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#B3261E] px-1 text-[10px] font-semibold leading-none text-white ring-2 ring-white">
            {unread.length > 9 ? "9+" : unread.length}
          </span>
        )}
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Notifications"
          className="absolute right-0 top-[calc(100%+10px)] z-50 w-[340px] max-w-[calc(100vw-24px)] overflow-hidden rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-card)] shadow-[0_18px_48px_rgba(35,27,15,0.14)]"
        >
          <div className="flex items-center justify-between gap-3 border-b border-[var(--admin-border)] px-4 py-3.5">
            <div className="flex items-center gap-2">
              <p className="text-[14px] font-semibold text-[var(--admin-text)]">
                Notifications
              </p>
              {unread.length > 0 && (
                <span className="rounded-full bg-[#FDF3DC] px-2 py-0.5 text-[11px] font-semibold text-[#7A5000]">
                  {unread.length} new
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={markAllAsRead}
              disabled={unread.length === 0}
              className="rounded-md text-[12px] font-medium text-[#8A5A00] transition-colors hover:text-[#5A3A00] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Mark all as read
            </button>
          </div>

          {unread.length === 0 ? (
            <div className="flex flex-col items-center px-6 py-10 text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#EEF5EF] text-[var(--admin-green)]">
                <FontAwesomeIcon icon={faCheckDouble}
                  aria-hidden="true"
                  className="h-5 w-5"
                />
              </span>
              <p className="mt-3 text-[13.5px] font-semibold text-[var(--admin-text)]">
                You&apos;re all caught up
              </p>
              <p className="mt-1 text-[12.5px] leading-[1.5] text-[var(--admin-muted)]">
                No unread notifications right now.
              </p>
            </div>
          ) : (
            <ul className="max-h-[min(380px,55vh)] divide-y divide-[#F2EEE6] overflow-y-auto overscroll-contain">
              {unread.map((notification) => {
                const style = NOTIFICATION_STYLES[notification.type];
                const Icon = style.icon;
                return (
                  <li key={notification.id}>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => markAsRead(notification.id)}
                      title="Mark as read"
                      className="group flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-[#FAF7F1] focus-visible:bg-[#FAF7F1] focus-visible:outline-none"
                    >
                      <span
                        className={cn(
                          "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px]",
                          style.iconWrap,
                        )}
                      >
                        <FontAwesomeIcon icon={Icon}
                          aria-hidden="true"
                          className="h-[15px] w-[15px]"
                        />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-start justify-between gap-2">
                          <span className="text-[13px] font-medium leading-[1.4] text-[var(--admin-text)]">
                            {notification.title}
                          </span>
                          <span
                            aria-hidden="true"
                            className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#E3A018]"
                          />
                        </span>
                        <span className="mt-1 block text-[12px] leading-[1.5] text-[var(--admin-muted)]">
                          {notification.message}
                        </span>
                        <span className="mt-1.5 block text-[11px] text-[var(--admin-muted)]">
                          {notification.date} · {notification.time}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          <div className="border-t border-[var(--admin-border)] bg-[var(--admin-table-header)] px-4 py-2.5 text-[11px] text-[var(--admin-muted)]">
            Saved on this device.
          </div>
        </div>
      )}
    </div>
  );
}
