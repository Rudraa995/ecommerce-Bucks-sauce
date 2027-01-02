import type { AdminNotification } from "@/lib/admin/types";

export const ADMIN_NOTIFICATIONS_STORAGE_KEY = "bucks-admin-notifications-v2";

export const ADMIN_NOTIFICATIONS: AdminNotification[] = [];

export function getDefaultNotifications(): AdminNotification[] {
  return ADMIN_NOTIFICATIONS.map((notification) => ({ ...notification }));
}

function isAdminNotification(value: unknown): value is AdminNotification {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === "string" &&
    (candidate.type === "order" ||
      candidate.type === "stock" ||
      candidate.type === "payment" ||
      candidate.type === "cancelled") &&
    typeof candidate.title === "string" &&
    typeof candidate.message === "string" &&
    typeof candidate.date === "string" &&
    typeof candidate.time === "string" &&
    typeof candidate.read === "boolean"
  );
}

/** Load persisted notifications, falling back to the empty default list. */
export function loadAdminNotifications(): AdminNotification[] {
  if (typeof window === "undefined") return getDefaultNotifications();
  try {
    // Remove the old demo key so stale notifications never come back.
    window.localStorage.removeItem("bucks-admin-notifications-v1");
  } catch {
    // Storage may be unavailable in restricted browser contexts.
  }
  try {
    const raw = window.localStorage.getItem(ADMIN_NOTIFICATIONS_STORAGE_KEY);
    if (!raw) return getDefaultNotifications();
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed) || !parsed.every(isAdminNotification)) {
      return getDefaultNotifications();
    }
    return parsed;
  } catch {
    return getDefaultNotifications();
  }
}

export function saveAdminNotifications(
  notifications: AdminNotification[],
): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      ADMIN_NOTIFICATIONS_STORAGE_KEY,
      JSON.stringify(notifications),
    );
  } catch {
    // Storage may be unavailable in restricted browser contexts.
  }
}
