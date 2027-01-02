import { getAdminSession } from "@/lib/admin-auth";
import type { AdminCategory, CategoryFilters, CategoryFormInput } from "./types";

const NETWORK_DELAY_MS = 160;

function delay(ms = NETWORK_DELAY_MS) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function slugify(value: string) {
  return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

async function adminFetch<T>(input: string, init: RequestInit = {}): Promise<T> {
  const session = getAdminSession();
  const headers = new Headers(init.headers);
  if (init.body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (session) {
    headers.set("x-bucks-admin-session", JSON.stringify(session));
  }

  const res = await fetch(input, {
    ...init,
    headers,
    cache: "no-store",
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const message =
      typeof data.error === "string" && data.error
        ? data.error
        : "Request failed. Please try again.";
    throw new Error(message);
  }
  return data as T;
}

export async function getCategories(filters: CategoryFilters = {}) {
  await delay();
  const params = new URLSearchParams();
  if (filters.search?.trim()) params.set("search", filters.search.trim());
  if (filters.status && filters.status !== "All") params.set("status", filters.status);
  const query = params.toString();
  const data = await adminFetch<{
    categories: Array<AdminCategory & { productCount: number }>;
  }>(`/api/admin/categories${query ? `?${query}` : ""}`);
  return Array.isArray(data.categories) ? data.categories : [];
}

export async function getCategory(id: string) {
  await delay(120);
  try {
    const data = await adminFetch<{
      category: AdminCategory & { productCount: number };
    }>(`/api/admin/categories/${encodeURIComponent(id)}`);
    return data.category ?? null;
  } catch (error) {
    if (error instanceof Error && /not found/i.test(error.message)) return null;
    throw error;
  }
}

export async function createCategory(input: CategoryFormInput) {
  await delay();
  const data = await adminFetch<{
    category: AdminCategory & { productCount: number };
  }>("/api/admin/categories", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return data.category;
}

export async function updateCategory(id: string, input: CategoryFormInput) {
  await delay();
  const data = await adminFetch<{
    category: AdminCategory & { productCount: number };
  }>(`/api/admin/categories/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify(input),
  });
  return data.category;
}

export async function deleteCategory(id: string) {
  await delay(120);
  const data = await adminFetch<{ deleted: boolean; affectedCount: number }>(
    `/api/admin/categories/${encodeURIComponent(id)}`,
    { method: "DELETE" },
  );
  return {
    deleted: data.deleted ?? true,
    affectedCount: Number(data.affectedCount) || 0,
  };
}

export async function reorderCategories(orderedIds: string[]) {
  await delay(120);
  const data = await adminFetch<{
    categories: Array<AdminCategory & { productCount: number }>;
  }>("/api/admin/categories/reorder", {
    method: "POST",
    body: JSON.stringify({ orderedIds }),
  });
  return Array.isArray(data.categories) ? data.categories : [];
}

export async function assignProducts(categoryId: string, productIds: string[]) {
  await delay(120);
  const data = await adminFetch<{ ok: boolean }>(
    `/api/admin/categories/${encodeURIComponent(categoryId)}/assign`,
    {
      method: "POST",
      body: JSON.stringify({ productIds }),
    },
  );
  return Boolean(data.ok);
}

export { slugify as slugifyCategory };
