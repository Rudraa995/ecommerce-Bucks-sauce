"use client";


import { faFilter, faRotateLeft, faMagnifyingGlass } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { getOrders } from "@/lib/admin/orders/orders-service";
import type { Order, OrderFilters } from "@/lib/admin/orders/types";
import { OrdersTable } from "@/components/admin/orders/orders-table";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 10;

const PAYMENT_OPTIONS = ["All", "Paid", "Pending", "Failed", "Refunded"] as const;
const ORDER_STATUS_OPTIONS = ["All", "Placed", "Packed", "Shipped", "Delivered", "Cancelled"] as const;

function SkeletonRows() {
  return (
    <div className="overflow-hidden rounded-xl border border-[var(--admin-border)]">
      <div className="divide-y divide-[#F2EEE6]">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="flex items-center gap-4 px-4 py-4">
            <div className="h-4 w-24 animate-pulse rounded bg-[var(--admin-row-hover)]" />
            <div className="h-4 w-28 animate-pulse rounded bg-[var(--admin-row-hover)]" />
            <div className="h-4 w-40 animate-pulse rounded bg-[var(--admin-row-hover)]" />
            <div className="ml-auto h-4 w-16 animate-pulse rounded bg-[var(--admin-row-hover)]" />
            <div className="h-5 w-16 animate-pulse rounded-full bg-[var(--admin-row-hover)]" />
            <div className="h-5 w-16 animate-pulse rounded-full bg-[var(--admin-row-hover)]" />
          </div>
        ))}
      </div>
    </div>
  );
}

function OrdersListContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const q = searchParams.get("q") ?? "";
  const payment = (searchParams.get("payment") ?? "All") as OrderFilters["paymentStatus"];
  const status = (searchParams.get("status") ?? "All") as OrderFilters["orderStatus"];
  const from = searchParams.get("from") ?? "";
  const to = searchParams.get("to") ?? "";
  const sort = (searchParams.get("sort") ?? "date") as "date" | "total";
  const dir = (searchParams.get("dir") ?? "desc") as "asc" | "desc";
  const page = Number(searchParams.get("page") ?? "1") || 1;

  const [searchInput, setSearchInput] = useState(q);
  const [orders, setOrders] = useState<Order[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const paramsKey = searchParams.toString();

  useEffect(() => {
    setSearchInput(q);
  }, [q]);

  useEffect(() => {
    const handle = window.setTimeout(() => {
      if (searchInput !== q) {
        const next = new URLSearchParams(searchParams.toString());
        if (searchInput.trim()) next.set("q", searchInput.trim());
        else next.delete("q");
        next.delete("page");
        router.replace(`/admin/orders?${next.toString()}`, { scroll: false });
      }
    }, 350);
    return () => window.clearTimeout(handle);
  }, [searchInput, q, router, searchParams]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    getOrders({ search: q, paymentStatus: payment, orderStatus: status, from, to, sort, dir, page, pageSize: PAGE_SIZE })
      .then((result) => {
        if (!active) return;
        setOrders(result.orders);
        setTotal(result.total);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Could not load orders.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [paramsKey, reloadKey, q, payment, status, from, to, sort, dir, page]);

  const updateParams = useCallback(
    (updates: Record<string, string | null>) => {
      const next = new URLSearchParams(searchParams.toString());
      Object.entries(updates).forEach(([key, value]) => {
        if (value === null || value === "" || value === "All") next.delete(key);
        else next.set(key, value);
      });
      if (!("page" in updates)) next.delete("page");
      router.replace(`/admin/orders?${next.toString()}`, { scroll: false });
    },
    [router, searchParams],
  );

  const handleSort = useCallback(
    (field: "date" | "total") => {
      const nextDir = sort === field && dir === "desc" ? "asc" : "desc";
      updateParams({ sort: field, dir: nextDir, page: null });
    },
    [sort, dir, updateParams],
  );

  const clearFilters = useCallback(() => {
    router.replace("/admin/orders", { scroll: false });
    setSearchInput("");
  }, [router]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const hasFilters =
    q.trim().length > 0 ||
    payment !== "All" ||
    status !== "All" ||
    from !== "" ||
    to !== "";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.025em] text-[var(--admin-text)] sm:text-[27px]">
            Orders
          </h1>
          <p className="mt-1.5 text-[13.5px] leading-[1.55] text-[var(--admin-muted)]">
            Search, filter and manage customer orders.
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-card)] p-4 shadow-[0_1px_2px_rgba(23,18,10,0.04)] sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative w-full lg:max-w-[260px]">
            <FontAwesomeIcon icon={faMagnifyingGlass}
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--admin-muted)]"
            />
            <input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              aria-label="Search orders"
              placeholder="Order number, name, email or phone…"
              className="admin-control h-10 w-full pl-9 pr-3 text-[13px]"
            />
          </div>

          <div className="grid flex-1 grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            <select
              value={payment}
              onChange={(event) => updateParams({ payment: event.target.value, page: null })}
              aria-label="Filter by payment status"
              className="admin-control h-10 w-full text-[13px]"
            >
              {PAYMENT_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option === "All" ? "All payment statuses" : option}
                </option>
              ))}
            </select>

            <select
              value={status}
              onChange={(event) => updateParams({ status: event.target.value, page: null })}
              aria-label="Filter by order status"
              className="admin-control h-10 w-full text-[13px]"
            >
              {ORDER_STATUS_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option === "All" ? "All order statuses" : option}
                </option>
              ))}
            </select>

            <input
              type="date"
              value={from}
              onChange={(event) => updateParams({ from: event.target.value, page: null })}
              aria-label="From date"
              className="admin-control h-10 w-full text-[13px]"
            />

            <input
              type="date"
              value={to}
              onChange={(event) => updateParams({ to: event.target.value, page: null })}
              aria-label="To date"
              className="admin-control h-10 w-full text-[13px]"
            />
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-[10px] px-3 text-[12.5px] font-medium text-[#8A5A00] transition-colors hover:bg-[#FBF6EA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
            >
              <FontAwesomeIcon icon={faRotateLeft} aria-hidden="true" className="h-3.5 w-3.5" />
              Clear filters
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <SkeletonRows />
      ) : error ? (
        <div className="flex min-h-[260px] flex-col items-center justify-center rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-card)] px-6 py-12 text-center">
          <p className="text-[14px] font-medium text-[var(--admin-text)]">Could not load orders</p>
          <p className="mt-1 text-[12.5px] text-[var(--admin-muted)]">{error}</p>
          <button
            type="button"
            onClick={() => setReloadKey((value) => value + 1)}
            className="mt-4 inline-flex h-9 items-center rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-card)] px-3.5 text-[12.5px] font-medium text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
          >
            Retry
          </button>
        </div>
      ) : orders.length === 0 ? (
        <div className="flex min-h-[260px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--admin-border)] bg-[var(--admin-card)] px-6 py-12 text-center">
          <FontAwesomeIcon icon={faFilter} aria-hidden="true" className="h-8 w-8 text-[var(--admin-muted)]" />
          <p className="mt-3 text-[14px] font-medium text-[var(--admin-text)]">No orders match your filters</p>
          <p className="mt-1 text-[12.5px] text-[var(--admin-muted)]">Try a different search term or clear the filters.</p>
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 inline-flex h-9 items-center rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-card)] px-3.5 text-[12.5px] font-medium text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <>
          <OrdersTable orders={orders} sort={sort} dir={dir} onSort={handleSort} />
          <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
            <p className="text-[12.5px] text-[var(--admin-muted)]">
              Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, total)} of {total} orders
            </p>
            <nav aria-label="Orders pagination" className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => updateParams({ page: String(Math.max(1, page - 1)) })}
                disabled={page <= 1}
                aria-label="Previous page"
                className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[var(--admin-border)] bg-[var(--admin-card)] text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span aria-hidden="true">‹</span>
              </button>
              {Array.from({ length: totalPages }, (_, index) => index + 1).map((pageNumber) => (
                <button
                  key={pageNumber}
                  type="button"
                  onClick={() => updateParams({ page: String(pageNumber) })}
                  aria-current={pageNumber === page ? "page" : undefined}
                  className={cn(
                    "inline-flex h-8 min-w-8 items-center justify-center rounded-[8px] border px-2 text-[12.5px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]",
                    pageNumber === page
                      ? "border-[#1F1A14] bg-[#1F1A14] text-[#FBF3E4]"
                      : "border-[var(--admin-border)] bg-[var(--admin-card)] text-[var(--admin-text)] hover:bg-[var(--admin-row-hover)]",
                  )}
                >
                  {pageNumber}
                </button>
              ))}
              <button
                type="button"
                onClick={() => updateParams({ page: String(Math.min(totalPages, page + 1)) })}
                disabled={page >= totalPages}
                aria-label="Next page"
                className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[var(--admin-border)] bg-[var(--admin-card)] text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span aria-hidden="true">›</span>
              </button>
            </nav>
          </div>
        </>
      )}
    </div>
  );
}

export default function OrdersPage() {
  return (
    <Suspense fallback={<SkeletonRows />}>
      <OrdersListContent />
    </Suspense>
  );
}
