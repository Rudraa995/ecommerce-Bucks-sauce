"use client";


import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { faPlus, faMagnifyingGlass, faTrash, faUpload } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { slugify, uploadProductImage } from "@/lib/admin/products/products-service";
import { getCategories } from "@/lib/admin/categories/categories-service";
import type { AdminCategory } from "@/lib/admin/categories/types";
import { FIXED_LABELS } from "@/lib/admin/products/types";
import type { AdminProduct, ProductFormInput } from "@/lib/admin/products/types";
import { ProductCardPreview } from "@/components/admin/products/product-card-preview";
import { cn } from "@/lib/utils";

type Props = {
  initial?: AdminProduct;
  mode: "create" | "edit";
  submitting: boolean;
  onSubmit: (input: ProductFormInput) => Promise<void>;
  onCancel: () => void;
};

function emptyInput(): ProductFormInput {
  return {
    name: "",
    slug: "",
    shortDescription: "",
    description: "",
    ingredients: "",
    price: "",
    compareAtPrice: "",
    bottleSize: "",
    images: [],
    mainImageIndex: 0,
    cardBg: "#120C08",
    labels: [],
    categoryIds: [],
    stock: "0",
    lowStockLimit: "5",
    sku: "",
    status: "Active",
    displayOrder: "1",
  };
}

