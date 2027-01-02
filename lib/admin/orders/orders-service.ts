import { getAdminSession } from "@/lib/admin-auth";
import type { Order, OrderFilters, OrderStatus, PaymentStatus } from "./types";

const NETWORK_DELAY_MS = 120;

function delay(ms = NETWORK_DELAY_MS) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function adminFetch<T>(input: string, init: RequestInit = {}): Promise<T> {
  const session = getAdminSession();
  const headers = new Headers(init.headers);
  if (!(init.body instanceof FormData) && init.body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (session) headers.set("x-bucks-admin-session", JSON.stringify(session));
  const res = await fetch(input, { ...init, headers, cache: "no-store" });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const message = typeof data.error === "string" && data.error ? data.error : "Request failed.";
    throw new Error(message);
  }
  return data as T;
}

export async function getOrders(filters: OrderFilters = {}) {
  await delay();
  const params = new URLSearchParams();
  if (filters.search?.trim()) params.set("search", filters.search.trim());
  if (filters.paymentStatus && filters.paymentStatus !== "All") params.set("paymentStatus", filters.paymentStatus);
  if (filters.orderStatus && filters.orderStatus !== "All") params.set("orderStatus", filters.orderStatus);
  if (filters.from) params.set("from", filters.from);
  if (filters.to) params.set("to", filters.to);
  if (filters.sort) params.set("sort", filters.sort);
  if (filters.dir) params.set("dir", filters.dir);
  if (filters.page) params.set("page", String(filters.page));
  if (filters.pageSize) params.set("pageSize", String(filters.pageSize));
  const query = params.toString();
  const data = await adminFetch<{ orders: Order[]; total: number; page: number; pageSize: number }>(
    `/api/admin/orders${query ? `?${query}` : ""}`,
  );
  return { orders: (data.orders ?? []).map((o) => ({ ...o })), total: data.total ?? 0, page: data.page ?? 1, pageSize: data.pageSize ?? 10 };
}

export async function getOrder(id: string) {
  await delay(120);
  const data = await adminFetch<{ order: Order }>(`/api/admin/orders/${encodeURIComponent(id)}`);
  return data.order ? { ...data.order } : null;
}

const NEXT_STATUS: Record<OrderStatus, OrderStatus | null> = {
  Placed: "Packed", Packed: "Shipped", Shipped: "Delivered", Delivered: null, Cancelled: null,
};

export async function updateOrderStatus(id: string, nextStatus: OrderStatus, shipment?: { courier: string; trackingNumber: string }) {
  await delay(150);
  if (nextStatus === "Cancelled") {
    // validation handled server-side; just call
  } else {
    const expected = NEXT_STATUS[(await getOrder(id))?.orderStatus ?? "Placed"];
    if (expected !== nextStatus) throw new Error(`Cannot move order to ${nextStatus}.`);
    if (nextStatus === "Shipped" && (!shipment?.courier?.trim() || !shipment?.trackingNumber?.trim())) {
      throw new Error("Courier name and tracking number are required to ship an order.");
    }
  }
  if (nextStatus === "Shipped" && shipment) {
    const data = await adminFetch<{ order: Order }>(`/api/admin/orders/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify({ action: "ship", courier: shipment.courier.trim(), trackingNumber: shipment.trackingNumber.trim() }),
    });
    return { ...data.order };
  }
  if (nextStatus === "Cancelled") {
    // cancel not yet supported server-side; update status
  }
  const data = await adminFetch<{ order: Order }>(`/api/admin/orders/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify({ action: "status", status: nextStatus }),
  });
  return { ...data.order };
}

export async function refundOrder(id: string, amount: number, reason: string) {
  await delay(150);
  const order = await getOrder(id);
  if (!order) throw new Error("Order not found.");
  if (order.paymentStatus !== "Paid") throw new Error("Only paid orders can be refunded.");
  if (!Number.isFinite(amount) || amount <= 0) throw new Error("Refund amount must be greater than zero.");
  if (amount > order.total) throw new Error("Refund amount cannot exceed the order total.");
  if (!reason.trim()) throw new Error("A refund reason is required.");
  const data = await adminFetch<{ order: Order }>(`/api/admin/orders/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify({ action: "refund", amount: Math.round(amount * 100) / 100, reason: reason.trim() }),
  });
  return { ...data.order };
}