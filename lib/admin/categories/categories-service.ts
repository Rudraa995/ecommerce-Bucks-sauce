import { getProducts, setProductCategories } from "@/lib/admin/products/products-service";
import { MOCK_CATEGORIES } from "./mock-categories";
import type { AdminCategory, CategoryFilters, CategoryFormInput, CategoryStatus } from "./types";

const NETWORK_DELAY_MS = 160;

let categories = structuredClone(MOCK_CATEGORIES);

function delay(ms = NETWORK_DELAY_MS) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function slugify(value: string) {
  return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

function productCounts(products: Awaited<ReturnType<typeof getProducts>>) {
  const counts = new Map<string, number>();
  products.forEach((product) => {
    product.categoryIds.forEach((categoryId) => {
      counts.set(categoryId, (counts.get(categoryId) ?? 0) + 1);
    });
  });
  return counts;
}

export async function getCategories(filters: CategoryFilters = {}) {
  await delay();
  const products = await getProducts({});
  const counts = productCounts(products);

  let result = categories.filter((category) => {
    if (filters.status && filters.status !== "All" && category.status !== filters.status) return false;
    if (filters.search?.trim()) {
      const q = filters.search.trim().toLowerCase();
      if (!category.name.toLowerCase().includes(q) && !category.slug.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  result = [...result].sort((a, b) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name));
  return result.map((category) => ({
    ...category,
    productCount: counts.get(category.id) ?? 0,
  }));
}

export async function getCategory(id: string) {
  await delay(120);
  const category = categories.find((entry) => entry.id === id);
  if (!category) return null;
  const products = await getProducts({});
  const counts = productCounts(products);
  return { ...category, productCount: counts.get(category.id) ?? 0 };
}

export async function createCategory(input: CategoryFormInput) {
  await delay();
  if (!input.name.trim()) throw new Error("Name is required.");
  if (!input.slug.trim()) throw new Error("Slug is required.");
  if (categories.some((category) => category.slug === input.slug.trim())) throw new Error("That slug is already in use.");
  const now = new Date().toISOString();
  const category = {
    id: `cat-${Date.now().toString(36)}`,
    name: input.name.trim(),
    slug: input.slug.trim(),
    description: input.description.trim(),
    image: input.image.trim() || null,
    status: input.status,
    displayOrder: Number(input.displayOrder) || categories.length + 1,
    createdAt: now,
    updatedAt: now,
  };
  categories = [...categories, category];
  await assignProducts(category.id, input.productIds);
  const products = await getProducts({});
  const counts = productCounts(products);
  return { ...category, productCount: counts.get(category.id) ?? 0 };
}

export async function updateCategory(id: string, input: CategoryFormInput) {
  await delay();
  const index = categories.findIndex((entry) => entry.id === id);
  if (index === -1) throw new Error("Category not found.");
  if (!input.name.trim()) throw new Error("Name is required.");
  if (!input.slug.trim()) throw new Error("Slug is required.");
  if (categories.some((category) => category.id !== id && category.slug === input.slug.trim())) {
    throw new Error("That slug is already in use.");
  }

  const updated = {
    ...categories[index],
    name: input.name.trim(),
    slug: input.slug.trim(),
    description: input.description.trim(),
    image: input.image.trim() || null,
    status: input.status,
    displayOrder: Number(input.displayOrder) || categories[index].displayOrder,
    updatedAt: new Date().toISOString(),
  };
  categories[index] = updated;
  await assignProducts(id, input.productIds);
  const products = await getProducts({});
  const counts = productCounts(products);
  return { ...updated, productCount: counts.get(id) ?? 0 };
}

export async function deleteCategory(id: string) {
  await delay(120);
  const category = categories.find((entry) => entry.id === id);
  if (!category) throw new Error("Category not found.");

  const products = await getProducts({});
  const affected = products.filter((product) => product.categoryIds.includes(id));
  await Promise.all(affected.map((product) => setProductCategories(product.id, product.categoryIds.filter((categoryId) => categoryId !== id))));

  categories = categories.filter((entry) => entry.id !== id);
  return { deleted: true, affectedCount: affected.length };
}

export async function reorderCategories(orderedIds: string[]) {
  await delay(120);
  const orderMap = new Map(orderedIds.map((id, index) => [id, index + 1]));
  categories = categories.map((category) => {
    const nextOrder = orderMap.get(category.id);
    return nextOrder ? { ...category, displayOrder: nextOrder, updatedAt: new Date().toISOString() } : category;
  });
  const products = await getProducts({});
  const counts = productCounts(products);
  return categories.map((category) => ({ ...category, productCount: counts.get(category.id) ?? 0 }));
}

export async function assignProducts(categoryId: string, productIds: string[]) {
  await delay(120);
  const products = await getProducts({});
  await Promise.all(
    products.map((product) => {
      const shouldInclude = productIds.includes(product.id);
      const currentlyIncluded = product.categoryIds.includes(categoryId);
      if (shouldInclude === currentlyIncluded) return Promise.resolve();
      const nextCategoryIds = shouldInclude
        ? [...product.categoryIds, categoryId]
        : product.categoryIds.filter((id) => id !== categoryId);
      return setProductCategories(product.id, nextCategoryIds);
    }),
  );
  return true;
}

export { slugify as slugifyCategory };
