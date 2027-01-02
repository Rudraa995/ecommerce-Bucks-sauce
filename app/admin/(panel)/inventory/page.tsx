"use client";


import { faTriangleExclamation, faDownload, faPlus, faMagnifyingGlass } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import { useCallback, useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { useToast } from "@/components/admin/orders/toast-provider";
import {
  getInventory,
  addStock,
  adjustStock,
  updateLowStockLimit,
  getStockHistory,
  getBatches,
} from "@/lib/admin/inventory/inventory-service";
import type {
  InventoryFilters,
  InventoryItem,
  StockBatch,
  StockHistoryEntry,
  StockHistoryFilters,
} from "@/lib/admin/inventory/types";

type Tab = "stock" | "history" | "batches";

const STATUS_LABEL: Record<InventoryItem["status"], string> = {
  out: "Out of stock",
  low: "Low stock",
  in: "In stock",
};

const STATUS_CLASS: Record<InventoryItem["status"], string> = {
  out: "bg-[#FBE9E7] text-[#A63A2F]",
  low: "bg-[#FBF3E0] text-[#8A5A00]",
  in: "bg-[#EAF4EC] text-[var(--admin-green)]",
};

function formatINR(n: number) {
  return "₹" + n.toLocaleString("en-IN");
}

function SkeletonRows() {
  return (
    <div className="overflow-hidden rounded-xl border border-[var(--admin-border)]">
      <div className="divide-y divide-[#F2EEE6]">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 px-4 py-4">
            <div className="h-10 w-10 animate-pulse rounded-[10px] bg-[var(--admin-row-hover)]" />
            <div className="h-4 w-40 animate-pulse rounded bg-[var(--admin-row-hover)]" />
            <div className="ml-auto h-4 w-16 animate-pulse rounded bg-[var(--admin-row-hover)]" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AdminInventoryPage() {
  const { toast } = useToast();
  const [tab, setTab] = useState<Tab>("stock");

  // Stock tab state
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<InventoryFilters["status"]>("All");
  const [sortKey, setSortKey] = useState<"name" | "onHand" | "available">("name");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  // modal state
  const [addOpen, setAddOpen] = useState(false);
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [limitOpen, setLimitOpen] = useState(false);
  const [selected, setSelected] = useState<InventoryItem | null>(null);

  // add stock form
  const [addForm, setAddForm] = useState({
    productId: "",
    quantity: "",
    batchNumber: "",
    manufactureDate: "",
    expiryDate: "",
    supplier: "",
    costPerBottle: "",
  });

  // adjust form
  const [adjustForm, setAdjustForm] = useState({
    batchId: "",
    quantity: "",
    direction: "remove" as "add" | "remove",
    reason: "damaged" as "damaged" | "expired" | "sample" | "count correction",
    note: "",
  });

  // limit form
  const [limitValue, setLimitValue] = useState("");

  // history
  const [historyFilters, setHistoryFilters] = useState<StockHistoryFilters>({ type: "All" });
  const [history, setHistory] = useState<StockHistoryEntry[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  // batches
  const [batches, setBatches] = useState<StockBatch[]>([]);
  const [batchFilter, setBatchFilter] = useState<"all" | "expired" | "30" | "60" | "90">("all");
  const [batchesLoading, setBatchesLoading] = useState(false);

  const loadInventory = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getInventory({ search, status: statusFilter });
      setItems(result);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not load inventory", "error");
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, toast]);

  useEffect(() => {
    loadInventory();
  }, [loadInventory, reloadKey]);

  useEffect(() => {
    if (tab === "history") {
      setHistoryLoading(true);
      getStockHistory(historyFilters)
        .then(setHistory)
        .catch((e) => toast(e instanceof Error ? e.message : "Could not load history", "error"))
        .finally(() => setHistoryLoading(false));
    }
  }, [tab, historyFilters, toast, reloadKey]);

  useEffect(() => {
    if (tab === "batches") {
      setBatchesLoading(true);
      const filters: any = {};
      if (batchFilter === "expired") filters.expired = true;
      if (batchFilter === "30") filters.expiringInDays = 30;
      if (batchFilter === "60") filters.expiringInDays = 60;
      if (batchFilter === "90") filters.expiringInDays = 90;
      getBatches(filters)
        .then(setBatches)
        .catch((e) => toast(e instanceof Error ? e.message : "Could not load batches", "error"))
        .finally(() => setBatchesLoading(false));
    }
  }, [tab, batchFilter, toast, reloadKey]);

  const sortedItems = useMemo(() => {
    const arr = [...items];
    arr.sort((a, b) => {
      let cmp = 0;
      if (sortKey === "name") cmp = a.name.localeCompare(b.name);
      else if (sortKey === "onHand") cmp = a.onHand - b.onHand;
      else cmp = a.available - b.available;
      return sortDir === "asc" ? cmp : -cmp;
    });
    return arr;
  }, [items, sortKey, sortDir]);

  const summary = useMemo(() => {
    const totalSkus = items.length;
    const totalUnits = items.reduce((s, i) => s + i.onHand, 0);
    const lowCount = items.filter((i) => i.status === "low").length;
    const outCount = items.filter((i) => i.status === "out").length;
    const stockValue = items.reduce((s, i) => s + i.onHand * i.costPrice, 0);
    return { totalSkus, totalUnits, lowCount, outCount, stockValue };
  }, [items]);

  function toggleSort(key: "name" | "onHand" | "available") {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortKey(key);
      setSortDir("asc");
    }
  }

  function exportCsv() {
    const header = ["Name", "SKU", "Bottle Size", "On Hand", "Reserved", "Available", "Low Limit", "Status", "Last Updated"];
    const rows = sortedItems.map((i) => [
      i.name, i.sku, i.bottleSize, i.onHand, i.reserved, i.available, i.lowStockLimit, STATUS_LABEL[i.status], i.lastUpdated,
    ]);
    const csv = [header, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "inventory.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleAddStock() {
    try {
      const qty = Number(addForm.quantity);
      const cost = Number(addForm.costPerBottle);
      await addStock({
        productId: addForm.productId,
        quantity: qty,
        batchNumber: addForm.batchNumber,
        manufactureDate: addForm.manufactureDate,
        expiryDate: addForm.expiryDate,
        supplier: addForm.supplier,
        costPerBottle: cost,
      });
      toast("Stock added");
      setAddOpen(false);
      setAddForm({ productId: "", quantity: "", batchNumber: "", manufactureDate: "", expiryDate: "", supplier: "", costPerBottle: "" });
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not add stock", "error");
    }
  }

  async function handleAdjustStock() {
    if (!selected) return;
    try {
      const qty = Number(adjustForm.quantity);
      await adjustStock({
        productId: selected.productId,
        batchId: adjustForm.batchId,
        quantity: qty,
        direction: adjustForm.direction,
        reason: adjustForm.reason,
        note: adjustForm.note,
      });
      toast("Stock adjusted");
      setAdjustOpen(false);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not adjust stock", "error");
    }
  }

  async function handleUpdateLimit() {
    if (!selected) return;
    try {
      await updateLowStockLimit({ productId: selected.productId, lowStockLimit: Number(limitValue) });
      toast("Low-stock limit updated");
      setLimitOpen(false);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not update limit", "error");
    }
  }

  const newQtyPreview = useMemo(() => {
    if (!selected) return null;
    const item = items.find((i) => i.productId === selected.productId);
    if (!item) return null;
    const qty = Number(addForm.quantity || adjustForm.quantity || 0);
    if (addOpen) return item.onHand + (Number.isFinite(qty) ? qty : 0);
    if (adjustOpen) {
      const delta = adjustForm.direction === "add" ? qty : -qty;
      return item.onHand + (Number.isFinite(qty) ? delta : 0);
    }
    return null;
  }, [selected, items, addForm.quantity, adjustForm.quantity, adjustForm.direction, addOpen, adjustOpen]);

  const adjustBatches = useMemo(() => {
    if (!selected) return [];
    return batches.filter((b) => b.productId === selected.productId);
  }, [selected, batches]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.025em] text-[var(--admin-text)] sm:text-[27px]">
            Inventory
          </h1>
          <p className="mt-1.5 text-[13.5px] leading-[1.55] text-[var(--admin-muted)]">
            Monitor stock levels, batches and stock movements.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setAddForm({ productId: items[0]?.productId ?? "", quantity: "", batchNumber: "", manufactureDate: "", expiryDate: "", supplier: "", costPerBottle: "" });
            setAddOpen(true);
          }}
          className="inline-flex h-9 items-center gap-1.5 rounded-[10px] bg-[var(--admin-green)] px-3.5 text-[12.5px] font-medium text-white transition-colors hover:bg-[#24552D]"
        >
          <FontAwesomeIcon icon={faPlus} aria-hidden="true" className="h-3.5 w-3.5" />
          Add stock
        </button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <SummaryCard label="Total SKUs" value={summary.totalSkus} />
        <SummaryCard label="Units on hand" value={summary.totalUnits} />
        <SummaryCard
          label="Low stock"
          value={summary.lowCount}
          tone="warn"
          onClick={() => setStatusFilter("low")}
        />
        <SummaryCard
          label="Out of stock"
          value={summary.outCount}
          tone="danger"
          onClick={() => setStatusFilter("out")}
        />
        <SummaryCard label="Stock value (cost)" value={formatINR(summary.stockValue)} />
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-[var(--admin-border)]">
        {(["stock", "history", "batches"] as Tab[]).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={cn(
              "px-4 py-2 text-[13px] font-medium capitalize transition-colors",
              tab === t ? "border-b-2 border-[var(--admin-green)] text-[var(--admin-green)]" : "text-[var(--admin-muted)] hover:text-[var(--admin-text)]",
            )}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "stock" && (
        <>
          <div className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-card)] p-4 shadow-[0_1px_2px_rgba(23,18,10,0.04)] sm:p-5">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
              <div className="relative w-full lg:max-w-[260px]">
                <FontAwesomeIcon icon={faMagnifyingGlass} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--admin-muted)]" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Name or SKU…"
                  className="admin-control h-10 w-full pl-9 pr-3 text-[13px]"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="admin-control h-10 text-[13px]"
              >
                <option value="All">All statuses</option>
                <option value="in">In stock</option>
                <option value="low">Low stock</option>
                <option value="out">Out of stock</option>
              </select>
              <button
                type="button"
                onClick={exportCsv}
                className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-card)] px-3 text-[12.5px] font-medium text-[var(--admin-text)] hover:bg-[var(--admin-row-hover)]"
              >
                <FontAwesomeIcon icon={faDownload} className="h-3.5 w-3.5" /> Export CSV
              </button>
            </div>
          </div>

          {loading ? (
            <SkeletonRows />
          ) : sortedItems.length === 0 ? (
            <div className="flex min-h-[200px] items-center justify-center rounded-2xl border border-dashed border-[var(--admin-border)] bg-[var(--admin-card)] text-[13px] text-[var(--admin-muted)]">
              No items match.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-card)]">
              <table className="w-full text-[12.5px]">
                <thead>
                  <tr className="border-b border-[var(--admin-border)] text-left text-[var(--admin-muted)]">
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">SKU</th>
                    <th className="px-4 py-3">Size</th>
                    <th className="cursor-pointer px-4 py-3" onClick={() => toggleSort("onHand")}>On hand</th>
                    <th className="px-4 py-3">Reserved</th>
                    <th className="cursor-pointer px-4 py-3" onClick={() => toggleSort("available")}>Available</th>
                    <th className="px-4 py-3">Limit</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Last updated</th>
                    <th className="px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2EEE6]">
                  {sortedItems.map((item) => (
                    <tr key={item.productId}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <img src={item.image} alt="" className="h-9 w-9 rounded-[8px] object-cover" />
                          <span className="font-medium text-[var(--admin-text)]">{item.name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-[var(--admin-text)]">{item.sku}</td>
                      <td className="px-4 py-3 text-[var(--admin-text)]">{item.bottleSize}</td>
                      <td className="px-4 py-3">{item.onHand}</td>
                      <td className="px-4 py-3">{item.reserved}</td>
                      <td className="px-4 py-3">{item.available}</td>
                      <td className="px-4 py-3">{item.lowStockLimit}</td>
                      <td className="px-4 py-3">
                        <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium", STATUS_CLASS[item.status])}>
                          {STATUS_LABEL[item.status]}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-[var(--admin-muted)]">{new Date(item.lastUpdated).toLocaleString()}</td>
                      <td className="px-4 py-3">
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setSelected(item);
                              setAdjustForm({ batchId: "", quantity: "", direction: "remove", reason: "damaged", note: "" });
                              setAdjustOpen(true);
                            }}
                            className="text-[12px] text-[var(--admin-green)] hover:underline"
                          >
                            Adjust
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSelected(item);
                              setLimitValue(String(item.lowStockLimit));
                              setLimitOpen(true);
                            }}
                            className="text-[12px] text-[var(--admin-green)] hover:underline"
                          >
                            Limit
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {tab === "history" && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <select
              value={historyFilters.productId ?? ""}
              onChange={(e) => setHistoryFilters((f) => ({ ...f, productId: e.target.value || undefined }))}
              className="admin-control h-10 text-[13px]"
            >
              <option value="">All products</option>
              {items.map((i) => (
                <option key={i.productId} value={i.productId}>{i.name}</option>
              ))}
            </select>
            <select
              value={historyFilters.type ?? "All"}
              onChange={(e) => setHistoryFilters((f) => ({ ...f, type: e.target.value as any }))}
              className="admin-control h-10 text-[13px]"
            >
              <option value="All">All types</option>
              <option value="restock">Restock</option>
              <option value="sale">Sale</option>
              <option value="return">Return</option>
              <option value="adjustment">Adjustment</option>
            </select>
            <input
              type="date"
              value={historyFilters.from ?? ""}
              onChange={(e) => setHistoryFilters((f) => ({ ...f, from: e.target.value || undefined }))}
              className="admin-control h-10 text-[13px]"
            />
            <input
              type="date"
              value={historyFilters.to ?? ""}
              onChange={(e) => setHistoryFilters((f) => ({ ...f, to: e.target.value || undefined }))}
              className="admin-control h-10 text-[13px]"
            />
          </div>
          {historyLoading ? (
            <SkeletonRows />
          ) : history.length === 0 ? (
            <div className="flex min-h-[200px] items-center justify-center rounded-2xl border border-dashed border-[var(--admin-border)] bg-[var(--admin-card)] text-[13px] text-[var(--admin-muted)]">
              No history entries.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-card)]">
              <table className="w-full text-[12.5px]">
                <thead>
                  <tr className="border-b border-[var(--admin-border)] text-left text-[var(--admin-muted)]">
                    <th className="px-4 py-3">Date/Time</th>
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">Batch</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Change</th>
                    <th className="px-4 py-3">Before</th>
                    <th className="px-4 py-3">After</th>
                    <th className="px-4 py-3">Reason</th>
                    <th className="px-4 py-3">Order</th>
                    <th className="px-4 py-3">Admin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2EEE6]">
                  {history.map((h) => (
                    <tr key={h.id}>
                      <td className="px-4 py-3 text-[var(--admin-muted)]">{new Date(h.createdAt).toLocaleString()}</td>
                      <td className="px-4 py-3 font-medium text-[var(--admin-text)]">{h.productName}</td>
                      <td className="px-4 py-3">{h.batchNumber ?? "—"}</td>
                      <td className="px-4 py-3 capitalize">{h.type}</td>
                      <td className={cn("px-4 py-3 font-medium", h.change >= 0 ? "text-[var(--admin-green)]" : "text-[#A63A2F]")}>
                        {h.change >= 0 ? "+" : ""}{h.change}
                      </td>
                      <td className="px-4 py-3">{h.stockBefore}</td>
                      <td className="px-4 py-3">{h.stockAfter}</td>
                      <td className="px-4 py-3">{h.reason}</td>
                      <td className="px-4 py-3">{h.orderNumber ?? "—"}</td>
                      <td className="px-4 py-3">{h.adminName}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === "batches" && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {(["all", "expired", "30", "60", "90"] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setBatchFilter(f)}
                className={cn(
                  "rounded-[10px] border px-3 py-1.5 text-[12.5px] font-medium",
                  batchFilter === f ? "border-[var(--admin-green)] bg-[#EAF4EC] text-[var(--admin-green)]" : "border-[var(--admin-border)] bg-[var(--admin-card)] text-[var(--admin-text)]",
                )}
              >
                {f === "all" ? "All" : f === "expired" ? "Expired" : `Expiring in ${f} days`}
              </button>
            ))}
          </div>
          {batchesLoading ? (
            <SkeletonRows />
          ) : batches.length === 0 ? (
            <div className="flex min-h-[200px] items-center justify-center rounded-2xl border border-dashed border-[var(--admin-border)] bg-[var(--admin-card)] text-[13px] text-[var(--admin-muted)]">
              No batches.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-card)]">
              <table className="w-full text-[12.5px]">
                <thead>
                  <tr className="border-b border-[var(--admin-border)] text-left text-[var(--admin-muted)]">
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">Batch</th>
                    <th className="px-4 py-3">Manufacture</th>
                    <th className="px-4 py-3">Expiry</th>
                    <th className="px-4 py-3">Remaining</th>
                    <th className="px-4 py-3">Cost/bottle</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2EEE6]">
                  {batches.map((b) => {
                    const expired = new Date(b.expiryDate) < new Date();
                    const soon = !expired && (new Date(b.expiryDate).getTime() - Date.now()) / (24 * 60 * 60 * 1000) <= 30;
                    return (
                      <tr key={b.id} className={expired ? "bg-[#FBE9E7]" : soon ? "bg-[#FBF3E0]" : ""}>
                        <td className="px-4 py-3 font-medium text-[var(--admin-text)]">{b.productName}</td>
                        <td className="px-4 py-3">{b.batchNumber}</td>
                        <td className="px-4 py-3">{b.manufactureDate}</td>
                        <td className="px-4 py-3">{b.expiryDate}</td>
                        <td className="px-4 py-3">{b.remaining}</td>
                        <td className="px-4 py-3">{formatINR(b.costPerBottle)}</td>
                        <td className="px-4 py-3">
                          {expired ? (
                            <span className="rounded-full bg-[#FBE9E7] px-2 py-0.5 text-[11px] font-medium text-[#A63A2F]">Expired</span>
                          ) : soon ? (
                            <span className="rounded-full bg-[#FBF3E0] px-2 py-0.5 text-[11px] font-medium text-[#8A5A00]">Expiring soon</span>
                          ) : (
                            <span className="rounded-full bg-[#EAF4EC] px-2 py-0.5 text-[11px] font-medium text-[var(--admin-green)]">OK</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Add stock modal */}
      {addOpen && (
        <Modal title="Add stock" onClose={() => setAddOpen(false)}>
          <div className="space-y-3">
            <select
              value={addForm.productId}
              onChange={(e) => setAddForm((f) => ({ ...f, productId: e.target.value }))}
              className="admin-control h-10 w-full text-[13px]"
            >
              {items.map((i) => (
                <option key={i.productId} value={i.productId}>{i.name}</option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              step={1}
              placeholder="Quantity"
              value={addForm.quantity}
              onChange={(e) => setAddForm((f) => ({ ...f, quantity: e.target.value }))}
              className="admin-control h-10 w-full text-[13px]"
            />
            <input
              placeholder="Batch number"
              value={addForm.batchNumber}
              onChange={(e) => setAddForm((f) => ({ ...f, batchNumber: e.target.value }))}
              className="admin-control h-10 w-full text-[13px]"
            />
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[11.5px] text-[var(--admin-muted)]">Manufacture date</label>
                <input
                  type="date"
                  value={addForm.manufactureDate}
                  onChange={(e) => setAddForm((f) => ({ ...f, manufactureDate: e.target.value }))}
                  className="admin-control h-10 w-full text-[13px]"
                />
              </div>
              <div>
                <label className="text-[11.5px] text-[var(--admin-muted)]">Expiry date</label>
                <input
                  type="date"
                  value={addForm.expiryDate}
                  onChange={(e) => setAddForm((f) => ({ ...f, expiryDate: e.target.value }))}
                  className="admin-control h-10 w-full text-[13px]"
                />
              </div>
            </div>
            <input
              placeholder="Supplier"
              value={addForm.supplier}
              onChange={(e) => setAddForm((f) => ({ ...f, supplier: e.target.value }))}
              className="admin-control h-10 w-full text-[13px]"
            />
            <input
              type="number"
              min={0}
              step={0.01}
              placeholder="Cost per bottle"
              value={addForm.costPerBottle}
              onChange={(e) => setAddForm((f) => ({ ...f, costPerBottle: e.target.value }))}
              className="admin-control h-10 w-full text-[13px]"
            />
            {newQtyPreview !== null && (
              <p className="text-[12.5px] text-[var(--admin-text)]">
                New on-hand quantity: <span className="font-semibold">{newQtyPreview}</span>
              </p>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setAddOpen(false)} className="h-9 rounded-[10px] border border-[var(--admin-border)] px-3 text-[12.5px]">
                Cancel
              </button>
              <button type="button" onClick={handleAddStock} className="h-9 rounded-[10px] bg-[var(--admin-green)] px-3 text-[12.5px] text-white">
                Add stock
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Adjust stock modal */}
      {adjustOpen && selected && (
        <Modal title={`Adjust stock — ${selected.name}`} onClose={() => setAdjustOpen(false)}>
          <div className="space-y-3">
            <select
              value={adjustForm.batchId}
              onChange={(e) => setAdjustForm((f) => ({ ...f, batchId: e.target.value }))}
              className="admin-control h-10 w-full text-[13px]"
            >
              <option value="">Select batch</option>
              {adjustBatches.map((b) => (
                <option key={b.id} value={b.id}>{b.batchNumber} (remaining {b.remaining})</option>
              ))}
            </select>
            <div className="flex gap-2">
              <select
                value={adjustForm.direction}
                onChange={(e) => setAdjustForm((f) => ({ ...f, direction: e.target.value as any }))}
                className="admin-control h-10 text-[13px]"
              >
                <option value="add">Add</option>
                <option value="remove">Remove</option>
              </select>
              <input
                type="number"
                min={1}
                step={1}
                placeholder="Quantity"
                value={adjustForm.quantity}
                onChange={(e) => setAdjustForm((f) => ({ ...f, quantity: e.target.value }))}
                className="admin-control h-10 flex-1 text-[13px]"
              />
            </div>
            <select
              value={adjustForm.reason}
              onChange={(e) => setAdjustForm((f) => ({ ...f, reason: e.target.value as any }))}
              className="admin-control h-10 w-full text-[13px]"
            >
              <option value="damaged">Damaged</option>
              <option value="expired">Expired</option>
              <option value="sample">Sample</option>
              <option value="count correction">Count correction</option>
            </select>
            <textarea
              placeholder="Note (optional)"
              value={adjustForm.note}
              onChange={(e) => setAdjustForm((f) => ({ ...f, note: e.target.value }))}
              className="admin-control w-full text-[13px]"
              rows={3}
            />
            {newQtyPreview !== null && (
              <p className="text-[12.5px] text-[var(--admin-text)]">
                New on-hand quantity: <span className="font-semibold">{newQtyPreview}</span>
              </p>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setAdjustOpen(false)} className="h-9 rounded-[10px] border border-[var(--admin-border)] px-3 text-[12.5px]">
                Cancel
              </button>
              <button type="button" onClick={handleAdjustStock} className="h-9 rounded-[10px] bg-[var(--admin-green)] px-3 text-[12.5px] text-white">
                Confirm
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Edit limit modal */}
      {limitOpen && selected && (
        <Modal title={`Edit low-stock limit — ${selected.name}`} onClose={() => setLimitOpen(false)}>
          <div className="space-y-3">
            <input
              type="number"
              min={0}
              step={1}
              value={limitValue}
              onChange={(e) => setLimitValue(e.target.value)}
              className="admin-control h-10 w-full text-[13px]"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setLimitOpen(false)} className="h-9 rounded-[10px] border border-[var(--admin-border)] px-3 text-[12.5px]">
                Cancel
              </button>
              <button type="button" onClick={handleUpdateLimit} className="h-9 rounded-[10px] bg-[var(--admin-green)] px-3 text-[12.5px] text-white">
                Save
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

function SummaryCard({
  label,
  value,
  tone,
  onClick,
}: {
  label: string;
  value: string | number;
  tone?: "warn" | "danger";
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-2xl border bg-[var(--admin-card)] p-4 text-left shadow-[0_1px_2px_rgba(23,18,10,0.04)]",
        tone === "warn" ? "border-[#E8D9A8]" : tone === "danger" ? "border-[#E8C4BF]" : "border-[var(--admin-border)]",
        onClick ? "cursor-pointer hover:bg-[var(--admin-row-hover)]" : "cursor-default",
      )}
    >
      <p className="text-[11.5px] text-[var(--admin-muted)]">{label}</p>
      <p className="mt-1 text-[20px] font-semibold text-[var(--admin-text)]">{value}</p>
      {tone && <FontAwesomeIcon icon={faTriangleExclamation} className="mt-1 h-3.5 w-3.5 text-[#8A5A00]" />}
    </button>
  );
}

function Modal({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div
        className="w-full max-w-md rounded-2xl bg-[var(--admin-card)] p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="mb-3 text-[15px] font-semibold text-[var(--admin-text)]">{title}</h3>
        {children}
      </div>
    </div>
  );
}