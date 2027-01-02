"use client";


import { faDownload, faFilter, faEnvelope, faPhone, faRotateLeft, faMagnifyingGlass } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { getEnquiries, getEnquiryStats, deleteEnquiry } from "@/lib/admin/enquiries/enquiries-service";
import type { Enquiry, EnquiryFilters, EnquiryStatus } from "@/lib/admin/enquiries/types";
import { EnquiryDrawer } from "@/components/admin/enquiries/enquiry-drawer";
import { formatDateTime } from "@/lib/admin/format";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 10;
const STATUSES: (EnquiryStatus | "All")[] = ["All", "New", "Replied", "Closed"];

function StatusBadge({ status }: { status: EnquiryStatus }) {
  const styles: Record<EnquiryStatus, string> = {
    New: "bg-[#FDF3DC] text-[#7A5000]",
    Replied: "bg-[#EAF2F8] text-[#27557A]",
    Closed: "bg-[var(--admin-row-hover)] text-[#564E43]",
  };
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-[3px] text-[11.5px] font-medium", styles[status])}>
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}

function SkeletonRows() {
  return (
    <div className="overflow-hidden rounded-xl border border-[var(--admin-border)]">
      <div className="divide-y divide-[#F2EEE6]">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="flex items-center gap-4 px-4 py-4">
            <div className="h-4 w-40 animate-pulse rounded bg-[var(--admin-row-hover)]" />
            <div className="h-4 w-28 animate-pulse rounded bg-[var(--admin-row-hover)]" />
            <div className="ml-auto h-4 w-20 animate-pulse rounded bg-[var(--admin-row-hover)]" />
          </div>
        ))}
      </div>
    </div>
  );
}

function EnquiriesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const tab = (searchParams.get("tab") ?? "wholesale") as "wholesale" | "contact";
  const q = searchParams.get("q") ?? "";
  const status = (searchParams.get("status") ?? "All") as EnquiryFilters["status"];
  const from = searchParams.get("from") ?? "";
  const to = searchParams.get("to") ?? "";
  const city = searchParams.get("city") ?? "";
  const page = Number(searchParams.get("page") ?? "1") || 1;

  const [searchInput, setSearchInput] = useState(q);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [allEnquiries, setAllEnquiries] = useState<Enquiry[]>([]);
  const [stats, setStats] = useState({ newCount: 0, repliedCount: 0, closedCount: 0, thisMonthCount: 0 });

  const [selected, setSelected] = useState<Enquiry | null>(null);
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
        router.replace(`/admin/enquiries?${next.toString()}`, { scroll: false });
      }
    }, 350);
    return () => window.clearTimeout(handle);
  }, [searchInput, q, router, searchParams]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    getEnquiries({ type: tab, search: q, status, from, to, city, page, pageSize: PAGE_SIZE })
      .then((result) => {
        if (!active) return;
        setEnquiries(result.enquiries);
        setTotal(result.total);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Could not load enquiries.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [searchParams.toString(), reloadKey, tab, q, status, from, to, city, page]);

  useEffect(() => {
    let active = true;
    Promise.all([getEnquiries({ pageSize: 1000 }), getEnquiryStats()])
      .then(([result, statsResult]) => {
        if (!active) return;
        setAllEnquiries(result.enquiries);
        setStats(statsResult);
      })
      .catch(() => {
        if (active) setAllEnquiries([]);
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const wholesaleNew = allEnquiries.filter((enquiry) => enquiry.type === "wholesale" && enquiry.status === "New").length;
  const contactNew = allEnquiries.filter((enquiry) => enquiry.type === "contact" && enquiry.status === "New").length;

  const cities = Array.from(
    new Set(allEnquiries.filter((enquiry) => enquiry.type === "wholesale").map((enquiry) => (enquiry as { city: string }).city)),
  ).sort();

  const updateParams = useCallback(
    (updates: Record<string, string | null>) => {
      const next = new URLSearchParams(searchParams.toString());
      Object.entries(updates).forEach(([key, value]) => {
        if (value === null || value === "" || value === "All") next.delete(key);
        else next.set(key, value);
      });
      if (!("page" in updates)) next.delete("page");
      router.replace(`/admin/enquiries?${next.toString()}`, { scroll: false });
    },
    [router, searchParams],
  );

  const clearFilters = useCallback(() => {
    const next = new URLSearchParams();
    next.set("tab", tab);
    router.replace(`/admin/enquiries?${next.toString()}`, { scroll: false });
    setSearchInput("");
  }, [router, tab]);

  const hasFilters = q.trim().length > 0 || status !== "All" || from !== "" || to !== "" || city !== "";

  function handleChanged(updated: Enquiry) {
    setEnquiries((current) => current.map((enquiry) => (enquiry.id === updated.id ? updated : enquiry)));
    setAllEnquiries((current) => current.map((enquiry) => (enquiry.id === updated.id ? updated : enquiry)));
    if (selected?.id === updated.id) setSelected(updated);
  }

  async function handleDeleted(id: string) {
    try {
      await deleteEnquiry(id);
      setEnquiries((current) => current.filter((enquiry) => enquiry.id !== id));
      setAllEnquiries((current) => current.filter((enquiry) => enquiry.id !== id));
      setDrawerOpen(false);
      setSelected(null);
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error(err);
    }
  }

  async function handleExport() {
    const result = await getEnquiries({ type: tab, search: q, status, from, to, city, page: 1, pageSize: 1000 });
    const isWholesale = tab === "wholesale";
    const header = isWholesale
      ? ["Business", "Contact person", "Phone", "Email", "City", "Expected quantity", "Date", "Status"]
      : ["Name", "Email", "Phone", "Subject", "Date", "Status"];
    const lines = result.enquiries.map((enquiry) => {
      const values = isWholesale
        ? [
            (enquiry as { businessName: string }).businessName,
            (enquiry as { contactPerson: string }).contactPerson,
            (enquiry as { phone: string }).phone,
            (enquiry as { email: string }).email,
            (enquiry as { city: string }).city,
            (enquiry as { expectedQuantity: string }).expectedQuantity,
            new Date(enquiry.createdAt).toISOString(),
            enquiry.status,
          ]
        : [
            (enquiry as { name: string }).name,
            (enquiry as { email: string }).email,
            (enquiry as { phone?: string }).phone ?? "",
            (enquiry as { subject: string }).subject,
            new Date(enquiry.createdAt).toISOString(),
            enquiry.status,
          ];
      return values.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(",");
    });
    const csv = [header.join(","), ...lines].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${tab}-enquiries.csv`;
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
            Enquiries
          </h1>
          <p className="mt-1.5 text-[13.5px] leading-[1.55] text-[var(--admin-muted)]">
            Wholesale and contact enquiries from the website.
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
          { label: "New", value: stats.newCount },
          { label: "Replied", value: stats.repliedCount },
          { label: "Closed", value: stats.closedCount },
          { label: "This month", value: stats.thisMonthCount },
        ].map((card) => (
          <div key={card.label} className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-card)] p-4 shadow-[0_1px_2px_rgba(23,18,10,0.04)]">
            <p className="text-[11.5px] font-medium text-[var(--admin-muted)]">{card.label}</p>
            <p className="mt-2 text-[22px] font-semibold leading-none tracking-[-0.02em] text-[var(--admin-text)]">{card.value}</p>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-card)] p-4 shadow-[0_1px_2px_rgba(23,18,10,0.04)] sm:p-5">
        <div className="flex flex-wrap items-center gap-2 border-b border-[var(--admin-border)] pb-3">
          {[
            { key: "wholesale", label: "Wholesale", count: wholesaleNew },
            { key: "contact", label: "Contact", count: contactNew },
          ].map((item) => {
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => updateParams({ tab: item.key, page: null, city: null })}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12.5px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]",
                  active ? "bg-[#1F1A14] text-[#FBF3E4]" : "text-[var(--admin-muted)] hover:bg-[var(--admin-row-hover)] hover:text-[var(--admin-text)]",
                )}
              >
                {item.label}
                <span className={cn("rounded-full px-1.5 py-0.5 text-[10.5px]", active ? "bg-[var(--admin-card)]/15 text-[#FBF3E4]" : "bg-[var(--admin-row-hover)] text-[var(--admin-text)]")}>
                  {item.count} new
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative w-full lg:max-w-[260px]">
            <FontAwesomeIcon icon={faMagnifyingGlass} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--admin-muted)]" />
            <input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              aria-label="Search enquiries"
              placeholder="Business, name, email, phone, city or subject…"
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
              {STATUSES.map((option) => (
                <option key={option} value={option}>
                  {option === "All" ? "All statuses" : option}
                </option>
              ))}
            </select>

            {tab === "wholesale" && (
              <select
                value={city}
                onChange={(event) => updateParams({ city: event.target.value, page: null })}
                aria-label="Filter by city"
                className="admin-control h-10 text-[13px]"
              >
                <option value="">All cities</option>
                {cities.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            )}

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
          <p className="text-[14px] font-medium text-[var(--admin-text)]">Could not load enquiries</p>
          <p className="mt-1 text-[12.5px] text-[var(--admin-muted)]">{error}</p>
          <button
            type="button"
            onClick={() => setReloadKey((value) => value + 1)}
            className="mt-4 inline-flex h-9 items-center rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-card)] px-3.5 text-[12.5px] font-medium text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
          >
            Retry
          </button>
        </div>
      ) : enquiries.length === 0 ? (
        <div className="flex min-h-[260px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--admin-border)] bg-[var(--admin-card)] px-6 py-12 text-center">
          <FontAwesomeIcon icon={faEnvelope} aria-hidden="true" className="h-8 w-8 text-[var(--admin-muted)]" />
          <p className="mt-3 text-[14px] font-medium text-[var(--admin-text)]">No enquiries match your filters</p>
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
            <table className="w-full min-w-[760px] border-collapse text-left">
              <thead className="bg-[var(--admin-table-header)]">
                <tr className="text-[10.5px] font-semibold uppercase tracking-[0.09em] text-[var(--admin-muted)]">
                  {tab === "wholesale" ? (
                    <>
                      <th scope="col" className="px-4 py-3">Business name</th>
                      <th scope="col" className="px-4 py-3">Contact person</th>
                      <th scope="col" className="px-4 py-3">Phone</th>
                      <th scope="col" className="px-4 py-3">City</th>
                      <th scope="col" className="px-4 py-3">Expected quantity</th>
                    </>
                  ) : (
                    <>
                      <th scope="col" className="px-4 py-3">Name</th>
                      <th scope="col" className="px-4 py-3">Email</th>
                      <th scope="col" className="px-4 py-3">Subject</th>
                    </>
                  )}
                  <th scope="col" className="px-4 py-3">Date</th>
                  <th scope="col" className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2EEE6]">
                {enquiries.map((enquiry) => {
                  const isNew = enquiry.status === "New";
                  return (
                    <tr
                      key={enquiry.id}
                      className={cn("cursor-pointer text-[13px] transition-colors hover:bg-[var(--admin-row-hover)]", isNew ? "font-semibold text-[var(--admin-text)]" : "text-[var(--admin-text)]")}
                      onClick={() => {
                        setSelected(enquiry);
                        setDrawerOpen(true);
                      }}
                    >
                      {tab === "wholesale" ? (
                        <>
                          <td className="px-4 py-3.5">
                            <span className="block">{(enquiry as { businessName: string }).businessName}</span>
                            {isNew && <span className="mt-1 inline-block rounded-full bg-[#FDF3DC] px-2 py-[2px] text-[10px] font-semibold text-[#7A5000]">New</span>}
                          </td>
                          <td className="px-4 py-3.5">{(enquiry as { contactPerson: string }).contactPerson}</td>
                          <td className="whitespace-nowrap px-4 py-3.5">{(enquiry as { phone: string }).phone}</td>
                          <td className="px-4 py-3.5">{(enquiry as { city: string }).city}</td>
                          <td className="px-4 py-3.5">{(enquiry as { expectedQuantity: string }).expectedQuantity}</td>
                        </>
                      ) : (
                        <>
                          <td className="px-4 py-3.5">
                            <span className="block">{(enquiry as { name: string }).name}</span>
                            {isNew && <span className="mt-1 inline-block rounded-full bg-[#FDF3DC] px-2 py-[2px] text-[10px] font-semibold text-[#7A5000]">New</span>}
                          </td>
                          <td className="px-4 py-3.5">{(enquiry as { email: string }).email}</td>
                          <td className="px-4 py-3.5">{(enquiry as { subject: string }).subject}</td>
                        </>
                      )}
                      <td className="whitespace-nowrap px-4 py-3.5 text-[12.5px] text-[var(--admin-text)]">{formatDateTime(enquiry.createdAt)}</td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <StatusBadge status={enquiry.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex flex-col items-center justify-between gap-3 sm:flex-row">
            <p className="text-[12.5px] text-[var(--admin-muted)]">
              Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, total)} of {total} enquiries
            </p>
            <nav aria-label="Enquiries pagination" className="flex items-center gap-1">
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
        <EnquiryDrawer
          enquiry={selected}
          onClose={() => {
            setDrawerOpen(false);
            setSelected(null);
          }}
          onChanged={handleChanged}
          onDeleted={handleDeleted}
        />
      )}
    </div>
  );
}

export default function EnquiriesPage() {
  return (
    <Suspense fallback={<SkeletonRows />}>
      <EnquiriesContent />
    </Suspense>
  );
}
