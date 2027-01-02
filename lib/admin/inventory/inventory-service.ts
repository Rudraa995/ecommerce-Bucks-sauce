import type { AdminProduct } from "../products/types";
import { getOrders } from "../orders/orders-service";
import {
  getProduct,
  getProducts,
  updateProductStock,
  updateProductLowStockLimit,
} from "../products/products-service";
import type {
  AddStockInput,
  AdjustStockInput,
  BatchFilters,
  InventoryFilters,
  InventoryItem,
  InventoryStatus,
  StockBatch,
  StockHistoryEntry,
  StockHistoryFilters,
  StockHistoryType,
} from "./types";

const NETWORK_DELAY_MS = 150;

let batches: StockBatch[] = [];
let history: StockHistoryEntry[] = [];

// on-hand per product, initialized from mock products
const onHandMap = new Map<string, number>();
const lowLimitMap = new Map<string, number>();
const costMap = new Map<string, number>();
const lastUpdatedMap = new Map<string, string>();

function delay(ms = NETWORK_DELAY_MS) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function makeId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

async function findProduct(productId: string): Promise<AdminProduct | null> {
  return getProduct(productId);
}

function computeReserved(productId: string): number {
  // paid orders not yet shipped or cancelled
  const orders = getOrdersSync();
  let reserved = 0;
  for (const order of orders) {
    if (order.paymentStatus !== "Paid") continue;
    if (order.orderStatus === "Shipped" || order.orderStatus === "Delivered" || order.orderStatus === "Cancelled") continue;
    for (const item of order.items) {
      if (item.productId === productId) reserved += item.quantity;
    }
  }
  return reserved;
}

// synchronous accessor for orders (service is sync internally)
function getOrdersSync() {
  // orders-service keeps in-memory array; re-import via require not available. We'll call getOrders lazily cached.
  return cachedOrders;
}

let cachedOrders: any[] = [];

async function refreshOrders() {
  try {
    cachedOrders = (await getOrders({ pageSize: 1000 })).orders;
  } catch {
    cachedOrders = [];
  }
}

function statusFor(available: number, lowLimit: number): InventoryStatus {
  if (available <= 0) return "out";
  if (available <= lowLimit) return "low";
  return "in";
}

export async function getInventory(filters: InventoryFilters = {}) {
  await delay();
  await refreshOrders();
  const { search = "", status = "All" } = filters;
  const q = search.trim().toLowerCase();
  const products = await getProducts({});
  const result: InventoryItem[] = [];
  for (const p of products) {
    if (!costMap.has(p.id)) costMap.set(p.id, Math.round(p.price * 0.6));
    const onHand = p.stock;
    onHandMap.set(p.id, onHand);
    lowLimitMap.set(p.id, p.lowStockLimit);
    const reserved = computeReserved(p.id);
    const expiredRemaining = batches
      .filter((b) => b.productId === p.id && new Date(b.expiryDate) < new Date())
      .reduce((s, b) => s + b.remaining, 0);
    const available = Math.max(0, onHand - reserved - expiredRemaining);
    const lowLimit = p.lowStockLimit;
    const st = statusFor(available, lowLimit);
    if (status !== "All" && st !== status) continue;
    if (q && !p.name.toLowerCase().includes(q) && !p.sku.toLowerCase().includes(q)) continue;
    result.push({
      productId: p.id,
      name: p.name,
      sku: p.sku,
      bottleSize: p.bottleSize,
      image: p.images[p.mainImageIndex]?.url ?? p.images[0]?.url ?? "",
      onHand,
      reserved,
      available,
      lowStockLimit: lowLimit,
      status: st,
      lastUpdated: lastUpdatedMap.get(p.id) ?? p.updatedAt,
      costPrice: costMap.get(p.id) ?? Math.round(p.price * 0.6),
    });
  }
  return result;
}

export async function addStock(input: AddStockInput) {
  await delay();
  await refreshOrders();
  if (!Number.isInteger(input.quantity) || input.quantity <= 0) throw new Error("Quantity must be a positive whole number.");
  if (!input.batchNumber.trim()) throw new Error("Batch number is required.");
  if (!input.supplier.trim()) throw new Error("Supplier is required.");
  if (!Number.isFinite(input.costPerBottle) || input.costPerBottle < 0) throw new Error("Cost per bottle must be 0 or more.");
  const mfg = new Date(input.manufactureDate);
  const exp = new Date(input.expiryDate);
  if (isNaN(mfg.getTime()) || isNaN(exp.getTime())) throw new Error("Invalid dates.");
  if (exp <= mfg) throw new Error("Expiry must be after manufacture date.");
  const product = await findProduct(input.productId);
  if (!product) throw new Error("Product not found.");

  const batch: StockBatch = {
    id: makeId("batch"),
    productId: input.productId,
    productName: product.name,
    batchNumber: input.batchNumber.trim(),
    manufactureDate: input.manufactureDate,
    expiryDate: input.expiryDate,
    quantity: input.quantity,
    remaining: input.quantity,
    costPerBottle: input.costPerBottle,
    supplier: input.supplier.trim(),
    createdAt: new Date().toISOString(),
  };
  batches = [batch, ...batches];

  const before = product.stock;
  const after = before + input.quantity;
  onHandMap.set(input.productId, after);
  costMap.set(input.productId, input.costPerBottle);
  lastUpdatedMap.set(input.productId, new Date().toISOString());

  await updateProductStock(input.productId, after);

  history = [
    {
      id: makeId("hist"),
      createdAt: new Date().toISOString(),
      productId: input.productId,
      productName: product.name,
      batchId: batch.id,
      batchNumber: batch.batchNumber,
      type: "restock",
      change: input.quantity,
      stockBefore: before,
      stockAfter: after,
      reason: "Restock",
      orderNumber: null,
      adminName: "Admin",
    },
    ...history,
  ];

  return { batch, onHand: after };
}

