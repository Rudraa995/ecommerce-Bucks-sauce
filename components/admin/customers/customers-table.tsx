"use client";

import Link from "next/link";
import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import { formatINR, formatNumber } from "@/lib/admin/format";
import type { CustomerSummary } from "@/lib/admin/customers/types";
import { cn } from "@/lib/utils";

export type SortField = "joinDate" | "orders" | "totalSpent";

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function CustomersTable({
  rows,
  sort,
  dir,
  onSort,
}: {
  rows: CustomerSummary[];
  sort: SortField;
  dir: "asc" | "desc";
  onSort: (field: SortField) => void;
}) {
  function SortIcon({ field }: { field: SortField }) {
    if (sort !== field) return <ChevronsUpDown aria-hidden="true" className="h-3.5 w-3.5 text-[#B0A89C]" />;
    return dir === "asc" ? (
      <ArrowUp aria-hidden="true" className="h-3.5 w-3.5 text-[#2A251E]" />
    ) : (
      <ArrowDown aria-hidden="true" className="h-3.5 w-3.5 text-[#2A251E]" />
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-[#ECE7DE]">
      <table className="w-full min-w-[760px] border-collapse text-left">
        <thead className="bg-[#FAF8F4]">
          <tr className="text-[10.5px] font-semibold uppercase tracking-[0.09em] text-[#8A8378]">
            <th scope="col" className="px-4 py-3">Customer</th>
            <th scope="col" className="px-4 py-3">Email</th>
            <th scope="col" className="px-4 py-3">Phone</th>
            <th scope="col" className="px-4 py-3">
              <button type="button" onClick={() => onSort("joinDate")} className="inline-flex items-center gap-1.5 rounded-sm uppercase tracking-[0.09em] transition-colors hover:text-[#2A251E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]">
                Join date <SortIcon field="joinDate" />
              </button>
            </th>
            <th scope="col" className="px-4 py-3 text-right">
              <button type="button" onClick={() => onSort("orders")} className="inline-flex items-center gap-1.5 rounded-sm uppercase tracking-[0.09em] transition-colors hover:text-[#2A251E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]">
                Orders <SortIcon field="orders" />
              </button>
            </th>
            <th scope="col" className="px-4 py-3 text-right">
              <button type="button" onClick={() => onSort("totalSpent")} className="inline-flex items-center gap-1.5 rounded-sm uppercase tracking-[0.09em] transition-colors hover:text-[#2A251E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]">
                Total spent <SortIcon field="totalSpent" />
              </button>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#F2EEE6]">
          {rows.map((row) => (
            <tr key={row.customer.id} className="cursor-pointer text-[13px] text-[#3E382F] transition-colors hover:bg-[#FCFBF8]">
              <td className="px-4 py-3.5">
                <Link href={`/admin/customers/${row.customer.id}`} className="flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1D1811] text-[11.5px] font-semibold text-[#F5E4C7] ring-2 ring-[#E3A018]/40">
                    {initials(row.customer.name)}
                  </span>
                  <span className="font-medium text-[#2A251E]">{row.customer.name}</span>
                </Link>
              </td>
              <td className="whitespace-nowrap px-4 py-3.5 text-[12.5px] text-[#5B5348]">{row.customer.email}</td>
              <td className="whitespace-nowrap px-4 py-3.5 text-[12.5px] text-[#5B5348]">{row.customer.phone}</td>
              <td className="whitespace-nowrap px-4 py-3.5 text-[12.5px] text-[#5B5348]">
                {new Date(row.customer.joinDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" })}
              </td>
              <td className="whitespace-nowrap px-4 py-3.5 text-right tabular-nums text-[#4A4339]">{formatNumber(row.orderCount)}</td>
              <td className="whitespace-nowrap px-4 py-3.5 text-right font-semibold tabular-nums text-[#2A251E]">{formatINR(row.totalSpent)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
