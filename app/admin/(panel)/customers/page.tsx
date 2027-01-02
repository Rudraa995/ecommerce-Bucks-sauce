"use client";


import { faDownload, faFilter, faPhone, faRotateLeft, faMagnifyingGlass, faUserPlus } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { getCustomers } from "@/lib/admin/customers/customers-service";
import type { CustomerFilters, CustomerSummary } from "@/lib/admin/customers/types";
import { CustomersTable, type SortField } from "@/components/admin/customers/customers-table";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 10;

function SkeletonRows() {
  return (
    <div className="overflow-hidden rounded-xl border border-[var(--admin-border)]">
      <div className="divide-y divide-[#F2EEE6]">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="flex items-center gap-4 px-4 py-4">
            <div className="h-9 w-9 animate-pulse rounded-full bg-[var(--admin-row-hover)]" />
            <div className="h-4 w-32 animate-pulse rounded bg-[var(--admin-row-hover)]" />
            <div className="h-4 w-40 animate-pulse rounded bg-[var(--admin-row-hover)]" />
            <div className="ml-auto h-4 w-16 animate-pulse rounded bg-[var(--admin-row-hover)]" />
          </div>
        ))}
      </div>
    </div>
  );
}

function CustomersListContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const q = searchParams.get("q") ?? "";
  const from = searchParams.get("from") ?? "";
  const to = searchParams.get("to") ?? "";
  const hasOrders = (searchParams.get("hasOrders") ?? "all") as CustomerFilters["hasOrders"];
  const sort = (searchParams.get("sort") ?? "joinDate") as SortField;
  const dir = (searchParams.get("dir") ?? "desc") as "asc" | "desc";
  const page = Number(searchParams.get("page") ?? "1") || 1;

  const [searchInput, setSearchInput] = useState(q);
  const [rows, setRows] = useState<CustomerSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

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
        router.replace(`/admin/customers?${next.toString()}`, { scroll: false });
      }
    }, 350);
    return () => window.clearTimeout(handle);
  }, [searchInput, q, router, searchParams]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    getCustomers({ search: q, from, to, hasOrders, sort, dir, page, pageSize: PAGE_SIZE })
      .then((result) => {
        if (!active) return;
        setRows(result.customers);
        setTotal(result.total);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Could not load customers.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [searchParams.toString(), reloadKey, q, from, to, hasOrders, sort, dir, page]);

  const updateParams = useCallback(
    (updates: Record<string, string | null>) => {
      const next = new URLSearchParams(searchParams.toString());
      Object.entries(updates).forEach(([key, value]) => {
        if (value === null || value === "" || value === "all") next.delete(key);
        else next.set(key, value);
      });
      if (!("page" in updates)) next.delete("page");
      router.replace(`/admin/customers?${next.toString()}`, { scroll: false });
    },
    [router, searchParams],
  );

  const handleSort = useCallback(
    (field: SortField) => {
      const nextDir = sort === field && dir === "desc" ? "asc" : "desc";
      updateParams({ sort: field, dir: nextDir, page: null });
    },
    [sort, dir, updateParams],
  );

  const clearFilters = useCallback(() => {
    router.replace("/admin/customers", { scroll: false });
    setSearchInput("");
  }, [router]);

  const hasFilters = q.trim().length > 0 || from !== "" || to !== "" || hasOrders !== "all";

  async function handleExport() {
    const result = await getCustomers({ search: q, from, to, hasOrders, sort, dir, page: 1, pageSize: 1000 });
    const header = ["Name", "Email", "Phone", "Join date", "Orders", "Total spent"];
    const lines = result.customers.map((row) =>
      [
        row.customer.name,
        row.customer.email,
        row.customer.phone,
        new Date(row.customer.joinDate).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" }),
        row.orderCount,
        row.totalSpent.toFixed(2),
      ]
        .map((value) => `"${String(value).replace(/"/g, '""')}"`)
        .join(","),
    );
    const csv = [header.join(","), ...lines].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "customers.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.025em] text-[var(--admin-text)] sm:text-[27px]">
            Customers
          </h1>
          <p className="mt-1.5 text-[13.5px] leading-[1.55] text-[var(--admin-muted)]">
            View registered customers and their order history.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExport}
          className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-card)] px-3.5 text-[12.5px] font-medium text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
        >
          <FontAwesomeIcon icon={faDownload} aria-hidden="true" className="h-3.5 w-3.5" />
          Export CSV
        </button>
      </div>

      <div className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-card)] p-4 shadow-[0_1px_2px_rgba(23,18,10,0.04)] sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative w-full lg:max-w-[260px]">
            <FontAwesomeIcon icon={faMagnifyingGlass} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--admin-muted)]" />
            <input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              aria-label="Search customers"
              placeholder="Name, email or phone…"
              className="admin-control h-10 w-full pl-9 pr-3 text-[13px]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <input
              type="date"
              value={from}
              onChange={(event) => updateParams({ from: event.target.value, page: null })}
              aria-label="From join date"
              className="admin-control h-10 text-[13px]"
            />
            <input
              type="date"
              value={to}
              onChange={(event) => updateParams({ to: event.target.value, page: null })}
              aria-label="To join date"
              className="admin-control h-10 text-[13px]"
            />
            <select
              value={hasOrders}
              onChange={(event) => updateParams({ hasOrders: event.target.value, page: null })}
              aria-label="Filter by orders"
              className="admin-control h-10 text-[13px]"
            >
              <option value="all">All customers</option>
              <option value="yes">Has orders</option>
              <option value="no">No orders</option>
            </select>

            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex h-10 items-center gap-1.5 rounded-[10px] px-3 text-[12.5px] font-medium text-[#8A5A00] transition-colors hover:bg-[#FBF6EA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
              >
                <FontAwesomeIcon icon={faRotateLeft} aria-hidden="true" className="h-3.5 w-3.5" />
                Clear filters
              </button>
            )}
          </div>
        </div>
      </div>

      {loading ? (
        <SkeletonRows />
      ) : error ? (
        <div className="flex min-h-[260px] flex-col items-center justify-center rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-card)] px-6 py-12 text-center">
          <p className="text-[14px] font-medium text-[var(--admin-text)]">Could not load customers</p>
          <p className="mt-1 text-[12.5px] text-[var(--admin-muted)]">{error}</p>
          <button
            type="button"
            onClick={() => setReloadKey((value) => value + 1)}
            className="mt-4 inline-flex h-9 items-center rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-card)] px-3.5 text-[12.5px] font-medium text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
          >
            Retry
          </button>
        </div>
      ) : rows.length === 0 ? (
        <div className="flex min-h-[260px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--admin-border)] bg-[var(--admin-card)] px-6 py-12 text-center">
          <FontAwesomeIcon icon={faUserPlus} aria-hidden="true" className="h-8 w-8 text-[var(--admin-muted)]" />
          <p className="mt-3 text-[14px] font-medium text-[var(--admin-text)]">No customers match your filters</p>
          <p className="mt-1 text-[12.5px] text-[var(--admin-muted)]">Try a different search or clear the filters.</p>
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
          <CustomersTable rows={rows} sort={sort} dir={dir} onSort={handleSort} />
          <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
            <p className="text-[12.5px] text-[var(--admin-muted)]">
              Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, total)} of {total} customers
            </p>
            <nav aria-label="Customers pagination" className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => updateParams({ page: String(Math.max(1, page - 1)) })}
                disabled={page <= 1}
                aria-label="Previous page"
                className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[var(--admin-border)] bg-[var(--admin-card)] text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018] disabled:cursor-not-allowed disabled:opacity-40"
              >
                ‹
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
                ›
              </button>
            </nav>
          </div>
        </>
      )}
    </div>
  );
}

export default function CustomersPage() {
  return (
    <Suspense fallback={<SkeletonRows />}>
      <CustomersListContent />
    </Suspense>
  );
}
