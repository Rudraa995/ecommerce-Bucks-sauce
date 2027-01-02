import { getAdminSession } from "@/lib/admin-auth";
import type { Subscriber, SubscriberFilters, SubscriberStats, SubscriberStatus } from "./types";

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

export async function getSubscribers(filters: SubscriberFilters = {}) {
  await delay();
  const params = new URLSearchParams();
  if (filters.search?.trim()) params.set("search", filters.search.trim());
  if (filters.status && filters.status !== "All") params.set("status", filters.status);
  if (filters.from) params.set("from", filters.from);
  if (filters.to) params.set("to", filters.to);
  if (filters.sort) params.set("sort", filters.sort);
  if (filters.dir) params.set("dir", filters.dir);
  if (filters.page) params.set("page", String(filters.page));
  if (filters.pageSize) params.set("pageSize", String(filters.pageSize));
  const query = params.toString();
  const data = await adminFetch<{ subscribers: Subscriber[]; total: number; page: number; pageSize: number }>(
    `/api/admin/subscribers${query ? `?${query}` : ""}`,
  );
  return {
    subscribers: (data.subscribers ?? []).map((s) => ({ ...s })),
    total: data.total ?? 0,
    page: data.page ?? 1,
    pageSize: data.pageSize ?? 10,
  };
}

export async function getSubscriberStats() {
  await delay(80);
  return adminFetch<SubscriberStats>(`/api/admin/subscribers/stats`);
}

export async function updateSubscriberStatus(id: string, status: SubscriberStatus) {
  await delay(120);
  const data = await adminFetch<{ subscriber: Subscriber }>(`/api/admin/subscribers/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
  return { ...data.subscriber };
}

export async function deleteSubscriber(id: string) {
  await delay(120);
  await adminFetch<{ ok: boolean }>(`/api/admin/subscribers/${encodeURIComponent(id)}`, { method: "DELETE" });
  return true;
}