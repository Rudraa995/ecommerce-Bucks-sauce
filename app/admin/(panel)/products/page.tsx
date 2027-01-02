"use client";


import { faFilter, faPlus, faRotateLeft, faMagnifyingGlass } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getProducts, deleteProduct, updateProduct, reorderProducts } from "@/lib/admin/products/products-service";
import { getCategories } from "@/lib/admin/categories/categories-service";
import type { AdminCategory } from "@/lib/admin/categories/types";
import type { AdminProduct, ProductFilters } from "@/lib/admin/products/types";
import { ProductsTable } from "@/components/admin/products/products-table";
import { useToast } from "@/components/admin/orders/toast-provider";
import { cn } from "@/lib/utils";

const STATUS_OPTIONS = ["All", "Active", "Hidden"] as const;

function SkeletonRows() {
  return (
    <div className="overflow-hidden rounded-xl border border-[var(--admin-border)]">
      <div className="divide-y divide-[#F2EEE6]">
        {Array.from({ length: 5 }).map((_, index) => (
          <div key={index} className="flex items-center gap-4 px-4 py-4">
            <div className="h-10 w-10 animate-pulse rounded-[10px] bg-[var(--admin-row-hover)]" />
            <div className="h-4 w-40 animate-pulse rounded bg-[var(--admin-row-hover)]" />
            <div className="h-4 w-24 animate-pulse rounded bg-[var(--admin-row-hover)]" />
            <div className="ml-auto h-4 w-16 animate-pulse rounded bg-[var(--admin-row-hover)]" />
            <div className="h-5 w-16 animate-pulse rounded-full bg-[var(--admin-row-hover)]" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ProductsPage() {
  const router = useRouter();
  const { toast } = useToast();

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<ProductFilters["status"]>("All");
  const [categoryId, setCategoryId] = useState<ProductFilters["categoryId"]>("All");
  const [lowStock, setLowStock] = useState(false);
  const [outOfStock, setOutOfStock] = useState(false);

  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const hasFilters = search.trim().length > 0 || status !== "All" || categoryId !== "All" || lowStock || outOfStock;
  const reorderDisabled = hasFilters;

  useEffect(() => {
    let active = true;
    getCategories({ status: "All" })
      .then((result) => {
        if (active) setCategories(result as AdminCategory[]);
      })
      .catch(() => {
        if (active) setCategories([]);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    getProducts({ search, status, categoryId, lowStock, outOfStock })
      .then((result) => {
        if (!active) return;
        setProducts(result);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Could not load products.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [search, status, categoryId, lowStock, outOfStock, reloadKey]);

  async function handleToggleStatus(product: AdminProduct) {
    try {
      const updated = await updateProduct(product.id, {
        ...toFormInput(product),
        status: product.status === "Active" ? "Hidden" : "Active",
      });
      setProducts((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      toast(`Product ${updated.status === "Active" ? "activated" : "hidden"}`);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not update product", "error");
    }
  }

  async function handleDelete(product: AdminProduct) {
    if (!window.confirm(`Delete ${product.name}? This cannot be undone.`)) return;
    try {
      await deleteProduct(product.id);
      setProducts((current) => current.filter((item) => item.id !== product.id));
      toast("Product deleted");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not delete product", "error");
    }
  }

  async function handleMove(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= products.length) return;
    const next = [...products];
    [next[index], next[target]] = [next[target], next[index]];
    setProducts(next);
    try {
      await reorderProducts(next.map((product) => product.id));
      toast("Display order updated");
    } catch (err) {
      setProducts(products);
      toast(err instanceof Error ? err.message : "Could not reorder products", "error");
    }
  }

  function clearFilters() {
    setSearch("");
    setStatus("All");
    setLowStock(false);
    setOutOfStock(false);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.025em] text-[var(--admin-text)] sm:text-[27px]">
            Products
          </h1>
          <p className="mt-1.5 text-[13.5px] leading-[1.55] text-[var(--admin-muted)]">
            Manage your sauce catalog, pricing and inventory.
          </p>
        </div>
        <button
          type="button"
          onClick={() => router.push("/admin/products/new")}
          className="inline-flex h-9 items-center gap-1.5 rounded-[10px] bg-[var(--admin-green)] px-3.5 text-[12.5px] font-medium text-white transition-colors hover:bg-[#24552D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-green)]"
        >
          <FontAwesomeIcon icon={faPlus} aria-hidden="true" className="h-3.5 w-3.5" />
          Add product
        </button>
      </div>

      <div className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-card)] p-4 shadow-[0_1px_2px_rgba(23,18,10,0.04)] sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative w-full lg:max-w-[260px]">
            <FontAwesomeIcon icon={faMagnifyingGlass} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--admin-muted)]" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search products"
              placeholder="Name or SKU…"
              className="admin-control h-10 w-full pl-9 pr-3 text-[13px]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value as ProductFilters["status"])}
              aria-label="Filter by status"
              className="admin-control h-10 text-[13px]"
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option === "All" ? "All statuses" : option}
                </option>
              ))}
            </select>

            <select
              value={categoryId}
              onChange={(event) => setCategoryId(event.target.value)}
              aria-label="Filter by category"
              className="admin-control h-10 text-[13px]"
            >
              <option value="All">All categories</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>

            <label className="inline-flex cursor-pointer select-none items-center gap-2 rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-card)] px-3 py-2 text-[12.5px] text-[var(--admin-text)]">
              <input
                type="checkbox"
                checked={lowStock}
                onChange={(event) => setLowStock(event.target.checked)}
                className="admin-checkbox"
              />
              Low stock
            </label>

            <label className="inline-flex cursor-pointer select-none items-center gap-2 rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-card)] px-3 py-2 text-[12.5px] text-[var(--admin-text)]">
              <input
                type="checkbox"
                checked={outOfStock}
                onChange={(event) => setOutOfStock(event.target.checked)}
                className="admin-checkbox"
              />
              Out of stock
            </label>

            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex h-10 items-center gap-1.5 rounded-[10px] px-3 text-[12.5px] font-medium text-[#8A5A00] transition-colors hover:bg-[#FBF6EA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
              >
                <FontAwesomeIcon icon={faRotateLeft} aria-hidden="true" className="h-3.5 w-3.5" />
                Clear filters
              </button>
            )}
          </div>
        </div>

        {reorderDisabled && products.length > 0 && (
          <p className="mt-3 text-[11.5px] text-[var(--admin-muted)]">
            Reordering is disabled while searching or filtering.
          </p>
        )}
      </div>

      {loading ? (
        <SkeletonRows />
      ) : error ? (
        <div className="flex min-h-[260px] flex-col items-center justify-center rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-card)] px-6 py-12 text-center">
          <p className="text-[14px] font-medium text-[var(--admin-text)]">Could not load products</p>
          <p className="mt-1 text-[12.5px] text-[var(--admin-muted)]">{error}</p>
          <button
            type="button"
            onClick={() => setReloadKey((value) => value + 1)}
            className="mt-4 inline-flex h-9 items-center rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-card)] px-3.5 text-[12.5px] font-medium text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
          >
            Retry
          </button>
        </div>
      ) : products.length === 0 ? (
        <div className="flex min-h-[260px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--admin-border)] bg-[var(--admin-card)] px-6 py-12 text-center">
          <p className="text-[14px] font-medium text-[var(--admin-text)]">No products match your filters</p>
          <p className="mt-1 text-[12.5px] text-[var(--admin-muted)]">Try a different search or clear the filters.</p>
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 inline-flex h-9 items-center rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-card)] px-3.5 text-[12.5px] font-medium text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <ProductsTable
          products={products}
          reorderDisabled={reorderDisabled}
          onToggleStatus={handleToggleStatus}
          onDelete={handleDelete}
          onMove={handleMove}
        />
      )}
    </div>
  );
}

function toFormInput(product: AdminProduct) {
  return {
    name: product.name,
    slug: product.slug,
    shortDescription: product.shortDescription,
    description: product.description,
    ingredients: product.ingredients,
    price: String(product.price),
    compareAtPrice: product.compareAtPrice === null ? "" : String(product.compareAtPrice),
    bottleSize: product.bottleSize,
    images: product.images.map((image) => ({ ...image })),
    mainImageIndex: product.mainImageIndex,
    cardBg: product.cardBg,
    labels: [...product.labels],
    categoryIds: [...product.categoryIds],
    stock: String(product.stock),
    lowStockLimit: String(product.lowStockLimit),
    sku: product.sku,
    status: product.status,
    displayOrder: String(product.displayOrder),
  };
}
