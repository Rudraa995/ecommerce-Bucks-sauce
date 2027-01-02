import { getAdminSession } from "@/lib/admin-auth";
import type {
  Enquiry,
  EnquiryFilters,
  EnquiryNote,
  EnquiryStats,
  EnquiryStatus,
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
  if (session) {
    headers.set("x-bucks-admin-session", JSON.stringify(session));
  }
  const res = await fetch(input, { ...init, headers, cache: "no-store" });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const message = typeof data.error === "string" && data.error ? data.error : "Request failed.";
    throw new Error(message);
  }
  return data as T;
}

export async function getEnquiries(filters: EnquiryFilters = {}) {
  await delay();
  const params = new URLSearchParams();
  if (filters.type) params.set("type", filters.type);
  if (filters.search?.trim()) params.set("search", filters.search.trim());
  if (filters.status && filters.status !== "All") params.set("status", filters.status);
  if (filters.from) params.set("from", filters.from);
  if (filters.to) params.set("to", filters.to);
  if (filters.city) params.set("city", filters.city);
  if (filters.sort) params.set("sort", filters.sort);
  if (filters.dir) params.set("dir", filters.dir);
  if (filters.page) params.set("page", String(filters.page));
  if (filters.pageSize) params.set("pageSize", String(filters.pageSize));
  const query = params.toString();
  const data = await adminFetch<{ enquiries: Enquiry[]; total: number; page: number; pageSize: number }>(
    `/api/admin/enquiries${query ? `?${query}` : ""}`,
  );
  return {
    enquiries: (data.enquiries ?? []).map((e) => ({ ...e, notes: [...(e.notes ?? [])] })),
    total: data.total ?? 0,
    page: data.page ?? 1,
    pageSize: data.pageSize ?? 10,
  };
}

export async function getEnquiry(id: string) {
  await delay(120);
  const data = await adminFetch<{ enquiry: Enquiry }>(`/api/admin/enquiries/${encodeURIComponent(id)}`);
  const e = data.enquiry;
  return e ? { ...e, notes: [...(e.notes ?? [])] } : null;
}

export async function updateStatus(id: string, status: EnquiryStatus) {
  await delay(120);
  const data = await adminFetch<{ enquiry: Enquiry }>(`/api/admin/enquiries/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify({ action: "status", status }),
  });
  const e = data.enquiry;
  return { ...e, notes: [...(e.notes ?? [])] };
}

export async function addNote(id: string, text: string, adminName: string) {
  await delay(120);
  const data = await adminFetch<{ enquiry: Enquiry }>(`/api/admin/enquiries/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify({ action: "note", text }),
  });
  const e = data.enquiry;
  return { ...e, notes: [...(e.notes ?? [])] };
}

export async function deleteEnquiry(id: string) {
  await delay(120);
  await adminFetch<{ ok: boolean }>(`/api/admin/enquiries/${encodeURIComponent(id)}`, { method: "DELETE" });
  return true;
}

export async function getEnquiryStats() {
  await delay(80);
  return adminFetch<EnquiryStats>(`/api/admin/enquiries/stats`);
}