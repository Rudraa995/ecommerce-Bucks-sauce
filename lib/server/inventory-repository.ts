import { authDatabase } from "@/lib/auth";
import type { AddStockInput, AdjustStockInput, BatchFilters, InventoryFilters, InventoryItem, StockBatch, StockHistoryEntry, StockHistoryFilters, StockHistoryType } from "@/lib/admin/inventory/types";

type DbRow = Record<string, unknown>;

function makeId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

async function getDbProductId(adminProductId: string): Promise<number | null> {
  const result = await authDatabase.query(`SELECT id FROM products WHERE admin_id = $1 OR sku = $1 LIMIT 1`, [adminProductName(adminProductId)]);
  // adminProductId is the admin product id (slug); products.admin_id = sku in seed. Try admin_id then sku
  if (result.rows[0]) return Number((result.rows[0] as DbRow).id);
  const result2 = await authDatabase.query(`SELECT id FROM products WHERE admin_id = $1 OR sku = $1 LIMIT 1`, [adminProductId]);
  if (result2.rows[0]) return Number((result2.rows[0] as DbRow).id);
  return null;
}

function adminProductName(id: string) {
  return id;
}

async function getProductInfo(adminProductId: string) {
  const result = await authDatabase.query(`SELECT * FROM products WHERE admin_id = $1 OR sku = $1 LIMIT 1`, [adminProductId]);
  const row = result.rows[0] as DbRow | undefined;
  if (!row) return null;
  return {
    dbId: Number(row.id),
    name: String(row.name ?? ""),
    sku: String(row.sku ?? row.admin_id ?? ""),
    bottleSize: String(row.bottle_size ?? ""),
    image: String(row.image ?? ""),
    stock: Number(row.stock ?? 0),
    lowStockLimit: Number(row.low_stock_limit ?? 0),
    price: Number(row.price ?? 0),
    updatedAt: row.updated_at ? new Date(String(row.updated_at)).toISOString() : new Date().toISOString(),
  };
}

async function getReserved(adminProductId: string): Promise<number> {
  // paid orders not yet shipped/cancelled
  const result = await authDatabase.query(
    `SELECT oi.quantity FROM order_items oi JOIN orders o ON o.id = oi.order_id WHERE oi.product_id = (SELECT id FROM products WHERE admin_id=$1 OR sku=$1 LIMIT 1) AND o.payment_status='paid' AND o.status NOT IN ('shipped','delivered','cancelled')`,
    [adminProductId],
  );
  return (result.rows as DbRow[]).reduce((s, r) => s + Number(r.quantity), 0);
}

function statusFor(available: number, lowLimit: number) {
  if (available <= 0) return "out";
  if (available <= lowLimit) return "low";
  return "in";
}

export async function listInventory(filters: InventoryFilters = {}) {
  const productsResult = await authDatabase.query(`SELECT * FROM products ORDER BY display_order ASC, name ASC`);
  const products = productsResult.rows as DbRow[];
  const search = (filters.search ?? "").trim().toLowerCase();
  const statusFilter = filters.status ?? "All";
  const items: InventoryItem[] = [];
  for (const p of products) {
    const adminId = String(p.admin_id ?? p.sku ?? "");
    const name = String(p.name ?? "");
    if (search && !name.toLowerCase().includes(search) && !adminId.toLowerCase().includes(search)) continue;
    const onHand = Number(p.stock ?? 0);
    const reserved = await getReserved(adminId);
    const lowLimit = Number(p.low_stock_limit ?? 0);
    const available = Math.max(0, onHand - reserved);
    const st = statusFor(available, lowLimit);
    if (statusFilter !== "All" && st !== statusFilter) continue;
    items.push({
      productId: adminId,
      name,
      sku: adminId,
      bottleSize: String(p.bottle_size ?? ""),
      image: String(p.image ?? ""),
      onHand,
      reserved,
      available,
      lowStockLimit: lowLimit,
      status: st as any,
      lastUpdated: p.updated_at ? new Date(String(p.updated_at)).toISOString() : new Date().toISOString(),
      costPrice: Math.round(Number(p.price ?? 0) * 0.6),
    });
  }
  return items;
}

