"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ArrowLeft, ImageIcon, Plus, Trash2, Upload } from "lucide-react";
import { slugify } from "@/lib/admin/products/products-service";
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

  function handleFiles(files: FileList | null) {
    if (!files) return;
    const nextImages = [...input.images];
    Array.from(files).forEach((file) => {
      const url = URL.createObjectURL(file);
      nextImages.push({ id: `file-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, url });
    });
    update("images", nextImages);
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
          <section className="rounded-2xl border border-[#E8E3DA] bg-white p-5 shadow-[0_1px_2px_rgba(23,18,10,0.04)]">
            <h2 className="text-[15px] font-semibold text-[#1F1A14]">Basic details</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="block sm:col-span-2">
                <span className="mb-1.5 block text-[12.5px] font-medium text-[#5B5348]">Name *</span>
                <input
                  value={input.name}
                  onChange={(event) => handleNameChange(event.target.value)}
                  className={cn("admin-control h-10 w-full px-3 text-[13px]", errors.name && "border-[#B3261E]")}
                  placeholder="Smoked Peach Chipotle"
                />
                {errors.name && <p className="mt-1 text-[12px] text-[#B3261E]">{errors.name}</p>}
              </label>

              <label className="block">
                <span className="mb-1.5 block text-[12.5px] font-medium text-[#5B5348]">URL slug *</span>
                <input
                  value={input.slug}
                  onChange={(event) => handleSlugChange(event.target.value)}
                  className={cn("admin-control h-10 w-full px-3 text-[13px]", errors.slug && "border-[#B3261E]")}
                  placeholder="smoked-peach-chipotle"
                />
                {errors.slug && <p className="mt-1 text-[12px] text-[#B3261E]">{errors.slug}</p>}
              </label>

              <label className="block">
                <span className="mb-1.5 block text-[12.5px] font-medium text-[#5B5348]">SKU *</span>
                <input
                  value={input.sku}
                  onChange={(event) => update("sku", event.target.value)}
                  className={cn("admin-control h-10 w-full px-3 text-[13px]", errors.sku && "border-[#B3261E]")}
                  placeholder="smoked-peach-01"
                />
                {errors.sku && <p className="mt-1 text-[12px] text-[#B3261E]">{errors.sku}</p>}
              </label>

              <label className="block sm:col-span-2">
                <span className="mb-1.5 block text-[12.5px] font-medium text-[#5B5348]">Short description</span>
                <input
                  value={input.shortDescription}
                  onChange={(event) => update("shortDescription", event.target.value)}
                  className="admin-control h-10 w-full px-3 text-[13px]"
                  placeholder="One line for cards and previews"
                />
              </label>

              <label className="block sm:col-span-2">
                <span className="mb-1.5 block text-[12.5px] font-medium text-[#5B5348]">Full description</span>
                <textarea
                  value={input.description}
                  onChange={(event) => update("description", event.target.value)}
                  rows={4}
                  className="admin-control w-full resize-y px-3 py-2 text-[13px]"
                  placeholder="Longer product story"
                />
              </label>

              <label className="block sm:col-span-2">
                <span className="mb-1.5 block text-[12.5px] font-medium text-[#5B5348]">Ingredients</span>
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
          <section className="rounded-2xl border border-[#E8E3DA] bg-white p-5 shadow-[0_1px_2px_rgba(23,18,10,0.04)]">
            <h2 className="text-[15px] font-semibold text-[#1F1A14]">Pricing</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <label className="block">
                <span className="mb-1.5 block text-[12.5px] font-medium text-[#5B5348]">Price (₹) *</span>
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
                <span className="mb-1.5 block text-[12.5px] font-medium text-[#5B5348]">Crossed-out price (₹)</span>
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
                <span className="mb-1.5 block text-[12.5px] font-medium text-[#5B5348]">Bottle size</span>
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
          <section className="rounded-2xl border border-[#E8E3DA] bg-white p-5 shadow-[0_1px_2px_rgba(23,18,10,0.04)]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-[15px] font-semibold text-[#1F1A14]">Media</h2>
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
                  className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-[#E5DFD5] bg-white px-3.5 text-[12.5px] font-medium text-[#3E382F] transition-colors hover:bg-[#F6F3EE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
                >
                  <Upload aria-hidden="true" className="h-3.5 w-3.5" />
                  Upload images
                </button>
              </div>
            </div>

            <label className="mt-4 block">
              <span className="mb-1.5 block text-[12.5px] font-medium text-[#5B5348]">Or paste an image URL</span>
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
                  className="inline-flex h-10 items-center rounded-[10px] border border-[#E5DFD5] bg-white px-3.5 text-[12.5px] font-medium text-[#3E382F] transition-colors hover:bg-[#F6F3EE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
                >
                  <Plus aria-hidden="true" className="h-3.5 w-3.5" />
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
                      "group relative overflow-hidden rounded-xl border bg-[#F7F2E8] p-2",
                      index === input.mainImageIndex ? "border-[#2F6B3A] ring-2 ring-[#2F6B3A]/20" : "border-[#ECE7DE]",
                    )}
                  >
                    <div className="flex aspect-square items-center justify-center">
                      <Image
                        src={image.url}
                        alt={`Product image ${index + 1}`}
                        width={120}
                        height={120}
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
                            ? "bg-[#2F6B3A] text-white"
                            : "bg-[#F1EDE5] text-[#5B5348] hover:bg-[#E7E2D8]",
                        )}
                      >
                        {index === input.mainImageIndex ? "Main" : "Set main"}
                      </button>
                      <button
                        type="button"
                        onClick={() => moveImage(index, -1)}
                        disabled={index === 0}
                        className="rounded-md bg-[#F1EDE5] px-2 py-1 text-[10.5px] font-medium text-[#5B5348] transition-colors hover:bg-[#E7E2D8] disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
                        aria-label="Move image left"
                      >
                        ←
                      </button>
                      <button
                        type="button"
                        onClick={() => moveImage(index, 1)}
                        disabled={index === input.images.length - 1}
                        className="rounded-md bg-[#F1EDE5] px-2 py-1 text-[10.5px] font-medium text-[#5B5348] transition-colors hover:bg-[#E7E2D8] disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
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
                        <Trash2 aria-hidden="true" className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-4 flex items-center gap-3">
              <label className="text-[12.5px] font-medium text-[#5B5348]">Card background</label>
              <input
                type="color"
                value={input.cardBg}
                onChange={(event) => update("cardBg", event.target.value)}
                className="h-9 w-12 cursor-pointer rounded-md border border-[#E5DFD5] bg-white p-1"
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
          <section className="rounded-2xl border border-[#E8E3DA] bg-white p-5 shadow-[0_1px_2px_rgba(23,18,10,0.04)]">
            <h2 className="text-[15px] font-semibold text-[#1F1A14]">Labels</h2>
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
                        ? "border-[#2F6B3A] bg-[#E9F3EA] text-[#23572D]"
                        : "border-[#E5DFD5] bg-white text-[#5B5348] hover:bg-[#F6F3EE]",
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
                className="inline-flex h-9 items-center rounded-[10px] border border-[#E5DFD5] bg-white px-3.5 text-[12.5px] font-medium text-[#3E382F] transition-colors hover:bg-[#F6F3EE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
              >
                Add
              </button>
            </div>
          </section>

          {/* Inventory */}
          <section className="rounded-2xl border border-[#E8E3DA] bg-white p-5 shadow-[0_1px_2px_rgba(23,18,10,0.04)]">
            <h2 className="text-[15px] font-semibold text-[#1F1A14]">Inventory & visibility</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <label className="block">
                <span className="mb-1.5 block text-[12.5px] font-medium text-[#5B5348]">Stock</span>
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
                <span className="mb-1.5 block text-[12.5px] font-medium text-[#5B5348]">Low-stock limit</span>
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
                <span className="mb-1.5 block text-[12.5px] font-medium text-[#5B5348]">Display order</span>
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
                <span className="mb-1.5 block text-[12.5px] font-medium text-[#5B5348]">Status</span>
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
            <p className="mb-3 text-[12.5px] font-semibold text-[#7A7368]">Live preview</p>
            <ProductCardPreview input={input} />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2 no-print">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex h-10 items-center rounded-[10px] border border-[#E5DFD5] bg-white px-4 text-[13px] font-medium text-[#3E382F] transition-colors hover:bg-[#F6F3EE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex h-10 items-center rounded-[10px] bg-[#2F6B3A] px-5 text-[13px] font-medium text-white transition-colors hover:bg-[#24552D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2F6B3A] disabled:opacity-60"
        >
          {submitting ? "Saving…" : mode === "create" ? "Create product" : "Save changes"}
        </button>
      </div>
    </form>
  );
}
