import type { AdminNotification } from "@/lib/admin/types";

export const ADMIN_NOTIFICATIONS_STORAGE_KEY = "bucks-admin-notifications-v1";

export const ADMIN_NOTIFICATIONS: AdminNotification[] = [
  {
    id: "ntf-01",
    type: "order",
    title: "New order received",
    message: "Order BS-1042 placed by Aarav Sharma for ₹400 via UPI.",
    date: "Jan 1, 2027",
    time: "10:42 AM",
    read: false,
  },
  {
    id: "ntf-02",
    type: "stock",
    title: "Low stock alert",
    message: "Crushed Cherry Garlic is running low — only 9 bottles left.",
    date: "Jan 1, 2027",
    time: "10:15 AM",
    read: false,
  },
  {
    id: "ntf-03",
    type: "payment",
    title: "Payment completed",
    message: "Payment of ₹200 received for order BS-1041 via credit card.",
    date: "Jan 1, 2027",
    time: "9:58 AM",
    read: false,
  },
  {
    id: "ntf-04",
    type: "cancelled",
    title: "Order cancelled",
    message: "Order BS-1029 was cancelled and ₹200 has been refunded.",
    date: "Dec 31, 2026",
    time: "6:20 PM",
    read: false,
  },
  {
    id: "ntf-05",
    type: "stock",
    title: "Low stock alert",
    message: "Smoky Duo Pack has dropped to 7 units in the warehouse.",
    date: "Dec 31, 2026",
    time: "4:05 PM",
    read: false,
  },
  {
    id: "ntf-06",
    type: "order",
    title: "Order ready to pack",
    message: "Order BS-1038 is confirmed and waiting for dispatch.",
    date: "Dec 31, 2026",
    time: "11:30 AM",
    read: true,
  },
];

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

/** Load persisted notifications, durably falling back to the mock dataset. */
export function loadAdminNotifications(): AdminNotification[] {
  if (typeof window === "undefined") return getDefaultNotifications();
  try {
    const raw = window.localStorage.getItem(ADMIN_NOTIFICATIONS_STORAGE_KEY);
    if (!raw) return getDefaultNotifications();
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed) || !parsed.every(isAdminNotification)) {
      return getDefaultNotifications();
    }
    // Preserve the canonical mock copy for any notification that was added
    // after the stored snapshot was written.
    const storedById = new Map(parsed.map((item) => [item.id, item]));
    return ADMIN_NOTIFICATIONS.map(
      (notification) => storedById.get(notification.id) ?? { ...notification },
    );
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
