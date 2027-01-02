"use client";


import { faFilter, faImage, faPlus, faRotateLeft, faMagnifyingGlass, faTrash } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";


import { useCallback, useEffect, useState } from "react";

import { getCategories, deleteCategory, reorderCategories } from "@/lib/admin/categories/categories-service";
import { getProducts } from "@/lib/admin/products/products-service";
import type { AdminCategory, CategoryFilters } from "@/lib/admin/categories/types";
import { CategoryDrawer } from "@/components/admin/categories/category-drawer";
import { useToast } from "@/components/admin/orders/toast-provider";
import { cn } from "@/lib/utils";

type CategoryWithCount = AdminCategory & { productCount: number };

function SkeletonRows() {
  return (
    <div className="overflow-hidden rounded-xl border border-[var(--admin-border)]">
      <div className="divide-y divide-[var(--admin-border)]">
        {Array.from({ length: 5 }).map((_, index) => (
          <div key={index} className="flex items-center gap-4 px-4 py-4">
            <div className="h-10 w-10 animate-pulse rounded-[10px] bg-[var(--admin-row-hover)]" />
            <div className="h-4 w-40 animate-pulse rounded bg-[var(--admin-row-hover)]" />
            <div className="ml-auto h-4 w-16 animate-pulse rounded bg-[var(--admin-row-hover)]" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function CategoriesPage() {
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<CategoryFilters["status"]>("All");
  const [categories, setCategories] = useState<CategoryWithCount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<AdminCategory | null>(null);
  const [uncategorizedCount, setUncategorizedCount] = useState(0);

  const hasFilters = search.trim().length > 0 || status !== "All";
  const reorderDisabled = hasFilters;

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [result, products] = await Promise.all([getCategories({ search, status }), getProducts({})]);
      setCategories(result as CategoryWithCount[]);
      setUncategorizedCount(products.filter((product) => product.categoryIds.length === 0).length);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load categories.");
    } finally {
      setLoading(false);
    }
  }, [search, status]);

  useEffect(() => {
    load();
  }, [load, reloadKey]);

  async function handleDelete(category: CategoryWithCount) {
    const message = category.productCount > 0
      ? `Delete ${category.name}? ${category.productCount} product${category.productCount === 1 ? "" : "s"} will be unassigned.`
      : `Delete ${category.name}?`;
    if (!window.confirm(message)) return;
    try {
      const result = await deleteCategory(category.id);
      toast(`Category deleted. ${result.affectedCount} product${result.affectedCount === 1 ? "" : "s"} unassigned.`);
      setReloadKey((value) => value + 1);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not delete category", "error");
    }
  }

  async function handleMove(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= categories.length) return;
    const next = [...categories];
    [next[index], next[target]] = [next[target], next[index]];
    setCategories(next);
    try {
      const result = await reorderCategories(next.map((category) => category.id));
      setCategories(result as CategoryWithCount[]);
      toast("Display order updated");
    } catch (err) {
      setReloadKey((value) => value + 1);
      toast(err instanceof Error ? err.message : "Could not reorder categories", "error");
    }
  }

  function handleSaved() {
    setDrawerOpen(false);
    setEditing(null);
    setReloadKey((value) => value + 1);
  }

  const total = categories.length;
  const active = categories.filter((category) => category.status === "Active").length;
  const hidden = categories.filter((category) => category.status === "Hidden").length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.025em] text-[var(--admin-text)] sm:text-[27px]">
            Categories
          </h1>
          <p className="mt-1.5 text-[13.5px] leading-[1.55] text-[var(--admin-muted)]">
            Organise products into collections.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setDrawerOpen(true);
          }}
          className="inline-flex h-9 items-center gap-1.5 rounded-[10px] bg-[#2F6B3A] px-3.5 text-[12.5px] font-medium text-white transition-colors hover:bg-[#24552D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2F6B3A]"
        >
          <FontAwesomeIcon icon={faPlus} aria-hidden="true" className="h-3.5 w-3.5" />
          Add category
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Total categories", value: total },
          { label: "Active", value: active },
          { label: "Hidden", value: hidden },
          { label: "Products without a category", value: uncategorizedCount },
        ].map((card) => (
          <div key={card.label} className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-card)] p-4 shadow-[0_1px_2px_rgba(23,18,10,0.04)]">
            <p className="text-[11.5px] font-medium text-[var(--admin-muted)]">{card.label}</p>
            <p className="mt-2 text-[22px] font-semibold leading-none tracking-[-0.02em] text-[var(--admin-text)]">{card.value}</p>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-card)] p-4 shadow-[0_1px_2px_rgba(23,18,10,0.04)] sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative w-full lg:max-w-[260px]">
            <FontAwesomeIcon icon={faMagnifyingGlass} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--admin-muted)]" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search categories"
              placeholder="Name or slug…"
              className="admin-control h-10 w-full pl-9 pr-3 text-[13px]"
            />
          </div>
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value as CategoryFilters["status"])}
            aria-label="Filter by status"
            className="admin-control h-10 text-[13px]"
          >
            <option value="All">All statuses</option>
            <option value="Active">Active</option>
            <option value="Hidden">Hidden</option>
          </select>
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setStatus("All");
              }}
              className="inline-flex h-10 items-center gap-1.5 rounded-[10px] px-3 text-[12.5px] font-medium text-[#8A5A00] transition-colors hover:bg-[var(--admin-row-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
            >
              <FontAwesomeIcon icon={faRotateLeft} aria-hidden="true" className="h-3.5 w-3.5" />
              Clear filters
            </button>
          )}
          {reorderDisabled && categories.length > 0 && (
            <p className="text-[11.5px] text-[var(--admin-muted)]">Reordering is disabled while searching or filtering.</p>
          )}
        </div>
      </div>

      {loading ? (
        <SkeletonRows />
      ) : error ? (
        <div className="flex min-h-[260px] flex-col items-center justify-center rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-card)] px-6 py-12 text-center">
          <p className="text-[14px] font-medium text-[var(--admin-text)]">Could not load categories</p>
          <p className="mt-1 text-[12.5px] text-[var(--admin-muted)]">{error}</p>
          <button
            type="button"
            onClick={() => setReloadKey((value) => value + 1)}
            className="mt-4 inline-flex h-9 items-center rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-card)] px-3.5 text-[12.5px] font-medium text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
          >
            Retry
          </button>
        </div>
      ) : categories.length === 0 ? (
        <div className="flex min-h-[260px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--admin-border)] bg-[var(--admin-card)] px-6 py-12 text-center">
          <p className="text-[14px] font-medium text-[var(--admin-text)]">No categories match your filters</p>
          <p className="mt-1 text-[12.5px] text-[var(--admin-muted)]">Try a different search or clear the filters.</p>
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setStatus("All");
              }}
              className="mt-4 inline-flex h-9 items-center rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-card)] px-3.5 text-[12.5px] font-medium text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[var(--admin-border)]">
          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead className="bg-[var(--admin-table-header)]">
              <tr className="text-[10.5px] font-semibold uppercase tracking-[0.09em] text-[var(--admin-muted)]">
                <th scope="col" className="px-4 py-3">Image</th>
                <th scope="col" className="px-4 py-3">Name</th>
                <th scope="col" className="px-4 py-3">Slug</th>
                <th scope="col" className="px-4 py-3 text-right">Products</th>
                <th scope="col" className="px-4 py-3">Status</th>
                <th scope="col" className="px-4 py-3 text-right">Order</th>
                <th scope="col" className="px-4 py-3">Last updated</th>
                <th scope="col" className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {categories.map((category, index) => (
                <tr key={category.id} className="text-[13px] text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)]">
                  <td className="px-4 py-3">
                    <span className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-input)] p-1">
                      {category.image ? (
                        <img src={category.image} alt={category.name} className="h-full w-full object-contain" />
                      ) : (
                        <span className="text-[10px] text-[var(--admin-muted)]">—</span>
                      )}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="block font-medium text-[var(--admin-text)]">{category.name}</span>
                    <span className="mt-0.5 block text-[11.5px] text-[var(--admin-muted)]">{category.description || "No description"}</span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-[12px] text-[var(--admin-muted)]">{category.slug}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-[var(--admin-text)]">{category.productCount}</td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-[3px] text-[11.5px] font-medium ${
                        category.status === "Active" ? "bg-[#E9F3EA] text-[#23572D]" : "bg-[var(--admin-row-hover)] text-[var(--admin-muted)]"
                      }`}
                    >
                      <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${category.status === "Active" ? "bg-[#2F6B3A]" : "bg-[var(--admin-muted)]"}`} />
                      {category.status}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-[var(--admin-muted)]">{category.displayOrder}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-[12.5px] text-[var(--admin-muted)]">
                    {new Date(category.updatedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" })}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleMove(index, -1)}
                        disabled={reorderDisabled || index === 0}
                        aria-label="Move category up"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[var(--admin-border)] bg-[var(--admin-card)] text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <span aria-hidden="true">↑</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMove(index, 1)}
                        disabled={reorderDisabled || index === categories.length - 1}
                        aria-label="Move category down"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[var(--admin-border)] bg-[var(--admin-card)] text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <span aria-hidden="true">↓</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(category);
                          setDrawerOpen(true);
                        }}
                        aria-label="Edit category"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[var(--admin-border)] bg-[var(--admin-card)] text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
                      >
                        <span aria-hidden="true">✎</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(category)}
                        aria-label="Delete category"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[var(--admin-border)] bg-[var(--admin-card)] text-[#8A1E17] transition-colors hover:bg-[#FBEAE8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B3261E]"
                      >
                        <FontAwesomeIcon icon={faTrash} aria-hidden="true" className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {drawerOpen && (
        <CategoryDrawer
          category={editing}
          onClose={() => {
            setDrawerOpen(false);
            setEditing(null);
          }}
          onSaved={handleSaved}
        />
      )}
    </div>
  );
}


