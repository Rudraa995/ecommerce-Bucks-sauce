import { faTriangleExclamation, faArrowRight, faImage } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Image from "next/image";
import Link from "next/link";
import { formatINR, formatNumber } from "@/lib/admin/format";
import type { AdminProduct } from "@/lib/admin/types";

export function BestSellingProducts({ products }: { products: AdminProduct[] }) {
  return (
    <section
      aria-label="Best-selling products"
      className="min-w-0 rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-card)] p-5 shadow-[0_1px_2px_rgba(23,18,10,0.04)] sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[var(--admin-text)]">
            Best-Selling Products
          </h2>
          <p className="mt-1 text-[12.5px] leading-[1.5] text-[var(--admin-muted)]">
            Top performers by units sold.
          </p>
        </div>
        <Link
          href="/admin/products"
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-card)] px-3.5 text-[12.5px] font-medium text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
        >
          View All Products
          <FontAwesomeIcon icon={faArrowRight}
            aria-hidden="true"
            className="h-3.5 w-3.5 text-[#8A8173]"
          />
        </Link>
      </div>

      {products.length === 0 ? (
        <div className="mt-5 flex min-h-[160px] items-center justify-center rounded-xl border border-dashed border-[var(--admin-border)] bg-[var(--admin-table-header)] text-[13px] text-[var(--admin-muted)]">
          No best-selling products yet.
        </div>
      ) : (
      <div className="mt-5 max-w-full overflow-x-auto rounded-xl border border-[var(--admin-border)]">
        <table className="w-full min-w-[660px] border-collapse text-left">
          <thead className="bg-[var(--admin-table-header)]">
            <tr className="text-[10.5px] font-semibold uppercase tracking-[0.09em] text-[var(--admin-muted)]">
              <th scope="col" className="px-4 py-3">
                Product
              </th>
              <th scope="col" className="px-4 py-3">
                Category
              </th>
              <th scope="col" className="px-4 py-3 text-right">
                Units Sold
              </th>
              <th scope="col" className="px-4 py-3 text-right">
                Revenue
              </th>
              <th scope="col" className="px-4 py-3 text-right">
                Stock
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F2EEE6]">
            {products.map((product) => {
              const outOfStock = product.stock <= 0;
              const lowStock = !outOfStock && product.stock <= (product.lowStockLimit ?? 0);
              return (
                <tr
                  key={product.id}
                  className="text-[13px] text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)]"
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-[10px] border border-[#EFEAE1] bg-[var(--admin-input)] p-1">
                        {product.image ? (
                          <Image
                            src={product.image}
                            alt={product.name}
                            width={44}
                            height={44}
                            unoptimized
                            sizes="44px"
                            className="h-full w-full object-contain"
                          />
                        ) : (
                          <FontAwesomeIcon
                            icon={faImage}
                            aria-hidden="true"
                            className="h-4 w-4 text-[var(--admin-muted)]"
                          />
                        )}
                      </span>
                      <span className="min-w-0">
                        <span className="block max-w-[210px] truncate text-[13px] font-medium text-[var(--admin-text)]">
                          {product.name}
                        </span>
                        <span className="mt-0.5 block text-[11.5px] text-[var(--admin-muted)]">
                          {product.sku}
                        </span>
                      </span>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-[12.5px] text-[var(--admin-text)]">
                    {product.category}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-[var(--admin-text)]">
                    {formatNumber(product.unitsSold)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums text-[var(--admin-text)]">
                    {formatINR(product.revenue)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    {outOfStock ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FBEAE8] px-2.5 py-[3px] text-[11px] font-semibold text-[#8A1E17]">
                        <FontAwesomeIcon icon={faTriangleExclamation}
                          aria-hidden="true"
                          className="h-3 w-3"
                        />
                        Out of stock
                      </span>
                    ) : lowStock ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FDF3DC] px-2.5 py-[3px] text-[11px] font-semibold text-[#8A5A00]">
                        <FontAwesomeIcon icon={faTriangleExclamation}
                          aria-hidden="true"
                          className="h-3 w-3"
                        />
                        Only {product.stock} left
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-[12.5px] tabular-nums text-[var(--admin-text)]">
                        <span
                          aria-hidden="true"
                          className="h-1.5 w-1.5 rounded-full bg-[var(--admin-green)]"
                        />
                        {product.stock} units
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      )}
    </section>
  );
}
