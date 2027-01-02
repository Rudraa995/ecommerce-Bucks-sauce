"use client";


import { faArrowDown, faArrowUp, faSort } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import Link from "next/link";
import { PaymentStatusBadge } from "@/components/admin/status-badge";
import { OrderStatusBadge } from "@/components/admin/orders/order-status-badge";
import { formatINR, formatOrderDate, formatOrderTime } from "@/lib/admin/format";
import type { Order } from "@/lib/admin/orders/types";
import { cn } from "@/lib/utils";

export type SortField = "date" | "total";

export function OrdersTable({
  orders,
  sort,
  dir,
  onSort,
}: {
  orders: Order[];
  sort: SortField;
  dir: "asc" | "desc";
  onSort: (field: SortField) => void;
}) {
  function SortIcon({ field }: { field: SortField }) {
    if (sort !== field) {
      return <FontAwesomeIcon icon={faSort} aria-hidden="true" className="h-3.5 w-3.5 text-[var(--admin-muted)]" />;
    }
    return dir === "asc" ? (
      <FontAwesomeIcon icon={faArrowUp} aria-hidden="true" className="h-3.5 w-3.5 text-[var(--admin-text)]" />
    ) : (
      <FontAwesomeIcon icon={faArrowDown} aria-hidden="true" className="h-3.5 w-3.5 text-[var(--admin-text)]" />
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-[var(--admin-border)]">
      <table className="w-full min-w-[760px] border-collapse text-left">
        <thead className="bg-[var(--admin-table-header)]">
          <tr className="text-[10.5px] font-semibold uppercase tracking-[0.09em] text-[var(--admin-muted)]">
            <th scope="col" className="px-4 py-3">Order number</th>
            <th scope="col" className="px-4 py-3">
              <button
                type="button"
                onClick={() => onSort("date")}
                className="inline-flex items-center gap-1.5 rounded-sm uppercase tracking-[0.09em] transition-colors hover:text-[var(--admin-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
              >
                Date <SortIcon field="date" />
              </button>
            </th>
            <th scope="col" className="px-4 py-3">Customer</th>
            <th scope="col" className="px-4 py-3 text-right">
              <button
                type="button"
                onClick={() => onSort("total")}
                className="inline-flex items-center gap-1.5 rounded-sm uppercase tracking-[0.09em] transition-colors hover:text-[var(--admin-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
              >
                Total <SortIcon field="total" />
              </button>
            </th>
            <th scope="col" className="px-4 py-3">Payment status</th>
            <th scope="col" className="px-4 py-3">Order status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#F2EEE6]">
          {orders.map((order) => (
            <tr
              key={order.id}
              className="cursor-pointer text-[13px] text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)]"
            >
              <td className="px-4 py-3.5">
                <Link
                  href={`/admin/orders/${order.id}`}
                  className="font-semibold text-[var(--admin-text)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
                >
                  {order.orderNumber}
                </Link>
              </td>
              <td className="whitespace-nowrap px-4 py-3.5">
                <span className="block text-[12.5px] text-[var(--admin-text)]">{formatOrderDate(order.createdAt)}</span>
                <span className="mt-0.5 block text-[11.5px] text-[var(--admin-muted)]">{formatOrderTime(order.createdAt)}</span>
              </td>
              <td className="px-4 py-3.5">
                <span className="block font-medium text-[var(--admin-text)]">{order.customerName}</span>
                <span className="mt-0.5 block text-[11.5px] text-[var(--admin-muted)]">{order.customerEmail}</span>
              </td>
              <td className="whitespace-nowrap px-4 py-3.5 text-right font-semibold tabular-nums text-[var(--admin-text)]">
                {formatINR(order.total)}
              </td>
              <td className="whitespace-nowrap px-4 py-3.5">
                <PaymentStatusBadge status={order.paymentStatus} />
              </td>
              <td className="whitespace-nowrap px-4 py-3.5">
                <OrderStatusBadge status={order.orderStatus} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
