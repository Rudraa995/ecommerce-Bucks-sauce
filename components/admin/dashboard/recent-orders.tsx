"use client";


import { faArrowDown, faArrowRight, faArrowUp, faChevronDown, faChevronLeft, faChevronRight, faSort, faEye, faFilter, faInbox, faRotateLeft, faMagnifyingGlass } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  OrderStatusBadge,
  PaymentStatusBadge,
} from "@/components/admin/status-badge";
import {
  formatINR,
  formatOrderDate,
  formatOrderTime,
} from "@/lib/admin/format";
import type {
  AdminOrder,
  OrderStatus,
  PaymentStatus,
} from "@/lib/admin/types";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 5;

type SortField = "date" | "total";
type SortDirection = "asc" | "desc";

const ORDER_STATUS_OPTIONS: Array<{ value: "All" | OrderStatus; label: string }> = [
  { value: "All", label: "All order statuses" },
  { value: "Pending", label: "Pending" },
  { value: "Confirmed", label: "Confirmed" },
  { value: "Processing", label: "Processing" },
  { value: "Shipped", label: "Shipped" },
  { value: "Delivered", label: "Delivered" },
  { value: "Cancelled", label: "Cancelled" },
];

const PAYMENT_STATUS_OPTIONS: Array<{
  value: "All" | PaymentStatus;
  label: string;
}> = [
  { value: "All", label: "All payment statuses" },
  { value: "Paid", label: "Paid" },
  { value: "Pending", label: "Pending" },
  { value: "Failed", label: "Failed" },
  { value: "Refunded", label: "Refunded" },
];

function SortIcon({
  active,
  direction,
}: {
  active: boolean;
  direction: SortDirection;
}) {
  if (!active) {
    return (
      <FontAwesomeIcon icon={faSort}
        aria-hidden="true"
        className="h-3.5 w-3.5 text-[var(--admin-muted)]"
      />
    );
  }
  return direction === "asc" ? (
    <FontAwesomeIcon icon={faArrowUp}
      aria-hidden="true"
      className="h-3.5 w-3.5 text-[var(--admin-text)]"
    />
  ) : (
    <FontAwesomeIcon icon={faArrowDown}
      aria-hidden="true"
      className="h-3.5 w-3.5 text-[var(--admin-text)]"
    />
  );
}

