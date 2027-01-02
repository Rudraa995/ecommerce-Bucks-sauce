import { getAdminSession } from "@/lib/admin-auth";
import type { Customer, CustomerFilters, CustomerSummary } from "./types";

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

export async function getCustomers(filters: CustomerFilters = {}) {
  await delay();
  const params = new URLSearchParams();
  if (filters.search?.trim()) params.set("search", filters.search.trim());
  if (filters.from) params.set("from", filters.from);
  if (filters.to) params.set("to", filters.to);
  if (filters.hasOrders && filters.hasOrders !== "all") params.set("hasOrders", filters.hasOrders);
  if (filters.sort) params.set("sort", filters.sort);
  if (filters.dir) params.set("dir", filters.dir);
  if (filters.page) params.set("page", String(filters.page));
  if (filters.pageSize) params.set("pageSize", String(filters.pageSize));
  const query = params.toString();
  const data = await adminFetch<{ customers: CustomerSummary[]; total: number; page: number; pageSize: number }>(
    `/api/admin/customers${query ? `?${query}` : ""}`,
  );
  return {
    customers: (data.customers ?? []).map((c) => ({ ...c, customer: { ...c.customer } })),
    total: data.total ?? 0,
    page: data.page ?? 1,
    pageSize: data.pageSize ?? 10,
  };
}

export async function getCustomer(id: string) {
  await delay(120);
  const data = await adminFetch<{ customer: Customer; summary: CustomerSummary }>(`/api/admin/customers/${encodeURIComponent(id)}`);
  return { customer: { ...data.customer }, summary: { ...data.summary, customer: { ...data.summary.customer } } };
}

export async function getCustomerOrders(customer: { email: string; phone: string }) {
  await delay(120);
  // fetch all orders and filter client-side (matches previous behavior)
  const res = await adminFetch<{ orders: any[]; total: number }>(`/api/admin/orders?pageSize=10000`);
  return (res.orders ?? [])
    .filter((o: any) => o.customerEmail?.toLowerCase() === customer.email?.toLowerCase() || (customer.phone && o.customerPhone?.replace(/\s+/g, "") === customer.phone?.replace(/\s+/g, "")))
    .sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}