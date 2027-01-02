import { getAdminSession } from "@/lib/admin-auth";
import type {
  AddStockInput,
  AdjustStockInput,
  BatchFilters,
  InventoryFilters,
  InventoryItem,
  StockBatch,
  StockHistoryEntry,
  StockHistoryFilters,
} from "./types";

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

export async function getInventory(filters: InventoryFilters = {}) {
  await delay();
  const params = new URLSearchParams();
  if (filters.search?.trim()) params.set("search", filters.search.trim());
  if (filters.status && filters.status !== "All") params.set("status", filters.status);
  const query = params.toString();
  const data = await adminFetch<{ items: InventoryItem[] }>(`/api/admin/inventory${query ? `?${query}` : ""}`);
  return data.items ?? [];
}

export async function addStock(input: AddStockInput) {
  await delay();
  const data = await adminFetch<{ batchId: string; onHand: number }>(`/api/admin/inventory/add-stock`, {
    method: "POST",
    body: JSON.stringify(input),
  });
  return { batch: { id: data.batchId } as any, onHand: data.onHand };
}

export async function adjustStock(input: AdjustStockInput) {
  await delay();
  const data = await adminFetch<{ onHand: number }>(`/api/admin/inventory/adjust`, {
    method: "POST",
    body: JSON.stringify(input),
  });
  return { onHand: data.onHand };
}

export async function updateLowStockLimit(input: { productId: string; lowStockLimit: number }) {
  await delay();
  const data = await adminFetch<{ lowStockLimit: number }>(`/api/admin/inventory/limit`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
  return data.lowStockLimit;
}

export async function getStockHistory(filters: StockHistoryFilters = {}) {
  await delay();
  const params = new URLSearchParams();
  if (filters.productId) params.set("productId", filters.productId);
  if (filters.type && filters.type !== "All") params.set("type", filters.type);
  if (filters.from) params.set("from", filters.from);
  if (filters.to) params.set("to", filters.to);
  const query = params.toString();
  const data = await adminFetch<{ history: StockHistoryEntry[] }>(`/api/admin/inventory/history${query ? `?${query}` : ""}`);
  return data.history ?? [];
}

export async function getBatches(filters: BatchFilters = {}) {
  await delay();
  const params = new URLSearchParams();
  if (filters.productId) params.set("productId", filters.productId);
  if (filters.expired) params.set("expired", "true");
  if (filters.expiringInDays) params.set("expiringInDays", String(filters.expiringInDays));
  const query = params.toString();
  const data = await adminFetch<{ batches: StockBatch[] }>(`/api/admin/inventory/batches${query ? `?${query}` : ""}`);
  return data.batches ?? [];
}