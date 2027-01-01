import { MOCK_PRODUCTS } from "./mock-products";
import type {
  AdminProduct,
  ProductFilters,
  ProductFormInput,
  ProductStatus,
} from "./types";

const NETWORK_DELAY_MS = 160;

let products: AdminProduct[] = structuredClone(MOCK_PRODUCTS);

function delay(ms = NETWORK_DELAY_MS) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function normalize(value: string) {
  return value.trim().toLowerCase();
}

function toNumber(value: string) {
  const n = Number(value);
  return Number.isFinite(n) ? n : NaN;
}

export function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function makeId() {
  return `prod-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export async function getProducts(filters: ProductFilters = {}) {
  await delay();
  const { search = "", status = "All", lowStock = false, outOfStock = false } = filters;

  let result = products.filter((product) => {
    if (status !== "All" && product.status !== status) return false;
    if (lowStock && !(product.stock > 0 && product.stock <= product.lowStockLimit)) return false;
    if (outOfStock && product.stock !== 0) return false;
    if (search.trim()) {
      const q = normalize(search);
      if (!product.name.toLowerCase().includes(q) && !product.sku.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  result = [...result].sort((a, b) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name));
  return structuredClone(result);
}

export async function getProduct(id: string) {
  await delay(120);
  const product = products.find((entry) => entry.id === id);
  return product ? structuredClone(product) : null;
}

function validateUnique(product: Partial<AdminProduct>, currentId?: string) {
  if (product.slug) {
    const clash = products.find(
      (entry) => entry.slug === product.slug && entry.id !== currentId,
    );
    if (clash) throw new Error("That slug is already in use. Choose a different one.");
  }
  if (product.sku) {
    const clash = products.find(
      (entry) => entry.sku === product.sku && entry.id !== currentId,
    );
    if (clash) throw new Error("That SKU is already in use. Choose a different one.");
  }
}

function fromInput(input: ProductFormInput, currentId?: string): AdminProduct {
  const now = new Date().toISOString();
  const existing = currentId ? products.find((entry) => entry.id === currentId) : undefined;

  const price = toNumber(input.price);
  const compareAt = input.compareAtPrice.trim() ? toNumber(input.compareAtPrice) : null;
  const stock = toNumber(input.stock);
  const lowStockLimit = toNumber(input.lowStockLimit);
  const displayOrder = toNumber(input.displayOrder);

  if (!input.name.trim()) throw new Error("Name is required.");
  if (!input.slug.trim()) throw new Error("Slug is required.");
  if (!Number.isFinite(price) || price <= 0) throw new Error("Price must be greater than 0.");
  if (compareAt !== null && (!Number.isFinite(compareAt) || compareAt <= price)) {
    throw new Error("Crossed-out price must be higher than the price.");
  }
  if (!input.sku.trim()) throw new Error("SKU is required.");
  if (!Number.isInteger(stock) || stock < 0) throw new Error("Stock must be a whole number of 0 or more.");
  if (!Number.isInteger(lowStockLimit) || lowStockLimit < 0) {
    throw new Error("Low-stock limit must be a whole number of 0 or more.");
  }
  if (!input.images.length) throw new Error("At least one image is required.");
  if (!Number.isFinite(displayOrder) || displayOrder < 0) {
    throw new Error("Display order must be 0 or more.");
  }

  validateUnique({ slug: input.slug.trim(), sku: input.sku.trim() }, currentId);

  const product: AdminProduct = {
    id: currentId ?? makeId(),
    name: input.name.trim(),
    slug: input.slug.trim(),
    shortDescription: input.shortDescription.trim(),
    description: input.description.trim(),
    ingredients: input.ingredients.trim(),
    price,
    compareAtPrice: compareAt,
    bottleSize: input.bottleSize.trim(),
    images: input.images.map((image) => ({ id: image.id, url: image.url })),
    mainImageIndex: Math.min(Math.max(0, input.mainImageIndex), input.images.length - 1),
    cardBg: input.cardBg,
    labels: input.labels.map((label) => label.trim()).filter(Boolean),
    stock,
    lowStockLimit,
    sku: input.sku.trim(),
    status: input.status,
    displayOrder,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };

  return product;
}

export async function createProduct(input: ProductFormInput) {
  await delay();
  const product = fromInput(input);
  products = [...products, product];
  return structuredClone(product);
}

export async function updateProduct(id: string, input: ProductFormInput) {
  await delay();
  const index = products.findIndex((entry) => entry.id === id);
  if (index === -1) throw new Error("Product not found.");
  const product = fromInput(input, id);
  products = products.map((entry) => (entry.id === id ? product : entry));
  return structuredClone(product);
}

export async function deleteProduct(id: string) {
  await delay(120);
  const exists = products.some((entry) => entry.id === id);
  if (!exists) throw new Error("Product not found.");
  products = products.filter((entry) => entry.id !== id);
  return true;
}

export async function reorderProducts(orderedIds: string[]) {
  await delay(120);
  const orderMap = new Map(orderedIds.map((id, index) => [id, index + 1]));
  products = products.map((product) => {
    const nextOrder = orderMap.get(product.id);
    return nextOrder ? { ...product, displayOrder: nextOrder, updatedAt: new Date().toISOString() } : product;
  });
  return structuredClone(products);
}

export async function updateProductStock(id: string, stock: number) {
  await delay(80);
  const index = products.findIndex((entry) => entry.id === id);
  if (index === -1) throw new Error("Product not found.");
  products = products.map((entry) =>
    entry.id === id ? { ...entry, stock, updatedAt: new Date().toISOString() } : entry,
  );
  const updated = products.find((entry) => entry.id === id)!;
  return structuredClone(updated);
}

export async function updateProductLowStockLimit(id: string, lowStockLimit: number) {
  await delay(80);
  const index = products.findIndex((entry) => entry.id === id);
  if (index === -1) throw new Error("Product not found.");
  products = products.map((entry) =>
    entry.id === id ? { ...entry, lowStockLimit, updatedAt: new Date().toISOString() } : entry,
  );
  const updated = products.find((entry) => entry.id === id)!;
  return structuredClone(updated);
}