export function RecentOrders({ orders }: { orders: AdminOrder[] }) {
  const [query, setQuery] = useState("");
  const [orderStatus, setOrderStatus] = useState<"All" | OrderStatus>("All");
  const [paymentStatus, setPaymentStatus] = useState<"All" | PaymentStatus>(
    "All",
  );
  const [sortField, setSortField] = useState<SortField>("date");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((order) => {
      const matchesQuery =
        !q ||
        order.id.toLowerCase().includes(q) ||
        order.customerName.toLowerCase().includes(q);
      const matchesOrderStatus =
        orderStatus === "All" || order.orderStatus === orderStatus;
      const matchesPaymentStatus =
        paymentStatus === "All" || order.paymentStatus === paymentStatus;
      return matchesQuery && matchesOrderStatus && matchesPaymentStatus;
    });
  }, [orders, query, orderStatus, paymentStatus]);

  const sorted = useMemo(() => {
    const copy = [...filtered];
    copy.sort((a, b) => {
      const diff =
        sortField === "date"
          ? new Date(a.date).getTime() - new Date(b.date).getTime()
          : a.total - b.total;
      return sortDirection === "asc" ? diff : -diff;
    });
    return copy;
  }, [filtered, sortField, sortDirection]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageOrders = sorted.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );
  const rangeStart = sorted.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const rangeEnd = Math.min(safePage * PAGE_SIZE, sorted.length);

  useEffect(() => {
    setPage(1);
  }, [query, orderStatus, paymentStatus, sortField, sortDirection]);

  const hasActiveFilters =
    query.trim().length > 0 ||
    orderStatus !== "All" ||
    paymentStatus !== "All";

  const resetFilters = () => {
    setQuery("");
    setOrderStatus("All");
    setPaymentStatus("All");
    setSortField("date");
    setSortDirection("desc");
    setPage(1);
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection((direction) => (direction === "asc" ? "desc" : "asc"));
      return;
    }
    setSortField(field);
    setSortDirection("desc");
  };

  return (
    <section
      aria-label="Recent orders"
      className="min-w-0 rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-card)] p-5 shadow-[0_1px_2px_rgba(23,18,10,0.04)] sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[var(--admin-text)]">
            Recent Orders
          </h2>
          <p className="mt-1 text-[12.5px] leading-[1.5] text-[var(--admin-muted)]">
            Latest customer orders — search, filter, sort and browse pages.
          </p>
        </div>
        <Link
          href="/admin/orders"
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-card)] px-3.5 text-[12.5px] font-medium text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
        >
          View All Orders
          <FontAwesomeIcon icon={faArrowRight}
            aria-hidden="true"
            className="h-3.5 w-3.5 text-[#8A8173]"
          />
        </Link>
      </div>

      <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-[280px]">
          <FontAwesomeIcon icon={faMagnifyingGlass}
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--admin-muted)]"
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label="Search orders by ID or customer name"
            placeholder="Search order ID or customer…"
            className="admin-control h-10 w-full pl-9 pr-3 text-[13px]"
          />
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="relative">
            <select
              value={orderStatus}
              onChange={(event) =>
                setOrderStatus(event.target.value as "All" | OrderStatus)
              }
              aria-label="Filter by order status"
              className="admin-control h-10 w-full appearance-none pl-3 pr-9 text-[13px] sm:w-auto"
            >
              {ORDER_STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <FontAwesomeIcon icon={faChevronDown}
              aria-hidden="true"
              className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--admin-muted)]"
            />
          </div>

          <div className="relative">
            <select
              value={paymentStatus}
              onChange={(event) =>
                setPaymentStatus(event.target.value as "All" | PaymentStatus)
              }
              aria-label="Filter by payment status"
              className="admin-control h-10 w-full appearance-none pl-3 pr-9 text-[13px] sm:w-auto"
            >
              {PAYMENT_STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <FontAwesomeIcon icon={faChevronDown}
              aria-hidden="true"
              className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--admin-muted)]"
            />
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-[10px] px-3 text-[12.5px] font-medium text-[#8A5A00] transition-colors hover:bg-[#FBF6EA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
            >
              <FontAwesomeIcon icon={faRotateLeft}
                aria-hidden="true"
                className="h-3.5 w-3.5"
              />
              Reset
            </button>
          )}
        </div>
      </div>

      <div className="mt-4 max-w-full overflow-x-auto rounded-xl border border-[var(--admin-border)]">
        <table className="w-full min-w-[1010px] border-collapse text-left">
          <thead className="bg-[var(--admin-table-header)]">
            <tr className="text-[10.5px] font-semibold uppercase tracking-[0.09em] text-[var(--admin-muted)]">
              <th scope="col" className="px-4 py-3">
                Order ID
              </th>
              <th scope="col" className="px-4 py-3">
                Customer
              </th>
              <th
                scope="col"
                className="px-4 py-3"
                aria-sort={
                  sortField === "date"
                    ? sortDirection === "asc"
                      ? "ascending"
                      : "descending"
                    : "none"
                }
              >
                <button
                  type="button"
                  onClick={() => handleSort("date")}
                  className="inline-flex items-center gap-1.5 rounded-sm uppercase tracking-[0.09em] transition-colors hover:text-[var(--admin-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
                  title="Sort by order date"
                >
                  Order Date
                  <SortIcon
                    active={sortField === "date"}
                    direction={sortDirection}
                  />
                </button>
              </th>
              <th scope="col" className="px-4 py-3 text-center">
                Items
              </th>
              <th
                scope="col"
                className="px-4 py-3 text-right"
                aria-sort={
                  sortField === "total"
                    ? sortDirection === "asc"
                      ? "ascending"
                      : "descending"
                    : "none"
                }
              >
                <button
                  type="button"
                  onClick={() => handleSort("total")}
                  className="inline-flex items-center gap-1.5 rounded-sm uppercase tracking-[0.09em] transition-colors hover:text-[var(--admin-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
                  title="Sort by total amount"
                >
                  Total
                  <SortIcon
                    active={sortField === "total"}
                    direction={sortDirection}
                  />
                </button>
              </th>
              <th scope="col" className="px-4 py-3">
                Payment Method
              </th>
              <th scope="col" className="px-4 py-3">
                Payment Status
              </th>
              <th scope="col" className="px-4 py-3">
                Order Status
              </th>
              <th scope="col" className="px-4 py-3 text-right">
                Action
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F2EEE6]">
            {pageOrders.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-4 py-12 text-center">
                  <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-[var(--admin-input)] text-[#8A8173]">
                    <FontAwesomeIcon icon={faInbox}
                      aria-hidden="true"
                      className="h-[18px] w-[18px]"
                    />
                  </span>
                  <p className="mt-3 text-[13px] font-medium text-[var(--admin-text)]">
                    {hasActiveFilters ? "No orders match your filters" : "No orders yet"}
                  </p>
                  <p className="mt-1 text-[12px] text-[var(--admin-muted)]">
                    {hasActiveFilters
                      ? "Try a different order ID, customer name or status."
                      : "Orders will appear here once customers start buying."}
                  </p>
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="mt-4 inline-flex h-8 items-center rounded-[8px] border border-[var(--admin-border)] bg-[var(--admin-card)] px-3 text-[12px] font-medium text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
                    >
                      Clear filters
                    </button>
                  )}
                </td>
              </tr>
            ) : (
              pageOrders.map((order) => (
                <tr
                  key={order.id}
                  className="text-[13px] text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)]"
                >
                  <td className="whitespace-nowrap px-4 py-3.5 font-semibold text-[var(--admin-text)]">
                    {order.id}
                  </td>
                  <td className="px-4 py-3.5">
                    <span className="block font-medium text-[var(--admin-text)]">
                      {order.customerName}
                    </span>
                    <span className="mt-0.5 block max-w-[190px] truncate text-[11.5px] text-[var(--admin-muted)]">
                      {order.customerEmail}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5">
                    <span className="block text-[12.5px] text-[var(--admin-text)]">
                      {formatOrderDate(order.date)}
                    </span>
                    <span className="mt-0.5 block text-[11.5px] text-[var(--admin-muted)]">
                      {formatOrderTime(order.date)}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-center tabular-nums text-[var(--admin-text)]">
                    {order.items}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-right font-semibold tabular-nums text-[var(--admin-text)]">
                    {formatINR(order.total)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-[12.5px] text-[var(--admin-text)]">
                    {order.paymentMethod}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5">
                    <PaymentStatusBadge status={order.paymentStatus} />
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5">
                    <OrderStatusBadge status={order.orderStatus} />
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-right">
                    <Link
                      href={order.detailHref ?? "/admin/orders"}
                      aria-label={`View details for order ${order.id}`}
                      title="View order details"
                      className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[var(--admin-border)] bg-[var(--admin-card)] px-2.5 text-[12px] font-medium text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
                    >
                      <FontAwesomeIcon icon={faEye}
                        aria-hidden="true"
                        className="h-3.5 w-3.5 text-[var(--admin-muted)]"
                      />
                      View
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex flex-col items-center justify-between gap-3 sm:flex-row">
        <p className="text-[12.5px] text-[var(--admin-muted)]">
          {sorted.length === 0
            ? "No orders to show"
            : `Showing ${rangeStart}–${rangeEnd} of ${sorted.length} orders`}
        </p>

        <nav
          aria-label="Recent orders pagination"
          className="flex items-center gap-1"
        >
          <button
            type="button"
            onClick={() => setPage((value) => Math.max(1, value - 1))}
            disabled={safePage <= 1}
            aria-label="Previous page"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[var(--admin-border)] bg-[var(--admin-card)] text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <FontAwesomeIcon icon={faChevronLeft} aria-hidden="true" className="h-4 w-4" />
          </button>

          {Array.from({ length: totalPages }, (_, index) => index + 1).map(
            (pageNumber) => {
              const active = pageNumber === safePage;
              return (
                <button
                  key={pageNumber}
                  type="button"
                  onClick={() => setPage(pageNumber)}
                  aria-label={`Page ${pageNumber}`}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex h-8 min-w-8 items-center justify-center rounded-[8px] border px-2 text-[12.5px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]",
                    active
                      ? "border-[#1F1A14] bg-[#1F1A14] text-[#FBF3E4]"
                      : "border-[var(--admin-border)] bg-[var(--admin-card)] text-[var(--admin-text)] hover:bg-[var(--admin-row-hover)]",
                  )}
                >
                  {pageNumber}
                </button>
              );
            },
          )}

          <button
            type="button"
            onClick={() =>
              setPage((value) => Math.min(totalPages, value + 1))
            }
            disabled={safePage >= totalPages}
            aria-label="Next page"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[var(--admin-border)] bg-[var(--admin-card)] text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <FontAwesomeIcon icon={faChevronRight} aria-hidden="true" className="h-4 w-4" />
          </button>
        </nav>
      </div>
    </section>
  );
}