export async function addStockInventory(input: AddStockInput) {
  const info = await getProductInfo(input.productId);
  if (!info) throw new Error("Product not found.");
  if (!Number.isInteger(input.quantity) || input.quantity <= 0) throw new Error("Quantity must be a positive whole number.");
  if (!input.batchNumber.trim()) throw new Error("Batch number is required.");
  if (!input.supplier.trim()) throw new Error("Supplier is required.");
  if (!Number.isFinite(input.costPerBottle) || input.costPerBottle < 0) throw new Error("Cost per bottle must be 0 or more.");
  const mfg = new Date(input.manufactureDate);
  const exp = new Date(input.expiryDate);
  if (isNaN(mfg.getTime()) || isNaN(exp.getTime())) throw new Error("Invalid dates.");
  if (exp <= mfg) throw new Error("Expiry must be after manufacture date.");

  const batchId = makeId("batch");
  await authDatabase.query(
    `INSERT INTO inventory_batches (id, product_id, batch_number, manufacture_date, expiry_date, quantity, remaining, cost_per_bottle, supplier) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
    [batchId, info.dbId, input.batchNumber.trim(), input.manufactureDate, input.expiryDate, input.quantity, input.quantity, input.costPerBottle, input.supplier.trim()],
  );

  // update product stock
  await authDatabase.query(`UPDATE products SET stock = stock + $1, updated_at = NOW() WHERE id = $2`, [input.quantity, info.dbId]);

  // history
  const before = info.stock;
  const after = before + input.quantity;
  await authDatabase.query(
    `INSERT INTO inventory_history (id, product_id, product_name, batch_id, batch_number, type, change, stock_before, stock_after, reason, admin_name) VALUES ($1,$2,$3,$4,$5,'restock',$6,$7,$8,$9,$10)`,
    [makeId("hist"), info.dbId, info.name, batchId, input.batchNumber.trim(), input.quantity, before, after, "Restock", "Admin"],
  );

  return { batchId, onHand: after };
}

export async function adjustStockInventory(input: AdjustStockInput) {
  const info = await getProductInfo(input.productId);
  if (!info) throw new Error("Product not found.");
  if (!Number.isInteger(input.quantity) || input.quantity <= 0) throw new Error("Quantity must be a positive whole number.");

  const batchResult = await authDatabase.query(`SELECT * FROM inventory_batches WHERE id = $1 AND product_id = $2`, [input.batchId, info.dbId]);
  const batch = batchResult.rows[0] as DbRow | undefined;
  if (!batch) throw new Error("Batch not found.");

  const remaining = Number(batch.remaining);
  const onHand = info.stock;
  const reserved = await getReserved(input.productId);

  let change = 0;
  let newRemaining = remaining;
  if (input.direction === "add") {
    change = input.quantity;
    newRemaining = remaining + input.quantity;
  } else {
    if (input.quantity > remaining) throw new Error("Cannot remove more than batch remaining.");
    change = -input.quantity;
    newRemaining = remaining - input.quantity;
  }
  const newOnHand = onHand + change;
  if (newOnHand < reserved) throw new Error("On hand cannot drop below reserved quantity.");
  if (newOnHand < 0) throw new Error("On hand cannot go below zero.");

  await authDatabase.query(`UPDATE inventory_batches SET remaining = $1 WHERE id = $2`, [newRemaining, input.batchId]);
  await authDatabase.query(`UPDATE products SET stock = $1, updated_at = NOW() WHERE id = $2`, [newOnHand, info.dbId]);
  await authDatabase.query(
    `INSERT INTO inventory_history (id, product_id, product_name, batch_id, batch_number, type, change, stock_before, stock_after, reason, admin_name) VALUES ($1,$2,$3,$4,$5,'adjustment',$6,$7,$8,$9,$10)`,
    [makeId("hist"), info.dbId, info.name, input.batchId, String(batch.batch_number), change, onHand, newOnHand, input.reason + (input.note ? ` — ${input.note}` : ""), "Admin"],
  );

  return { onHand: newOnHand };
}

export async function updateLowStockLimitInventory(productId: string, lowStockLimit: number) {
  if (!Number.isInteger(lowStockLimit) || lowStockLimit < 0) throw new Error("Low-stock limit must be a whole number of 0 or more.");
  const info = await getProductInfo(productId);
  if (!info) throw new Error("Product not found.");
  await authDatabase.query(`UPDATE products SET low_stock_limit = $1, updated_at = NOW() WHERE id = $2`, [lowStockLimit, info.dbId]);
  return lowStockLimit;
}

export async function getStockHistoryInventory(filters: StockHistoryFilters = {}) {
  const where: string[] = [];
  const params: unknown[] = [];
  if (filters.productId) {
    // need db product id
    const info = await getProductInfo(filters.productId);
    if (info) {
      params.push(info.dbId);
      where.push(`product_id = $${params.length}`);
    }
  }
  if (filters.type && filters.type !== "All") {
    params.push(filters.type);
    where.push(`type = $${params.length}`);
  }
  if (filters.from) {
    params.push(`${filters.from}T00:00:00`);
    where.push(`created_at >= $${params.length}`);
  }
  if (filters.to) {
    params.push(`${filters.to}T23:59:59`);
    where.push(`created_at <= $${params.length}`);
  }
  const sql = `SELECT * FROM inventory_history ${where.length ? `WHERE ${where.join(" AND ")}` : ""} ORDER BY created_at DESC`;
  const result = await authDatabase.query(sql, params);
  return (result.rows as DbRow[]).map((r) => ({
    id: String(r.id),
    createdAt: new Date(String(r.created_at)).toISOString(),
    productId: String(r.product_id),
    productName: String(r.product_name ?? ""),
    batchId: r.batch_id ? String(r.batch_id) : null,
    batchNumber: r.batch_number ? String(r.batch_number) : null,
    type: String(r.type) as StockHistoryType,
    change: Number(r.change),
    stockBefore: Number(r.stock_before),
    stockAfter: Number(r.stock_after),
    reason: String(r.reason ?? ""),
    orderNumber: r.order_number ? String(r.order_number) : null,
    adminName: String(r.admin_name ?? "Admin"),
  })) as StockHistoryEntry[];
}

export async function getBatchesInventory(filters: any = {}) {
  const where: string[] = [];
  const params: unknown[] = [];
  if (filters.productId) {
    const info = await getProductInfo(filters.productId);
    if (info) {
      params.push(info.dbId);
      where.push(`product_id = $${params.length}`);
    }
  }
  let sql = `SELECT b.*, p.name as product_name FROM inventory_batches b JOIN products p ON p.id = b.product_id`;
  if (where.length) sql += ` WHERE ${where.join(" AND ")}`;
  if (filters.expired) {
    sql += ` AND b.expiry_date < CURRENT_DATE`;
  }
  if (filters.expiringInDays) {
    sql += ` AND b.expiry_date >= CURRENT_DATE AND b.expiry_date <= CURRENT_DATE + INTERVAL '${Number(filters.expiringInDays)} days'`;
  }
  sql += ` ORDER BY b.expiry_date ASC`;
  const result = await authDatabase.query(sql, params);
  return (result.rows as DbRow[]).map((r) => ({
    id: String(r.id),
    productId: String(r.product_id),
    productName: String(r.product_name ?? ""),
    batchNumber: String(r.batch_number ?? ""),
    manufactureDate: String(r.manufacture_date).slice(0, 10),
    expiryDate: String(r.expiry_date).slice(0, 10),
    quantity: Number(r.quantity),
    remaining: Number(r.remaining),
    costPerBottle: Number(r.cost_per_bottle),
    supplier: String(r.supplier ?? ""),
    createdAt: new Date(String(r.created_at)).toISOString(),
  })) as StockBatch[];
}