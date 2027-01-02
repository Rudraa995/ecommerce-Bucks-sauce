import { getAdminSession } from "@/lib/admin-auth";
import type {
  AdminProduct,
  ProductFilters,
  ProductFormInput,
} from "./types";

const NETWORK_DELAY_MS = 120;

function delay(ms = NETWORK_DELAY_MS) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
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

export async function getProducts(filters: ProductFilters = {}) {
  await delay();
  const params = new URLSearchParams();
  if (filters.search?.trim()) params.set("search", filters.search.trim());
  if (filters.status && filters.status !== "All") params.set("status", filters.status);
  if (filters.categoryId && filters.categoryId !== "All") {
    params.set("categoryId", filters.categoryId);
  }
  if (filters.lowStock) params.set("lowStock", "true");
  if (filters.outOfStock) params.set("outOfStock", "true");
  const query = params.toString();
  const data = await adminFetch<{ products: AdminProduct[] }>(
    `/api/admin/products${query ? `?${query}` : ""}`,
  );
  return Array.isArray(data.products) ? data.products : [];
}

export async function getProduct(id: string) {
  await delay();
  try {
    const data = await adminFetch<{ product: AdminProduct }>(
      `/api/admin/products/${encodeURIComponent(id)}`,
    );
    return data.product ?? null;
  } catch (error) {
    if (error instanceof Error && /not found/i.test(error.message)) return null;
    throw error;
  }
}

export async function createProduct(input: ProductFormInput) {
  await delay();
  const data = await adminFetch<{ product: AdminProduct }>("/api/admin/products", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return data.product;
}

export async function updateProduct(id: string, input: ProductFormInput) {
  await delay();
  const data = await adminFetch<{ product: AdminProduct }>(
    `/api/admin/products/${encodeURIComponent(id)}`,
    {
      method: "PUT",
      body: JSON.stringify(input),
    },
  );
  return data.product;
}

export async function setProductCategories(id: string, categoryIds: string[]) {
  await delay();
  const data = await adminFetch<{ product: AdminProduct }>(
    `/api/admin/products/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify({ action: "categories", categoryIds }),
    },
  );
  return data.product;
}

export async function deleteProduct(id: string) {
  await delay();
  await adminFetch<{ ok: boolean }>(`/api/admin/products/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  return true;
}

export async function reorderProducts(orderedIds: string[]) {
  await delay();
  const data = await adminFetch<{ products: AdminProduct[] }>(
    "/api/admin/products/reorder",
    {
      method: "POST",
      body: JSON.stringify({ orderedIds }),
    },
  );
  return Array.isArray(data.products) ? data.products : [];
}

export async function updateProductStock(id: string, stock: number) {
  await delay(80);
  const data = await adminFetch<{ product: AdminProduct }>(
    `/api/admin/products/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify({ action: "stock", stock }),
    },
  );
  return data.product;
}

export async function updateProductLowStockLimit(id: string, lowStockLimit: number) {
  await delay(80);
  const data = await adminFetch<{ product: AdminProduct }>(
    `/api/admin/products/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify({ action: "lowStockLimit", lowStockLimit }),
    },
  );
  return data.product;
}

export async function uploadProductImage(file: File) {
  const form = new FormData();
  form.append("file", file);
  const data = await adminFetch<{ image: { id: string; url: string } }>(
    "/api/admin/products/upload",
    {
      method: "POST",
      body: form,
    },
  );
  return data.image;
}
