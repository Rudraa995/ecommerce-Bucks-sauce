import Image from "next/image";
import Link from "next/link";
import { ArrowRight, TriangleAlert } from "lucide-react";
import { formatINR, formatNumber } from "@/lib/admin/format";
import {
  BEST_SELLING_PRODUCTS,
  LOW_STOCK_THRESHOLD,
} from "@/lib/admin/mock-data";

export function BestSellingProducts() {
  return (
    <section
      aria-label="Best-selling products"
      className="min-w-0 rounded-2xl border border-[#E8E3DA] bg-white p-5 shadow-[0_1px_2px_rgba(23,18,10,0.04)] sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[#1F1A14]">
            Best-Selling Products
          </h2>
          <p className="mt-1 text-[12.5px] leading-[1.5] text-[#8A8378]">
            Top performers by units sold.
          </p>
        </div>
        <Link
          href="/admin/products"
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[10px] border border-[#E5DFD5] bg-white px-3.5 text-[12.5px] font-medium text-[#3E382F] transition-colors hover:bg-[#F6F3EE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
        >
          View All Products
          <ArrowRight
            aria-hidden="true"
            strokeWidth={1.9}
            className="h-3.5 w-3.5 text-[#8A8173]"
          />
        </Link>
      </div>

      <div className="mt-5 max-w-full overflow-x-auto rounded-xl border border-[#ECE7DE]">
        <table className="w-full min-w-[660px] border-collapse text-left">
          <thead className="bg-[#FAF8F4]">
            <tr className="text-[10.5px] font-semibold uppercase tracking-[0.09em] text-[#8A8378]">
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
            {BEST_SELLING_PRODUCTS.map((product) => {
              const lowStock = product.stock <= LOW_STOCK_THRESHOLD;
              return (
                <tr
                  key={product.id}
                  className="text-[13px] text-[#3E382F] transition-colors hover:bg-[#FCFBF8]"
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-[10px] border border-[#EFEAE1] bg-[#F7F2E8] p-1">
                        <Image
                          src={product.image}
                          alt={product.name}
                          width={44}
                          height={44}
                          sizes="44px"
                          className="h-full w-full object-contain"
                        />
                      </span>
                      <span className="min-w-0">
                        <span className="block max-w-[210px] truncate text-[13px] font-medium text-[#2A251E]">
                          {product.name}
                        </span>
                        <span className="mt-0.5 block text-[11.5px] text-[#9A9286]">
                          {product.sku}
                        </span>
                      </span>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-[12.5px] text-[#5B5348]">
                    {product.category}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-[#4A4339]">
                    {formatNumber(product.unitsSold)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums text-[#2A251E]">
                    {formatINR(product.revenue)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    {lowStock ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FBEAE8] px-2.5 py-[3px] text-[11px] font-semibold text-[#8A1E17]">
                        <TriangleAlert
                          aria-hidden="true"
                          strokeWidth={1.9}
                          className="h-3 w-3"
                        />
                        {product.stock} left
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-[12.5px] tabular-nums text-[#4A4339]">
                        <span
                          aria-hidden="true"
                          className="h-1.5 w-1.5 rounded-full bg-[#2F6B3A]"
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
    </section>
  );
}
