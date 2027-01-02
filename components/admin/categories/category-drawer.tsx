"use client";


import { faImage, faMagnifyingGlass, faXmark } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";


import { useEffect, useState } from "react";

import { getProducts } from "@/lib/admin/products/products-service";
import { createCategory, updateCategory } from "@/lib/admin/categories/categories-service";
import type { AdminCategory, CategoryFormInput } from "@/lib/admin/categories/types";
import type { AdminProduct } from "@/lib/admin/products/types";
import { useToast } from "@/components/admin/orders/toast-provider";
import { cn } from "@/lib/utils";

type Props = {
  category: AdminCategory | null;
  onClose: () => void;
  onSaved: (category: AdminCategory) => void;
};

function emptyInput(): CategoryFormInput {
  return {
    name: "",
    slug: "",
    description: "",
    image: "",
    status: "Active",
    displayOrder: "1",
    productIds: [],
  };
}

function fromCategory(category: AdminCategory, productIds: string[]): CategoryFormInput {
  return {
    name: category.name,
    slug: category.slug,
    description: category.description,
    image: category.image ?? "",
    status: category.status,
    displayOrder: String(category.displayOrder),
    productIds,
  };
}

export function CategoryDrawer({ category, onClose, onSaved }: Props) {
  const { toast } = useToast();
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [input, setInput] = useState<CategoryFormInput>(category ? emptyInput() : emptyInput());
  const [productSearch, setProductSearch] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [dirty, setDirty] = useState(false);
  const [slugTouched, setSlugTouched] = useState(Boolean(category));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    getProducts({})
      .then((result) => {
        if (active) setProducts(result);
      })
      .catch(() => {
        if (active) setProducts([]);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!category) {
      setInput(emptyInput());
      setSlugTouched(false);
      return;
    }
    const assigned = products.filter((product) => product.categoryIds.includes(category.id)).map((product) => product.id);
    setInput(fromCategory(category, assigned));
    setSlugTouched(true);
  }, [category, products]);

  useEffect(() => {
    const handler = (event: BeforeUnloadEvent) => {
      if (dirty) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  function update<K extends keyof CategoryFormInput>(key: K, value: CategoryFormInput[K]) {
    setInput((current) => ({ ...current, [key]: value }));
    setDirty(true);
    setErrors((current) => {
      if (!current[key as string]) return current;
      const next = { ...current };
      delete next[key as string];
      return next;
    });
  }

  function handleNameChange(value: string) {
    update("name", value);
    if (!slugTouched) update("slug", value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""));
  }

  function handleSlugChange(value: string) {
    setSlugTouched(true);
    update("slug", value);
  }

  function toggleProduct(productId: string) {
    const next = input.productIds.includes(productId)
      ? input.productIds.filter((id) => id !== productId)
      : [...input.productIds, productId];
    update("productIds", next);
  }

  function validate() {
    const nextErrors: Record<string, string> = {};
    if (!input.name.trim()) nextErrors.name = "Name is required.";
    if (!input.slug.trim()) nextErrors.slug = "Slug is required.";
    const displayOrder = Number(input.displayOrder);
    if (!Number.isFinite(displayOrder) || displayOrder < 0) nextErrors.displayOrder = "Display order must be 0 or more.";
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      const saved = category
        ? await updateCategory(category.id, input)
        : await createCategory(input);
      setDirty(false);
      toast(category ? "Category updated" : "Category created");
      onSaved(saved);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not save category", "error");
    } finally {
      setSaving(false);
    }
  }

  const filteredProducts = products.filter((product) =>
    product.name.toLowerCase().includes(productSearch.toLowerCase()) ||
    product.sku.toLowerCase().includes(productSearch.toLowerCase()),
  );

  return (
    <div className="fixed inset-0 z-[90]">
      <button type="button" aria-label="Close category drawer" onClick={onClose} className="absolute inset-0 bg-black/45" />
      <aside className="absolute right-0 top-0 h-full w-full max-w-[520px] overflow-y-auto border-l border-[var(--admin-border)] bg-[var(--admin-card)] shadow-[0_24px_64px_rgba(35,27,15,0.22)]">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[var(--admin-border)] bg-[var(--admin-card)] px-5 py-4">
          <h2 className="text-[16px] font-semibold text-[var(--admin-text)]">
            {category ? "Edit category" : "Add category"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[var(--admin-border)] bg-[var(--admin-card)] text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-accent-fill)]"
          >
            <FontAwesomeIcon icon={faXmark} aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-5">
          <label className="block">
            <span className="mb-1.5 block text-[12.5px] font-medium text-[var(--admin-muted)]">Name *</span>
            <input
              value={input.name}
              onChange={(event) => handleNameChange(event.target.value)}
              className="admin-control h-10 w-full px-3 text-[13px]"
              placeholder="BBQ Sauce"
            />
            {errors.name && <p className="mt-1 text-[12px] text-[#B3261E]">{errors.name}</p>}
          </label>

          <label className="block">
            <span className="mb-1.5 block text-[12.5px] font-medium text-[var(--admin-muted)]">Slug *</span>
            <input
              value={input.slug}
              onChange={(event) => handleSlugChange(event.target.value)}
              className="admin-control h-10 w-full px-3 text-[13px]"
              placeholder="bbq-sauce"
            />
            {errors.slug && <p className="mt-1 text-[12px] text-[#B3261E]">{errors.slug}</p>}
          </label>

          <label className="block">
            <span className="mb-1.5 block text-[12.5px] font-medium text-[var(--admin-muted)]">Description</span>
            <textarea
              value={input.description}
              onChange={(event) => update("description", event.target.value)}
              rows={3}
              className="admin-control w-full resize-y px-3 py-2 text-[13px]"
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-[12.5px] font-medium text-[var(--admin-muted)]">Image URL</span>
            <input
              value={input.image}
              onChange={(event) => update("image", event.target.value)}
              className="admin-control h-10 w-full px-3 text-[13px]"
              placeholder="https://…/image.png"
            />
            {input.image && (
              <div className="mt-3 flex h-24 w-24 items-center justify-center overflow-hidden rounded-xl border border-[var(--admin-border)] bg-[var(--admin-input)] p-2">
                <img src={input.image} alt="Category preview" className="h-full w-full object-contain" />
              </div>
            )}
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-[12.5px] font-medium text-[var(--admin-muted)]">Status</span>
              <select
                value={input.status}
                onChange={(event) => update("status", event.target.value as "Active" | "Hidden")}
                className="admin-control h-10 w-full text-[13px]"
              >
                <option value="Active">Active</option>
                <option value="Hidden">Hidden</option>
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[12.5px] font-medium text-[var(--admin-muted)]">Display order</span>
              <input
                type="number"
                min="0"
                step="1"
                value={input.displayOrder}
                onChange={(event) => update("displayOrder", event.target.value)}
                className="admin-control h-10 w-full px-3 text-[13px]"
              />
              {errors.displayOrder && <p className="mt-1 text-[12px] text-[#B3261E]">{errors.displayOrder}</p>}
            </label>
          </div>

          <section>
            <h3 className="text-[12.5px] font-semibold text-[var(--admin-text)]">Assign products</h3>
            <input
              value={productSearch}
              onChange={(event) => setProductSearch(event.target.value)}
              placeholder="Search products…"
              className="admin-control mt-3 h-9 w-full px-3 text-[13px]"
              aria-label="Search products"
            />
            <div className="mt-3 max-h-64 space-y-2 overflow-y-auto rounded-xl border border-[var(--admin-border)] bg-[var(--admin-table-header)] p-3">
              {products
                .filter((product) => product.name.toLowerCase().includes(productSearch.toLowerCase()) || product.sku.toLowerCase().includes(productSearch.toLowerCase()))
                .map((product) => {
                  const checked = input.productIds.includes(product.id);
                  return (
                    <label key={product.id} className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-[13px] hover:bg-[var(--admin-row-hover)]">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => {
                          const next = checked
                            ? input.productIds.filter((id) => id !== product.id)
                            : [...input.productIds, product.id];
                          update("productIds", next);
                        }}
                        className="admin-checkbox"
                      />
                      <img src={product.images[product.mainImageIndex]?.url || product.images[0]?.url} alt="" className="h-8 w-8 rounded-md object-contain bg-[var(--admin-input)] p-0.5" />
                      <span className="font-medium text-[var(--admin-text)]">{product.name}</span>
                      <span className="text-[11.5px] text-[var(--admin-muted)]">{product.sku}</span>
                    </label>
                  );
                })}
              {products.length === 0 && <p className="text-[12.5px] text-[var(--admin-muted)]">No products available.</p>}
            </div>
          </section>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-9 items-center rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-card)] px-3.5 text-[12.5px] font-medium text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-accent-fill)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-9 items-center rounded-[10px] bg-[#2F6B3A] px-3.5 text-[12.5px] font-medium text-white transition-colors hover:bg-[#24552D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2F6B3A] disabled:opacity-60"
            >
              {saving ? "Saving…" : category ? "Save changes" : "Create category"}
            </button>
          </div>
        </form>
      </aside>
    </div>
  );
}
