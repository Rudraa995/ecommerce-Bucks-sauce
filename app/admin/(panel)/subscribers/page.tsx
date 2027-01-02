"use client";


import { faDownload, faFilter, faRotateLeft, faMagnifyingGlass } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { getSubscribers, getSubscriberStats, updateSubscriberStatus, deleteSubscriber } from "@/lib/admin/subscribers/subscribers-service";
import type { Subscriber, SubscriberFilters } from "@/lib/admin/subscribers/types";
import { SubscribersTable } from "@/components/admin/subscribers/subscribers-table";
import { useToast } from "@/components/admin/orders/toast-provider";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 10;

function SkeletonRows() {
  return (
    <div className="overflow-hidden rounded-xl border border-[var(--admin-border)]">
      <div className="divide-y divide-[#F2EEE6]">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="flex items-center gap-4 px-4 py-4">
            <div className="h-4 w-48 animate-pulse rounded bg-[var(--admin-row-hover)]" />
            <div className="h-4 w-28 animate-pulse rounded bg-[var(--admin-row-hover)]" />
            <div className="ml-auto h-4 w-16 animate-pulse rounded bg-[var(--admin-row-hover)]" />
          </div>
        ))}
      </div>
    </div>
  );
}

function SubscribersContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const q = searchParams.get("q") ?? "";
  const status = (searchParams.get("status") ?? "All") as SubscriberFilters["status"];
  const from = searchParams.get("from") ?? "";
  const to = searchParams.get("to") ?? "";
  const page = Number(searchParams.get("page") ?? "1") || 1;

  const [searchInput, setSearchInput] = useState(q);
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [stats, setStats] = useState({ total: 0, active: 0, unsubscribed: 0, newThisMonth: 0 });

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
        router.replace(`/admin/subscribers?${next.toString()}`, { scroll: false });
      }
    }, 350);
    return () => window.clearTimeout(handle);
  }, [searchInput, q, router, searchParams]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    import("@/lib/admin/subscribers/subscribers-service").then(({ getSubscribers }) =>
      getSubscribers({ search: q, status, from, to, page, pageSize: PAGE_SIZE }),
    )
      .then((result) => {
        if (!active) return;
        setSubscribers(result.subscribers);
        setTotal(result.total);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Could not load subscribers.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [searchParams.toString(), reloadKey, q, status, from, to, page]);

  useEffect(() => {
    let active = true;
    import("@/lib/admin/subscribers/subscribers-service").then(({ getSubscriberStats }) => getSubscriberStats())
      .then((result) => {
        if (active) setStats(result);
      })
      .catch(() => {
        if (active) setStats({ total: 0, active: 0, unsubscribed: 0, newThisMonth: 0 });
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const updateParams = useCallback(
    (updates: Record<string, string | null>) => {
      const next = new URLSearchParams(searchParams.toString());
      Object.entries(updates).forEach(([key, value]) => {
        if (value === null || value === "" || value === "All") next.delete(key);
        else next.set(key, value);
      });
      if (!("page" in updates)) next.delete("page");
      router.replace(`/admin/subscribers?${next.toString()}`, { scroll: false });
    },
    [router, searchParams],
  );

  const clearFilters = useCallback(() => {
    router.replace("/admin/subscribers", { scroll: false });
    setSearchInput("");
  }, [router]);

  const hasFilters = q.trim().length > 0 || status !== "All" || from !== "" || to !== "";

  async function handleUnsubscribe(subscriber: Subscriber) {
    try {
      const { updateSubscriberStatus } = await import("@/lib/admin/subscribers/subscribers-service");
      const updated = await updateSubscriberStatus(subscriber.id, "Unsubscribed");
      setSubscribers((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      toast("Subscriber unsubscribed");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not update subscriber", "error");
    }
  }

  async function handleDelete(subscriber: Subscriber) {
    if (!window.confirm(`Delete ${subscriber.email}? This cannot be undone.`)) return;
    try {
      const { deleteSubscriber } = await import("@/lib/admin/subscribers/subscribers-service");
      await deleteSubscriber(subscriber.id);
      setSubscribers((current) => current.filter((item) => item.id !== subscriber.id));
      toast("Subscriber deleted");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not delete subscriber", "error");
    }
  }

  function handleCopy(email: string) {
    navigator.clipboard.writeText(email).then(() => toast("Email copied", "info")).catch(() => toast("Could not copy", "error"));
  }

  async function handleExport() {
    const { getSubscribers } = await import("@/lib/admin/subscribers/subscribers-service");
    const result = await getSubscribers({ search: q, status, from, to, page: 1, pageSize: 1000 });
    const header = ["Email", "Signup date", "Source", "Status"];
    const lines = result.subscribers.map((subscriber) =>
      [subscriber.email, new Date(subscriber.signupDate).toISOString(), subscriber.source, subscriber.status]
        .map((value) => `"${String(value).replace(/"/g, '""')}"`)
        .join(","),
    );
    const csv = [header.join(","), ...lines].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "subscribers.csv";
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
            Subscribers
          </h1>
          <p className="mt-1.5 text-[13.5px] leading-[1.55] text-[var(--admin-muted)]">
            Newsletter subscribers from the storefront.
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

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Total", value: stats.total },
          { label: "Active", value: stats.active },
          { label: "Unsubscribed", value: stats.unsubscribed },
          { label: "New this month", value: stats.newThisMonth },
        ].map((card) => (
          <div key={card.label} className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-card)] p-4 shadow-[0_1px_2px_rgba(23,18,10,0.04)]">
            <p className="text-[11.5px] font-medium text-[var(--admin-muted)]">{card.label}</p>
            <p className="mt-2 text-[22px] font-semibold leading-none tracking-[-0.02em] text-[var(--admin-text)]">{card.value}</p>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-card)] p-4 shadow-[0_1px_2px_rgba(23,18,10,0.04)] sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative w-full lg:max-w-[260px]">
            <FontAwesomeIcon icon={faMagnifyingGlass} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--admin-muted)]" />
            <input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              aria-label="Search subscribers"
              placeholder="Email…"
              className="admin-control h-10 w-full pl-9 pr-3 text-[13px]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={status}
              onChange={(event) => updateParams({ status: event.target.value, page: null })}
              aria-label="Filter by status"
              className="admin-control h-10 text-[13px]"
            >
              <option value="All">All statuses</option>
              <option value="Active">Active</option>
              <option value="Unsubscribed">Unsubscribed</option>
            </select>
            <input
              type="date"
              value={from}
              onChange={(event) => updateParams({ from: event.target.value, page: null })}
              aria-label="From date"
              className="admin-control h-10 text-[13px]"
            />
            <input
              type="date"
              value={to}
              onChange={(event) => updateParams({ to: event.target.value, page: null })}
              aria-label="To date"
              className="admin-control h-10 text-[13px]"
            />

            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex h-10 items-center gap-1.5 rounded-[10px] px-3 text-[12.5px] font-medium text-[#8A5A00] transition-colors hover:bg-[#FBF6EA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
              >
                <FontAwesomeIcon icon={faRotateLeft} aria-hidden="true" className="h-3.5 w-3.5" />
                Clear all
              </button>
            )}
          </div>
        </div>
      </div>

      {loading ? (
        <SkeletonRows />
      ) : error ? (
        <div className="flex min-h-[260px] flex-col items-center justify-center rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-card)] px-6 py-12 text-center">
          <p className="text-[14px] font-medium text-[var(--admin-text)]">Could not load subscribers</p>
          <p className="mt-1 text-[12.5px] text-[var(--admin-muted)]">{error}</p>
          <button
            type="button"
            onClick={() => setReloadKey((value) => value + 1)}
            className="mt-4 inline-flex h-9 items-center rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-card)] px-3.5 text-[12.5px] font-medium text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
          >
            Retry
          </button>
        </div>
      ) : subscribers.length === 0 ? (
        <div className="flex min-h-[260px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--admin-border)] bg-[var(--admin-card)] px-6 py-12 text-center">
          <p className="text-[14px] font-medium text-[var(--admin-text)]">No subscribers match your filters</p>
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
          <SubscribersTable
            subscribers={subscribers}
            onUnsubscribe={handleUnsubscribe}
            onDelete={handleDelete}
            onCopy={handleCopy}
          />
          <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
            <p className="text-[12.5px] text-[var(--admin-muted)]">
              Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, total)} of {total} subscribers
            </p>
            <nav aria-label="Subscribers pagination" className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => updateParams({ page: String(Math.max(1, page - 1)) })}
                disabled={page <= 1}
                aria-label="Previous page"
                className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[var(--admin-border)] bg-[var(--admin-card)] text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018] disabled:cursor-not-allowed disabled:opacity-40"
              >
                ‹
              </button>
              {Array.from({ length: Math.max(1, Math.ceil(total / PAGE_SIZE)) }, (_, index) => index + 1).map((pageNumber) => (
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
                onClick={() => updateParams({ page: String(Math.min(Math.max(1, Math.ceil(total / PAGE_SIZE)), page + 1)) })}
                disabled={page >= Math.max(1, Math.ceil(total / PAGE_SIZE))}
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

export default function SubscribersPage() {
  return (
    <Suspense fallback={<SkeletonRows />}>
      <SubscribersContent />
    </Suspense>
  );
}
