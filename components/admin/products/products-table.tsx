"use client";


import Link from "next/link";
import Image from "next/image";
import { faArrowDown, faArrowUp, faEye, faEyeSlash, faImage, faPencil, faTrash } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { formatINR, formatNumber } from "@/lib/admin/format";
import type { AdminProduct } from "@/lib/admin/products/types";
import { cn } from "@/lib/utils";

export function ProductsTable({
  products,
  reorderDisabled,
  onToggleStatus,
  onDelete,
  onMove,
}: {
  products: AdminProduct[];
  reorderDisabled: boolean;
  onToggleStatus: (product: AdminProduct) => void;
  onDelete: (product: AdminProduct) => void;
  onMove: (index: number, direction: -1 | 1) => void;
}) {
  return (
    <div className="overflow-x-auto rounded-xl border border-[var(--admin-border)]">
      <table className="w-full min-w-[820px] border-collapse text-left">
        <thead className="bg-[var(--admin-table-header)]">
          <tr className="text-[10.5px] font-semibold uppercase tracking-[0.09em] text-[var(--admin-muted)]">
            <th scope="col" className="px-4 py-3">Image</th>
            <th scope="col" className="px-4 py-3">Name</th>
            <th scope="col" className="px-4 py-3">SKU</th>
            <th scope="col" className="px-4 py-3 text-right">Price</th>
            <th scope="col" className="px-4 py-3 text-right">Stock</th>
            <th scope="col" className="px-4 py-3">Status</th>
            <th scope="col" className="px-4 py-3 text-right">Order</th>
            <th scope="col" className="px-4 py-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#F2EEE6]">
          {products.map((product, index) => {
            const lowStock = product.stock > 0 && product.stock <= product.lowStockLimit;
            const outOfStock = product.stock === 0;
            return (
              <tr key={product.id} className="text-[13px] text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)]">
                <td className="px-4 py-3">
                  <span className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-[10px] border border-[#EFEAE1] bg-[var(--admin-input)] p-1">
                    {product.images[product.mainImageIndex]?.url ? (
                      <Image
                        src={product.images[product.mainImageIndex].url}
                        alt={product.name}
                        width={40}
                        height={40}
                        unoptimized
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <FontAwesomeIcon icon={faImage} aria-hidden="true" className="h-4 w-4 text-[var(--admin-muted)]" />
                    )}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span className="block font-medium text-[var(--admin-text)]">{product.name}</span>
                  <span className="mt-0.5 block text-[11.5px] text-[var(--admin-muted)]">{product.slug}</span>
                </td>
                <td className="whitespace-nowrap px-4 py-3 font-mono text-[12px] text-[var(--admin-text)]">{product.sku}</td>
                <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums font-semibold text-[var(--admin-text)]">
                  {formatINR(product.price)}
                  {product.compareAtPrice ? (
                    <span className="ml-1.5 text-[11px] tabular-nums text-[var(--admin-muted)] line-through">
                      {formatINR(product.compareAtPrice)}
                    </span>
                  ) : null}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">
                  <span className={cn(outOfStock ? "text-[#B3261E] font-semibold" : lowStock ? "text-[#A66B00] font-semibold" : "text-[var(--admin-text)]")}>
                    {formatNumber(product.stock)}
                  </span>
                  {outOfStock && <span className="ml-1.5 text-[10.5px] text-[#B3261E]">Out</span>}
                  {lowStock && <span className="ml-1.5 text-[10.5px] text-[#A66B00]">Low</span>}
                </td>
                <td className="whitespace-nowrap px-4 py-3">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-2.5 py-[3px] text-[11.5px] font-medium",
                      product.status === "Active"
                        ? "bg-[#E9F3EA] text-[#23572D]"
                        : "bg-[var(--admin-row-hover)] text-[#564E43]",
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn("h-1.5 w-1.5 rounded-full", product.status === "Active" ? "bg-[var(--admin-green)]" : "bg-[var(--admin-muted)]")}
                    />
                    {product.status}
                  </span>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-[var(--admin-text)]">{product.displayOrder}</td>
                <td className="whitespace-nowrap px-4 py-3 text-right">
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onMove(index, -1)}
                      disabled={reorderDisabled || index === 0}
                      aria-label="Move product up"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[var(--admin-border)] bg-[var(--admin-card)] text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <FontAwesomeIcon icon={faArrowUp} aria-hidden="true" className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onMove(index, 1)}
                      disabled={reorderDisabled || index === products.length - 1}
                      aria-label="Move product down"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[var(--admin-border)] bg-[var(--admin-card)] text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <FontAwesomeIcon icon={faArrowDown} aria-hidden="true" className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleStatus(product)}
                      aria-label={product.status === "Active" ? "Hide product" : "Activate product"}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[var(--admin-border)] bg-[var(--admin-card)] text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
                    >
                      {product.status === "Active" ? (
                        <FontAwesomeIcon icon={faEyeSlash} aria-hidden="true" className="h-3.5 w-3.5" />
                      ) : (
                        <FontAwesomeIcon icon={faEye} aria-hidden="true" className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <Link
                      href={`/admin/products/${product.id}`}
                      aria-label="Edit product"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[var(--admin-border)] bg-[var(--admin-card)] text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
                    >
                      <FontAwesomeIcon icon={faPencil} aria-hidden="true" className="h-3.5 w-3.5" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => onDelete(product)}
                      aria-label="Delete product"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[var(--admin-border)] bg-[var(--admin-card)] text-[#8A1E17] transition-colors hover:bg-[#FBEAE8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B3261E]"
                    >
                      <FontAwesomeIcon icon={faTrash} aria-hidden="true" className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