function fromProduct(product: AdminProduct): ProductFormInput {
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

export function ProductForm({ initial, mode, submitting, onSubmit, onCancel }: Props) {
  const [input, setInput] = useState<ProductFormInput>(initial ? fromProduct(initial) : emptyInput());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [slugTouched, setSlugTouched] = useState(Boolean(initial));
  const [customLabel, setCustomLabel] = useState("");
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [categorySearch, setCategorySearch] = useState("");
  const [uploadingImages, setUploadingImages] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  function markDirty() {
    setDirty(true);
  }

  function update<K extends keyof ProductFormInput>(key: K, value: ProductFormInput[K]) {
    setInput((current) => ({ ...current, [key]: value }));
    markDirty();
    setErrors((current) => {
      if (!current[key as string]) return current;
      const next = { ...current };
      delete next[key as string];
      return next;
    });
  }

  function handleNameChange(value: string) {
    update("name", value);
    if (!slugTouched) {
      update("slug", slugify(value));
    }
  }

  function handleSlugChange(value: string) {
    setSlugTouched(true);
    update("slug", value);
  }

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    const selected = Array.from(files);
    setUploadingImages(true);
    setFormError(null);
    try {
      const uploaded = await Promise.all(selected.map((file) => uploadProductImage(file)));
      setInput((current) => ({
        ...current,
        images: [...current.images, ...uploaded],
      }));
      markDirty();
      setErrors((current) => {
        if (!current.images) return current;
        const next = { ...current };
        delete next.images;
        return next;
      });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not upload image.");
    } finally {
      setUploadingImages(false);
    }
  }

  function removeImage(index: number) {
    const nextImages = input.images.filter((_, i) => i !== index);
    let nextMain = input.mainImageIndex;
    if (index === input.mainImageIndex) nextMain = 0;
    else if (index < input.mainImageIndex) nextMain -= 1;
    if (nextMain < 0) nextMain = 0;
    if (nextImages.length === 0) nextMain = 0;
    setInput((current) => ({ ...current, images: nextImages, mainImageIndex: nextMain }));
    markDirty();
  }

  function moveImage(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= input.images.length) return;
    const nextImages = [...input.images];
    [nextImages[index], nextImages[target]] = [nextImages[target], nextImages[index]];
    let nextMain = input.mainImageIndex;
    if (input.mainImageIndex === index) nextMain = target;
    else if (input.mainImageIndex === target) nextMain = index;
    setInput((current) => ({ ...current, images: nextImages, mainImageIndex: nextMain }));
    markDirty();
  }

  function setMainImage(index: number) {
    update("mainImageIndex", index);
  }

  function toggleLabel(label: string) {
    const next = input.labels.includes(label)
      ? input.labels.filter((item) => item !== label)
      : [...input.labels, label];
    update("labels", next);
  }

  function addCustomLabel() {
    const value = customLabel.trim();
    if (!value) return;
    if (input.labels.includes(value)) {
      setCustomLabel("");
      return;
    }
    update("labels", [...input.labels, value]);
    setCustomLabel("");
  }

  function removeLabel(label: string) {
    update("labels", input.labels.filter((item) => item !== label));
  }

  function validate() {
    const nextErrors: Record<string, string> = {};
    if (!input.name.trim()) nextErrors.name = "Name is required.";
    if (!input.slug.trim()) nextErrors.slug = "Slug is required.";
    if (!input.sku.trim()) nextErrors.sku = "SKU is required.";
    const price = Number(input.price);
    if (!input.price.trim() || !Number.isFinite(price) || price <= 0) {
      nextErrors.price = "Price must be greater than 0.";
    }
    if (input.compareAtPrice.trim()) {
      const compare = Number(input.compareAtPrice);
      if (!Number.isFinite(compare) || compare <= price) {
        nextErrors.compareAtPrice = "Crossed-out price must be higher than the price.";
      }
    }
    const stock = Number(input.stock);
    if (!Number.isInteger(stock) || stock < 0) {
      nextErrors.stock = "Stock must be a whole number of 0 or more.";
    }
    const lowStockLimit = Number(input.lowStockLimit);
    if (!Number.isInteger(lowStockLimit) || lowStockLimit < 0) {
      nextErrors.lowStockLimit = "Low-stock limit must be a whole number of 0 or more.";
    }
    if (input.images.length === 0) {
      nextErrors.images = "At least one image is required.";
    }
    const displayOrder = Number(input.displayOrder);
    if (!Number.isFinite(displayOrder) || displayOrder < 0) {
      nextErrors.displayOrder = "Display order must be 0 or more.";
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    if (!validate()) return;
    try {
      await onSubmit(input);
      setDirty(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not save product.");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {formError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-[10px] border border-[#B3261E]/40 bg-[#FBEAE8] px-4 py-3 text-[13px] text-[#8A1E17]"
        >
          {formError}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-6">
          {/* Basic */}
          <section className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-card)] p-5 shadow-[0_1px_2px_rgba(23,18,10,0.04)]">
            <h2 className="text-[15px] font-semibold text-[var(--admin-text)]">Basic details</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="block sm:col-span-2">
                <span className="mb-1.5 block text-[12.5px] font-medium text-[var(--admin-text)]">Name *</span>
                <input
                  value={input.name}
                  onChange={(event) => handleNameChange(event.target.value)}
                  className={cn("admin-control h-10 w-full px-3 text-[13px]", errors.name && "border-[#B3261E]")}
                  placeholder="Smoked Peach Chipotle"
                />
                {errors.name && <p className="mt-1 text-[12px] text-[#B3261E]">{errors.name}</p>}
              </label>

              <label className="block">
                <span className="mb-1.5 block text-[12.5px] font-medium text-[var(--admin-text)]">URL slug *</span>
                <input
                  value={input.slug}
                  onChange={(event) => handleSlugChange(event.target.value)}
                  className={cn("admin-control h-10 w-full px-3 text-[13px]", errors.slug && "border-[#B3261E]")}
                  placeholder="smoked-peach-chipotle"
                />
                {errors.slug && <p className="mt-1 text-[12px] text-[#B3261E]">{errors.slug}</p>}
              </label>

              <label className="block">
                <span className="mb-1.5 block text-[12.5px] font-medium text-[var(--admin-text)]">SKU *</span>
                <input
                  value={input.sku}
                  onChange={(event) => update("sku", event.target.value)}
                  className={cn("admin-control h-10 w-full px-3 text-[13px]", errors.sku && "border-[#B3261E]")}
                  placeholder="smoked-peach-01"
                />
                {errors.sku && <p className="mt-1 text-[12px] text-[#B3261E]">{errors.sku}</p>}
              </label>

              <label className="block sm:col-span-2">
                <span className="mb-1.5 block text-[12.5px] font-medium text-[var(--admin-text)]">Short description</span>
                <input
                  value={input.shortDescription}
                  onChange={(event) => update("shortDescription", event.target.value)}
                  className="admin-control h-10 w-full px-3 text-[13px]"
                  placeholder="One line for cards and previews"
                />
              </label>

              <label className="block sm:col-span-2">
                <span className="mb-1.5 block text-[12.5px] font-medium text-[var(--admin-text)]">Full description</span>
                <textarea
                  value={input.description}
                  onChange={(event) => update("description", event.target.value)}
                  rows={4}
                  className="admin-control w-full resize-y px-3 py-2 text-[13px]"
                  placeholder="Longer product story"
                />
              </label>

              <label className="block sm:col-span-2">
                <span className="mb-1.5 block text-[12.5px] font-medium text-[var(--admin-text)]">Ingredients</span>
                <textarea
                  value={input.ingredients}
                  onChange={(event) => update("ingredients", event.target.value)}
                  rows={3}
                  className="admin-control w-full resize-y px-3 py-2 text-[13px]"
                  placeholder="Comma-separated ingredients"
                />
              </label>
            </div>
          </section>

          {/* Pricing */}
          <section className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-card)] p-5 shadow-[0_1px_2px_rgba(23,18,10,0.04)]">
            <h2 className="text-[15px] font-semibold text-[var(--admin-text)]">Pricing</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <label className="block">
                <span className="mb-1.5 block text-[12.5px] font-medium text-[var(--admin-text)]">Price (₹) *</span>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={input.price}
                  onChange={(event) => update("price", event.target.value)}
                  className={cn("admin-control h-10 w-full px-3 text-[13px]", errors.price && "border-[#B3261E]")}
                  placeholder="200"
                />
                {errors.price && <p className="mt-1 text-[12px] text-[#B3261E]">{errors.price}</p>}
              </label>

              <label className="block">
                <span className="mb-1.5 block text-[12.5px] font-medium text-[var(--admin-text)]">Crossed-out price (₹)</span>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={input.compareAtPrice}
                  onChange={(event) => update("compareAtPrice", event.target.value)}
                  className={cn("admin-control h-10 w-full px-3 text-[13px]", errors.compareAtPrice && "border-[#B3261E]")}
                  placeholder="250"
                />
                {errors.compareAtPrice && (
                  <p className="mt-1 text-[12px] text-[#B3261E]">{errors.compareAtPrice}</p>
                )}
              </label>

              <label className="block">
                <span className="mb-1.5 block text-[12.5px] font-medium text-[var(--admin-text)]">Bottle size</span>
                <input
                  value={input.bottleSize}
                  onChange={(event) => update("bottleSize", event.target.value)}
                  className="admin-control h-10 w-full px-3 text-[13px]"
                  placeholder="250 ml"
                />
              </label>
            </div>
          </section>

          {/* Media */}
          <section className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-card)] p-5 shadow-[0_1px_2px_rgba(23,18,10,0.04)]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-[15px] font-semibold text-[var(--admin-text)]">Media</h2>
              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(event) => {
                    handleFiles(event.target.files);
                    event.target.value = "";
                  }}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingImages}
                  className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-card)] px-3.5 text-[12.5px] font-medium text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <FontAwesomeIcon icon={faUpload} aria-hidden="true" className="h-3.5 w-3.5" />
                  {uploadingImages ? "Uploading..." : "Upload images"}
                </button>
              </div>
            </div>

            <label className="mt-4 block">
              <span className="mb-1.5 block text-[12.5px] font-medium text-[var(--admin-text)]">Or paste an image URL</span>
              <div className="flex gap-2">
                <input
                  id="image-url-input"
                  className="admin-control h-10 flex-1 px-3 text-[13px]"
                  placeholder="https://…/bottle.png"
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      const value = (event.target as HTMLInputElement).value.trim();
                      if (value) {
                        update("images", [...input.images, { id: `url-${Date.now()}`, url: value }]);
                        (event.target as HTMLInputElement).value = "";
                      }
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={() => {
                    const el = document.getElementById("image-url-input") as HTMLInputElement | null;
                    const value = el?.value.trim();
                    if (value) {
                      update("images", [...input.images, { id: `url-${Date.now()}`, url: value }]);
                      if (el) el.value = "";
                    }
                  }}
                  className="inline-flex h-10 items-center rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-card)] px-3.5 text-[12.5px] font-medium text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
                >
                  <FontAwesomeIcon icon={faPlus} aria-hidden="true" className="h-3.5 w-3.5" />
                </button>
              </div>
            </label>

            {errors.images && <p className="mt-2 text-[12px] text-[#B3261E]">{errors.images}</p>}

            {input.images.length > 0 && (
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {input.images.map((image, index) => (
                  <div
                    key={image.id}
                    className={cn(
                      "group relative overflow-hidden rounded-xl border bg-[var(--admin-input)] p-2",
                      index === input.mainImageIndex ? "border-[var(--admin-green)] ring-2 ring-[var(--admin-green)]/20" : "border-[var(--admin-border)]",
                    )}
                  >
                    <div className="flex aspect-square items-center justify-center">
                      <Image
                        src={image.url}
                        alt={`Product image ${index + 1}`}
                        width={120}
                        height={120}
                        unoptimized
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setMainImage(index)}
                        className={cn(
                          "rounded-md px-2 py-1 text-[10.5px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]",
                          index === input.mainImageIndex
                            ? "bg-[var(--admin-green)] text-white"
                            : "bg-[var(--admin-row-hover)] text-[var(--admin-text)] hover:bg-[#E7E2D8]",
                        )}
                      >
                        {index === input.mainImageIndex ? "Main" : "Set main"}
                      </button>
                      <button
                        type="button"
                        onClick={() => moveImage(index, -1)}
                        disabled={index === 0}
                        className="rounded-md bg-[var(--admin-row-hover)] px-2 py-1 text-[10.5px] font-medium text-[var(--admin-text)] transition-colors hover:bg-[#E7E2D8] disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
                        aria-label="Move image left"
                      >
                        ←
                      </button>
                      <button
                        type="button"
                        onClick={() => moveImage(index, 1)}
                        disabled={index === input.images.length - 1}
                        className="rounded-md bg-[var(--admin-row-hover)] px-2 py-1 text-[10.5px] font-medium text-[var(--admin-text)] transition-colors hover:bg-[#E7E2D8] disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
                        aria-label="Move image right"
                      >
                        →
                      </button>
                      <button
                        type="button"
                        onClick={() => removeImage(index)}
                        className="ml-auto rounded-md bg-[#FBEAE8] px-2 py-1 text-[10.5px] font-medium text-[#8A1E17] transition-colors hover:bg-[#F5D6D2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B3261E]"
                        aria-label="Remove image"
                      >
                        <FontAwesomeIcon icon={faTrash} aria-hidden="true" className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-4 flex items-center gap-3">
              <label className="text-[12.5px] font-medium text-[var(--admin-text)]">Card background</label>
              <input
                type="color"
                value={input.cardBg}
                onChange={(event) => update("cardBg", event.target.value)}
                className="h-9 w-12 cursor-pointer rounded-md border border-[var(--admin-border)] bg-[var(--admin-card)] p-1"
                aria-label="Card background color"
              />
              <input
                value={input.cardBg}
                onChange={(event) => update("cardBg", event.target.value)}
                className="admin-control h-9 w-28 px-2 text-[12px]"
                aria-label="Card background hex"
              />
            </div>
          </section>

          {/* Labels */}
          <section className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-card)] p-5 shadow-[0_1px_2px_rgba(23,18,10,0.04)]">
            <h2 className="text-[15px] font-semibold text-[var(--admin-text)]">Labels</h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {FIXED_LABELS.map((label) => {
                const active = input.labels.includes(label);
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => toggleLabel(label)}
                    className={cn(
                      "rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]",
                      active
                        ? "border-[var(--admin-green)] bg-[#E9F3EA] text-[#23572D]"
                        : "border-[var(--admin-border)] bg-[var(--admin-card)] text-[var(--admin-text)] hover:bg-[var(--admin-row-hover)]",
                    )}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {input.labels
                .filter((label: string) => !(FIXED_LABELS as string[]).includes(label))
                .map((label) => (
                  <span
                    key={label}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#E3A018]/40 bg-[#FDF3DC] px-3 py-1.5 text-[12px] font-medium text-[#7A5000]"
                  >
                    {label}
                    <button
                      type="button"
                      onClick={() => removeLabel(label)}
                      aria-label={`Remove ${label}`}
                      className="text-[#A66B00] transition-colors hover:text-[#5A3A00]"
                    >
                      ×
                    </button>
                  </span>
                ))}
            </div>
            <div className="mt-4 flex gap-2">
              <input
                value={customLabel}
                onChange={(event) => setCustomLabel(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    addCustomLabel();
                  }
                }}
                className="admin-control h-9 flex-1 px-3 text-[13px]"
                placeholder="Add custom label"
              />
              <button
                type="button"
                onClick={addCustomLabel}
                className="inline-flex h-9 items-center rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-card)] px-3.5 text-[12.5px] font-medium text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
              >
                Add
              </button>
            </div>
          </section>

          {/* Categories */}
          <section className="rounded-2xl border border-[#E8E3DA] bg-white p-5 shadow-[0_1px_2px_rgba(23,18,10,0.04)]">
            <h2 className="text-[15px] font-semibold text-[#1F1A14]">Categories</h2>
            <div className="mt-4">
              <input
                value={categorySearch}
                onChange={(event) => setCategorySearch(event.target.value)}
                placeholder="Search categories…"
                className="admin-control h-9 w-full px-3 text-[13px]"
                aria-label="Search categories"
              />
              <div className="mt-3 max-h-52 space-y-2 overflow-y-auto rounded-xl border border-[#ECE7DE] bg-[#FAF8F4] p-3">
                {categories
                  .filter((category) => category.name.toLowerCase().includes(categorySearch.toLowerCase()))
                  .map((category) => {
                    const checked = input.categoryIds.includes(category.id);
                    return (
                      <label key={category.id} className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-[13px] text-[#3E382F] hover:bg-[#F6F3EE]">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => {
                            const next = checked
                              ? input.categoryIds.filter((id) => id !== category.id)
                              : [...input.categoryIds, category.id];
                            update("categoryIds", next);
                          }}
                          className="admin-checkbox"
                        />
                        <span className="font-medium text-[#2A251E]">{category.name}</span>
                        <span className="text-[11.5px] text-[#8A8378]">{category.slug}</span>
                      </label>
                    );
                  })}
                {categories.length === 0 && <p className="text-[12.5px] text-[#8A8378]">No categories available.</p>}
              </div>
            </div>
          </section>

          {/* Inventory */}
          <section className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-card)] p-5 shadow-[0_1px_2px_rgba(23,18,10,0.04)]">
            <h2 className="text-[15px] font-semibold text-[var(--admin-text)]">Inventory & visibility</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <label className="block">
                <span className="mb-1.5 block text-[12.5px] font-medium text-[var(--admin-text)]">Stock</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={input.stock}
                  onChange={(event) => update("stock", event.target.value)}
                  className={cn("admin-control h-10 w-full px-3 text-[13px]", errors.stock && "border-[#B3261E]")}
                />
                {errors.stock && <p className="mt-1 text-[12px] text-[#B3261E]">{errors.stock}</p>}
              </label>

              <label className="block">
                <span className="mb-1.5 block text-[12.5px] font-medium text-[var(--admin-text)]">Low-stock limit</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={input.lowStockLimit}
                  onChange={(event) => update("lowStockLimit", event.target.value)}
                  className={cn("admin-control h-10 w-full px-3 text-[13px]", errors.lowStockLimit && "border-[#B3261E]")}
                />
                {errors.lowStockLimit && (
                  <p className="mt-1 text-[12px] text-[#B3261E]">{errors.lowStockLimit}</p>
                )}
              </label>

              <label className="block">
                <span className="mb-1.5 block text-[12.5px] font-medium text-[var(--admin-text)]">Display order</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={input.displayOrder}
                  onChange={(event) => update("displayOrder", event.target.value)}
                  className={cn("admin-control h-10 w-full px-3 text-[13px]", errors.displayOrder && "border-[#B3261E]")}
                />
                {errors.displayOrder && (
                  <p className="mt-1 text-[12px] text-[#B3261E]">{errors.displayOrder}</p>
                )}
              </label>

              <label className="block">
                <span className="mb-1.5 block text-[12.5px] font-medium text-[var(--admin-text)]">Status</span>
                <select
                  value={input.status}
                  onChange={(event) => update("status", event.target.value as "Active" | "Hidden")}
                  className="admin-control h-10 w-full text-[13px]"
                >
                  <option value="Active">Active</option>
                  <option value="Hidden">Hidden</option>
                </select>
              </label>
            </div>
          </section>
        </div>

        <div className="space-y-4">
          <div className="sticky top-24">
            <p className="mb-3 text-[12.5px] font-semibold text-[var(--admin-muted)]">Live preview</p>
            <ProductCardPreview input={input} />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2 no-print">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex h-10 items-center rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-card)] px-4 text-[13px] font-medium text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting || uploadingImages}
          className="inline-flex h-10 items-center rounded-[10px] bg-[var(--admin-green)] px-5 text-[13px] font-medium text-white transition-colors hover:bg-[#24552D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-green)] disabled:opacity-60"
        >
          {submitting ? "Saving…" : mode === "create" ? "Create product" : "Save changes"}
        </button>
      </div>
    </form>
  );
}