export async function adjustStock(input: AdjustStockInput) {
  await delay();
  await refreshOrders();
  if (!Number.isInteger(input.quantity) || input.quantity <= 0) throw new Error("Quantity must be a positive whole number.");
  const product = await findProduct(input.productId);
  if (!product) throw new Error("Product not found.");
  const batch = batches.find((b) => b.id === input.batchId && b.productId === input.productId);
  if (!batch) throw new Error("Batch not found.");

  const onHand = product.stock;
  let change = 0;
  let newRemaining = batch.remaining;
  if (input.direction === "add") {
    change = input.quantity;
    newRemaining = batch.remaining + input.quantity;
  } else {
    if (input.quantity > batch.remaining) throw new Error("Cannot remove more than batch remaining.");
    change = -input.quantity;
    newRemaining = batch.remaining - input.quantity;
  }
  // available cannot go below zero
  const reserved = computeReserved(input.productId);
  const newOnHand = onHand + change;
  if (newOnHand < reserved) throw new Error("On hand cannot drop below reserved quantity.");
  if (newOnHand < 0) throw new Error("On hand cannot go below zero.");

  batch.remaining = newRemaining;
  const before = onHand;
  const after = newOnHand;
  onHandMap.set(input.productId, after);
  lastUpdatedMap.set(input.productId, new Date().toISOString());
  await updateProductStock(input.productId, after);

  const type: StockHistoryType = "adjustment";
  history = [
    {
      id: makeId("hist"),
      createdAt: new Date().toISOString(),
      productId: input.productId,
      productName: product.name,
      batchId: batch.id,
      batchNumber: batch.batchNumber,
      type,
      change,
      stockBefore: before,
      stockAfter: after,
      reason: input.reason + (input.note ? ` — ${input.note}` : ""),
      orderNumber: null,
      adminName: "Admin",
    },
    ...history,
  ];

  return { onHand: after };
}

export async function updateLowStockLimit(input: { productId: string; lowStockLimit: number }) {
  await delay();
  if (!Number.isInteger(input.lowStockLimit) || input.lowStockLimit < 0) {
    throw new Error("Low-stock limit must be a whole number of 0 or more.");
  }
  const product = await findProduct(input.productId);
  if (!product) throw new Error("Product not found.");
  lowLimitMap.set(input.productId, input.lowStockLimit);
  lastUpdatedMap.set(input.productId, new Date().toISOString());
  await updateProductLowStockLimit(input.productId, input.lowStockLimit);
  return input.lowStockLimit;
}

export async function getStockHistory(filters: StockHistoryFilters = {}) {
  await delay();
  await refreshOrders();
  const { productId, type = "All", from, to } = filters;
  let result = [...history];
  if (productId) result = result.filter((h) => h.productId === productId);
  if (type && type !== "All") result = result.filter((h) => h.type === type);
  if (from) {
    const start = new Date(`${from}T00:00:00`).getTime();
    result = result.filter((h) => new Date(h.createdAt).getTime() >= start);
  }
  if (to) {
    const end = new Date(`${to}T23:59:59`).getTime();
    result = result.filter((h) => new Date(h.createdAt).getTime() <= end);
  }
  return result;
}

export async function getBatches(filters: BatchFilters = {}) {
  await delay();
  const { productId, expired, expiringInDays } = filters;
  let result = [...batches];
  if (productId) result = result.filter((b) => b.productId === productId);
  if (expired) {
    const now = new Date();
    result = result.filter((b) => new Date(b.expiryDate) < now);
  }
  if (expiringInDays) {
    const now = new Date();
    const limit = new Date(now.getTime() + expiringInDays * 24 * 60 * 60 * 1000);
    result = result.filter((b) => {
      const exp = new Date(b.expiryDate);
      return exp >= now && exp <= limit;
    });
  }
  return result.sort((a, b) => new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime());
}