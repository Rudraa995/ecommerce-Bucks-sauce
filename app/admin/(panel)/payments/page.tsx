"use client";


import { faDownload, faFilter, faPhone, faRotateLeft, faMagnifyingGlass } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  BarChart,
  Bar,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { getPayments, getPaymentStats } from "@/lib/admin/payments/payments-service";
import type { Payment, PaymentFilters, PaymentMethod, PaymentStats } from "@/lib/admin/payments/types";
import { PaymentDrawer, PaymentStatusBadge } from "@/components/admin/payments/payment-drawer";
import { formatINR, formatDateTime } from "@/lib/admin/format";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 10;
const METHODS: (PaymentMethod | "All")[] = ["All", "UPI", "Card", "Netbanking", "Wallet"];
const TABS = [
  { key: "all", label: "All" },
  { key: "successful", label: "Successful" },
  { key: "pending", label: "Pending" },
  { key: "failed", label: "Failed" },
  { key: "refunded", label: "Refunded" },
] as const;

function defaultRange() {
  const to = new Date();
  const from = new Date();
  from.setDate(from.getDate() - 29);
  return {
    from: from.toISOString().slice(0, 10),
    to: to.toISOString().slice(0, 10),
  };
}

function SkeletonBlock({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-2xl bg-[var(--admin-row-hover)]", className)} />;
}

function PaymentsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialRange = defaultRange();
  const q = searchParams.get("q") ?? "";
  const tab = (searchParams.get("tab") ?? "all") as PaymentFilters["tab"];
  const from = searchParams.get("from") ?? initialRange.from;
  const to = searchParams.get("to") ?? initialRange.to;
  const method = (searchParams.get("method") ?? "All") as PaymentFilters["method"];
  const minAmount = searchParams.get("min") ?? "";
  const maxAmount = searchParams.get("max") ?? "";
  const sort = (searchParams.get("sort") ?? "date") as "date" | "amount";
  const dir = (searchParams.get("dir") ?? "desc") as "asc" | "desc";
  const page = Number(searchParams.get("page") ?? "1") || 1;

  const [searchInput, setSearchInput] = useState(q);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [stats, setStats] = useState<PaymentStats | null>(null);
  const [daily, setDaily] = useState<{ date: string; amount: number; count: number }[]>([]);
  const [methods, setMethods] = useState<{ method: PaymentMethod; count: number; amount: number }[]>([]);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState<string | null>(null);

  const [selected, setSelected] = useState<Payment | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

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
        router.replace(`/admin/payments?${next.toString()}`, { scroll: false });
      }
    }, 350);
    return () => window.clearTimeout(handle);
  }, [searchInput, q, router, searchParams]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    getPayments({ search: q, tab, from, to, method, minAmount, maxAmount, sort, dir, page, pageSize: PAGE_SIZE })
      .then((result) => {
        if (!active) return;
        setPayments(result.payments);
        setTotal(result.total);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Could not load payments.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [searchParams.toString(), reloadKey, q, tab, from, to, method, minAmount, maxAmount, sort, dir, page]);

  useEffect(() => {
    let active = true;
    setStatsLoading(true);
    setStatsError(null);
    getPaymentStats({ from, to })
      .then((result) => {
        if (!active) return;
        setStats(result.stats);
        setDaily(result.daily);
        setMethods(result.methods);
      })
      .catch((err) => {
        if (active) setStatsError(err instanceof Error ? err.message : "Could not load stats.");
      })
      .finally(() => {
        if (active) setStatsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [from, to, reloadKey]);

  const updateParams = useCallback(
    (updates: Record<string, string | null>) => {
      const next = new URLSearchParams(searchParams.toString());
      Object.entries(updates).forEach(([key, value]) => {
        if (value === null || value === "" || value === "All" || value === "all") next.delete(key);
        else next.set(key, value);
      });
      if (!("page" in updates)) next.delete("page");
      router.replace(`/admin/payments?${next.toString()}`, { scroll: false });
    },
    [router, searchParams],
  );

  const handleSort = useCallback(
    (field: "date" | "amount") => {
      const nextDir = sort === field && dir === "desc" ? "asc" : "desc";
      updateParams({ sort: field, dir: nextDir, page: null });
    },
    [sort, dir, updateParams],
  );

  const clearFilters = useCallback(() => {
    const range = defaultRange();
    const next = new URLSearchParams();
    next.set("from", range.from);
    next.set("to", range.to);
    router.replace(`/admin/payments?${next.toString()}`, { scroll: false });
    setSearchInput("");
  }, [router]);

  const hasFilters =
    q.trim().length > 0 ||
    method !== "All" ||
    minAmount !== "" ||
    maxAmount !== "" ||
    from !== defaultRange().from ||
    to !== defaultRange().to;

  const tabCounts = stats?.statusCounts
    ? {
        all: Object.values(stats.statusCounts).reduce((sum, count) => sum + count, 0),
        successful: stats.statusCounts.Captured + stats.statusCounts.PartiallyRefunded,
        pending: stats.statusCounts.Pending,
        failed: stats.statusCounts.Failed,
        refunded: stats.statusCounts.Refunded + stats.statusCounts.PartiallyRefunded,
      }
    : { all: 0, successful: 0, pending: 0, failed: 0, refunded: 0 };

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  async function handleExport() {
    const result = await getPayments({ search: q, tab, from, to, method, minAmount, maxAmount, sort, dir, page: 1, pageSize: 1000 });
    const header = ["Payment ID", "Razorpay order ID", "Order number", "Customer", "Email", "Phone", "Date", "Method", "Amount", "Status"];
    const lines = result.payments.map((payment) =>
      [
        payment.paymentId,
        payment.razorpayOrderId ?? "",
        payment.orderNumber,
        payment.customerName,
        payment.customerEmail,
        payment.customerPhone,
        formatDateTime(payment.createdAt),
        payment.method,
        payment.amount.toFixed(2),
        payment.status === "Captured" ? "Successful" : payment.status === "PartiallyRefunded" ? "Partially refunded" : payment.status,
      ]
        .map((value) => `"${String(value).replace(/"/g, '""')}"`)
        .join(","),
    );
    const csv = [header.join(","), ...lines].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "payments.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  function handleRefunded(updated: Payment) {
    setPayments((current) => current.map((payment) => (payment.id === updated.id ? updated : payment)));
    setReloadKey((value) => value + 1);
    if (selected?.id === updated.id) setSelected(updated);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.025em] text-[var(--admin-text)] sm:text-[27px]">
            Payments
          </h1>
          <p className="mt-1.5 text-[13.5px] leading-[1.55] text-[var(--admin-muted)]">
            Track collections, failures, refunds and payment methods.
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

      {/* Stat cards */}
      {statsLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, index) => (
            <SkeletonBlock key={index} className="h-28" />
          ))}
        </div>
      ) : statsError ? (
        <div className="flex min-h-[120px] flex-col items-center justify-center rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-card)] px-6 py-8 text-center">
          <p className="text-[14px] font-medium text-[var(--admin-text)]">Could not load stats</p>
          <p className="mt-1 text-[12.5px] text-[var(--admin-muted)]">{statsError}</p>
          <button
            type="button"
            onClick={() => setReloadKey((value) => value + 1)}
            className="mt-3 inline-flex h-9 items-center rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-card)] px-3.5 text-[12.5px] font-medium text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
          >
            Retry
          </button>
        </div>
      ) : stats ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {[
            { label: "Total collected", value: formatINR(stats.totalCollected) },
            { label: "Pending amount", value: formatINR(stats.pendingAmount) },
            { label: "Failed payments", value: String(stats.failedCount) },
            { label: "Refunded amount", value: formatINR(stats.refundedAmount) },
            { label: "Net revenue", value: formatINR(stats.netRevenue) },
          ].map((card) => (
            <div key={card.label} className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-card)] p-5 shadow-[0_1px_2px_rgba(23,18,10,0.04)]">
              <p className="text-[12px] font-medium text-[var(--admin-muted)]">{card.label}</p>
              <p className="mt-3 text-[22px] font-semibold leading-none tracking-[-0.02em] text-[var(--admin-text)]">{card.value}</p>
            </div>
          ))}
        </div>
      ) : null}

      {/* Charts */}
      <div className="grid gap-5 xl:grid-cols-[2fr_1fr]">
        <section className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-card)] p-5 shadow-[0_1px_2px_rgba(23,18,10,0.04)] sm:p-6">
          <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[var(--admin-text)]">Daily collections</h2>
          <p className="mt-1 text-[12.5px] text-[var(--admin-muted)]">Captured payments in the selected range.</p>
          <div className="mt-4 h-[260px] w-full min-w-0">
            {statsLoading ? (
              <SkeletonBlock className="h-full" />
            ) : daily.length === 0 ? (
              <div className="flex h-full items-center justify-center text-[13px] text-[var(--admin-muted)]">No collections in this range.</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={daily} margin={{ top: 8, right: 8, left: -4, bottom: 0 }}>
                  <CartesianGrid stroke="var(--admin-border)" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: "var(--admin-muted)" }} tickLine={false} axisLine={false} tickMargin={10} minTickGap={24} />
                  <YAxis width={44} tick={{ fontSize: 11, fill: "var(--admin-muted)" }} tickLine={false} axisLine={false} tickFormatter={(value) => `₹${Math.round(value / 1000)}k`} />
                  <Tooltip
                    content={({ active, payload, label }) => {
                      if (!active || !payload?.length) return null;
                      const point = payload[0]?.payload as { amount: number; count: number };
                      return (
                        <div className="rounded-xl border border-[var(--admin-border)] bg-[var(--admin-card)] px-3.5 py-2.5 shadow-[0_12px_32px_rgba(35,27,15,0.14)]">
                          <p className="text-[11.5px] font-medium text-[var(--admin-muted)]">{label}</p>
                          <p className="mt-1 text-[12.5px] text-[var(--admin-text)]">{formatINR(point.amount)} · {point.count} orders</p>
                        </div>
                      );
                    }}
                  />
                  <Line type="monotone" dataKey="amount" stroke="var(--admin-green)" dot={false} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-card)] p-5 shadow-[0_1px_2px_rgba(23,18,10,0.04)] sm:p-6">
          <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[var(--admin-text)]">Payment methods</h2>
          <p className="mt-1 text-[12.5px] text-[var(--admin-muted)]">Captured payments by method.</p>
          <div className="mt-4 h-[260px] w-full min-w-0">
            {statsLoading ? (
              <SkeletonBlock className="h-full" />
            ) : methods.every((method) => method.count === 0) ? (
              <div className="flex h-full items-center justify-center text-[13px] text-[var(--admin-muted)]">No captured payments.</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const point = payload[0]?.payload as { method: PaymentMethod; amount: number; count: number };
                      return (
                        <div className="rounded-xl border border-[var(--admin-border)] bg-[var(--admin-card)] px-3.5 py-2.5 shadow-[0_12px_32px_rgba(35,27,15,0.14)]">
                          <p className="text-[12.5px] font-medium text-[var(--admin-text)]">{point.method}</p>
                          <p className="mt-1 text-[12px] text-[var(--admin-muted)]">{formatINR(point.amount)} · {point.count} payments</p>
                        </div>
                      );
                    }}
                  />
                  <Pie data={methods} dataKey="amount" nameKey="method" cx="50%" cy="50%" innerRadius={58} outerRadius={88} paddingAngle={2} stroke="none" isAnimationActive={false}>
                    {methods.map((entry, index) => {
                      const colors = ["var(--admin-green)", "var(--admin-accent-fill)", "#4C7EA8", "#7C5CBF"];
                      return <Cell key={entry.method} fill={colors[index % colors.length]} />;
                    })}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
          <ul className="mt-2 space-y-1.5 text-[12px]">
            {methods.map((entry, index) => {
              const colors = ["var(--admin-green)", "var(--admin-accent-fill)", "#4C7EA8", "#7C5CBF"];
              return (
                <li key={entry.method} className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-[var(--admin-text)]">
                    <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ backgroundColor: colors[index % colors.length] }} />
                    {entry.method}
                  </span>
                  <span className="tabular-nums text-[var(--admin-muted)]">{entry.count}</span>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      {/* Tabs + filters */}
      <div className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-card)] p-4 shadow-[0_1px_2px_rgba(23,18,10,0.04)] sm:p-5">
        <div className="flex flex-wrap items-center gap-2 border-b border-[var(--admin-border)] pb-3">
          {TABS.map((item) => {
            const count =
              item.key === "all"
                ? tabCounts.all
                : item.key === "successful"
                  ? tabCounts.successful
                  : item.key === "pending"
                    ? tabCounts.pending
                    : item.key === "failed"
                      ? tabCounts.failed
                      : tabCounts.refunded;
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => updateParams({ tab: item.key, page: null })}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12.5px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]",
                  active ? "bg-[#1F1A14] text-[#FBF3E4]" : "text-[var(--admin-muted)] hover:bg-[var(--admin-row-hover)] hover:text-[var(--admin-text)]",
                )}
              >
                {item.label}
                <span className={cn("rounded-full px-1.5 py-0.5 text-[10.5px]", active ? "bg-[var(--admin-card)]/15 text-[#FBF3E4]" : "bg-[var(--admin-row-hover)] text-[var(--admin-text)]")}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative w-full lg:max-w-[240px]">
            <FontAwesomeIcon icon={faMagnifyingGlass} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--admin-muted)]" />
            <input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              aria-label="Search payments"
              placeholder="Payment ID, order, name, email or phone…"
              className="admin-control h-10 w-full pl-9 pr-3 text-[13px]"
            />
          </div>

          <div className="grid flex-1 grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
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
            <select
              value={method}
              onChange={(event) => updateParams({ method: event.target.value, page: null })}
              aria-label="Filter by method"
              className="admin-control h-10 w-full text-[13px]"
            >
              {METHODS.map((option) => (
                <option key={option} value={option}>
                  {option === "All" ? "All methods" : option}
                </option>
              ))}
            </select>
            <div className="flex gap-2">
              <input
                type="number"
                min="0"
                step="0.01"
                value={minAmount}
                onChange={(event) => updateParams({ min: event.target.value, page: null })}
                aria-label="Minimum amount"
                placeholder="Min ₹"
                className="admin-control h-10 w-full px-3 text-[13px]"
              />
              <input
                type="number"
                min="0"
                step="0.01"
                value={maxAmount}
                onChange={(event) => updateParams({ max: event.target.value, page: null })}
                aria-label="Maximum amount"
                placeholder="Max ₹"
                className="admin-control h-10 w-full px-3 text-[13px]"
              />
            </div>
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-[10px] px-3 text-[12.5px] font-medium text-[#8A5A00] transition-colors hover:bg-[#FBF6EA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
            >
              <FontAwesomeIcon icon={faRotateLeft} aria-hidden="true" className="h-3.5 w-3.5" />
              Clear all
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="overflow-hidden rounded-xl border border-[var(--admin-border)]">
          <div className="divide-y divide-[#F2EEE6]">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="flex items-center gap-4 px-4 py-4">
                <div className="h-4 w-28 animate-pulse rounded bg-[var(--admin-row-hover)]" />
                <div className="h-4 w-20 animate-pulse rounded bg-[var(--admin-row-hover)]" />
                <div className="h-4 w-32 animate-pulse rounded bg-[var(--admin-row-hover)]" />
                <div className="ml-auto h-4 w-16 animate-pulse rounded bg-[var(--admin-row-hover)]" />
                <div className="h-5 w-16 animate-pulse rounded-full bg-[var(--admin-row-hover)]" />
              </div>
            ))}
          </div>
        </div>
      ) : error ? (
        <div className="flex min-h-[260px] flex-col items-center justify-center rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-card)] px-6 py-12 text-center">
          <p className="text-[14px] font-medium text-[var(--admin-text)]">Could not load payments</p>
          <p className="mt-1 text-[12.5px] text-[var(--admin-muted)]">{error}</p>
          <button
            type="button"
            onClick={() => setReloadKey((value) => value + 1)}
            className="mt-4 inline-flex h-9 items-center rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-card)] px-3.5 text-[12.5px] font-medium text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
          >
            Retry
          </button>
        </div>
      ) : payments.length === 0 ? (
        <div className="flex min-h-[260px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--admin-border)] bg-[var(--admin-card)] px-6 py-12 text-center">
          <p className="text-[14px] font-medium text-[var(--admin-text)]">No payments match your filters</p>
          <p className="mt-1 text-[12.5px] text-[var(--admin-muted)]">Try a different search or clear all filters.</p>
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 inline-flex h-9 items-center rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-card)] px-3.5 text-[12.5px] font-medium text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
            >
              Clear all
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="overflow-x-auto rounded-xl border border-[var(--admin-border)]">
            <table className="w-full min-w-[860px] border-collapse text-left">
              <thead className="bg-[var(--admin-table-header)]">
                <tr className="text-[10.5px] font-semibold uppercase tracking-[0.09em] text-[var(--admin-muted)]">
                  <th scope="col" className="px-4 py-3">Payment ID</th>
                  <th scope="col" className="px-4 py-3">Order number</th>
                  <th scope="col" className="px-4 py-3">Customer</th>
                  <th scope="col" className="px-4 py-3">
                    <button type="button" onClick={() => handleSort("date")} className="inline-flex items-center gap-1.5 rounded-sm uppercase tracking-[0.09em] transition-colors hover:text-[var(--admin-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]">
                      Date & time {sort === "date" ? (dir === "asc" ? "↑" : "↓") : ""}
                    </button>
                  </th>
                  <th scope="col" className="px-4 py-3">Method</th>
                  <th scope="col" className="px-4 py-3 text-right">
                    <button type="button" onClick={() => handleSort("amount")} className="inline-flex items-center gap-1.5 rounded-sm uppercase tracking-[0.09em] transition-colors hover:text-[var(--admin-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]">
                      Amount {sort === "amount" ? (dir === "asc" ? "↑" : "↓") : ""}
                    </button>
                  </th>
                  <th scope="col" className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2EEE6]">
                {payments.map((payment) => (
                  <tr
                    key={payment.id}
                    className="cursor-pointer text-[13px] text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)]"
                    onClick={() => {
                      setSelected(payment);
                      setDrawerOpen(true);
                    }}
                  >
                    <td className="whitespace-nowrap px-4 py-3.5 font-mono text-[12px] text-[var(--admin-text)]">{payment.paymentId}</td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-semibold text-[var(--admin-text)]">{payment.orderNumber}</td>
                    <td className="px-4 py-3.5">
                      <span className="block font-medium text-[var(--admin-text)]">{payment.customerName}</span>
                      <span className="mt-0.5 block text-[11.5px] text-[var(--admin-muted)]">{payment.customerEmail}</span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-[12.5px] text-[var(--admin-text)]">{formatDateTime(payment.createdAt)}</td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-[12.5px] text-[var(--admin-text)]">{payment.method}</td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right font-semibold tabular-nums text-[var(--admin-text)]">{formatINR(payment.amount)}</td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <PaymentStatusBadge status={payment.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex flex-col items-center justify-between gap-3 sm:flex-row">
            <p className="text-[12.5px] text-[var(--admin-muted)]">
              Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, total)} of {total} payments
            </p>
            <nav aria-label="Payments pagination" className="flex items-center gap-1">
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

      {drawerOpen && selected && (
        <PaymentDrawer
          payment={selected}
          onClose={() => {
            setDrawerOpen(false);
            setSelected(null);
          }}
          onRefunded={handleRefunded}
        />
      )}
    </div>
  );
}

export default function PaymentsPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-[var(--admin-row-hover)]" />}>
      <PaymentsContent />
    </Suspense>
  );
}
