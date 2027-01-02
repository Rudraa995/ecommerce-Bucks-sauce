import { authDatabase } from "@/lib/auth";
import type { Order, OrderFilters, OrderItem, OrderStatus, PaymentStatus, RefundRecord, ShippingDetails, StatusHistoryEntry } from "@/lib/admin/orders/types";

type DbRow = Record<string, unknown>;

function makeId() {
  return `ord-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function toOrderStatus(db: string): OrderStatus {
  const m: Record<string, OrderStatus> = {
    pending: "Placed", paid: "Placed", packed: "Packed", shipped: "Shipped", delivered: "Delivered", cancelled: "Cancelled",
  };
  return m[db] ?? "Placed";
}

function toDbStatus(os: OrderStatus): string {
  const m: Record<OrderStatus, string> = {
    Placed: "pending", Packed: "packed", Shipped: "shipped", Delivered: "delivered", Cancelled: "cancelled",
  };
  return m[os] ?? "pending";
}

function toPaymentStatus(db: string): PaymentStatus {
  const m: Record<string, PaymentStatus> = { pending: "Pending", paid: "Paid", failed: "Failed", refunded: "Refunded" };
  return m[db] ?? "Pending";
}

function toDbPayment(ps: PaymentStatus): string {
  const m: Record<PaymentStatus, string> = { Pending: "pending", Paid: "paid", Failed: "failed", Refunded: "refunded" };
  return m[ps] ?? "pending";
}

function orderNumber(id: number) {
  return `BS-${String(id).padStart(6, "0")}`;
}

async function getItems(orderId: number): Promise<OrderItem[]> {
  const result = await authDatabase.query(`SELECT * FROM order_items WHERE order_id = $1`, [orderId]);
  return (result.rows as DbRow[]).map((r) => ({
    id: String(r.id),
    productId: String(r.product_id),
    name: String(r.product_name ?? ""),
    image: "",
    quantity: Number(r.quantity),
    unitPrice: Number(r.unit_price),
    discount: Number(r.discount ?? 0),
    lineTotal: Number(r.line_total),
    currency: "INR",
  }));
}

async function getRefunds(orderId: number): Promise<RefundRecord[]> {
  const result = await authDatabase.query(`SELECT * FROM order_refunds WHERE order_id = $1 ORDER BY created_at ASC`, [orderId]);
  return (result.rows as DbRow[]).map((r) => ({
    id: String(r.id),
    amount: Number(r.amount),
    reason: String(r.reason ?? ""),
    createdAt: new Date(String(r.created_at)).toISOString(),
  }));
}

async function getStatusHistory(orderId: number): Promise<StatusHistoryEntry[]> {
  const result = await authDatabase.query(`SELECT * FROM order_status_history WHERE order_id = $1 ORDER BY created_at ASC`, [orderId]);
  return (result.rows as DbRow[]).map((r) => ({
    status: toOrderStatus(String(r.status).toLowerCase()),
    at: new Date(String(r.created_at)).toISOString(),
  }));
}

function rowToOrder(row: DbRow, items: OrderItem[], refunds: RefundRecord[], history: StatusHistoryEntry[]): Order {
  const id = Number(row.id);
  const shipment: ShippingDetails | null =
    row.shipment_courier || row.shipment_tracking_number || row.shipment_shipped_at
      ? {
          courier: String(row.shipment_courier ?? ""),
          trackingNumber: String(row.shipment_tracking_number ?? ""),
          shippedAt: row.shipment_shipped_at ? new Date(String(row.shipment_shipped_at)).toISOString() : "",
        }
      : null;

  return {
    id: String(id),
    orderNumber: orderNumber(id),
    createdAt: new Date(String(row.created_at)).toISOString(),
    customerName: `${row.first_name ?? ""} ${row.last_name ?? ""}`.trim() || "Customer",
    customerEmail: String(row.email ?? ""),
    customerPhone: String(row.phone ?? ""),
    address: {
      line1: String(row.address ?? ""),
      line2: row.apartment ? String(row.apartment) : undefined,
      city: String(row.city ?? ""),
      state: String(row.state ?? ""),
      pincode: String(row.zip ?? ""),
      country: "India",
    },
    items,
    subtotal: Number(row.subtotal),
    discount: Number(row.discount ?? 0),
    shipping: Number(row.shipping ?? 0),
    total: Number(row.total),
    currency: "INR",
    paymentMethod: (row.payment_method as any) ?? "UPI",
    paymentStatus: toPaymentStatus(String(row.payment_status ?? "pending")),
    orderStatus: toOrderStatus(String(row.status ?? "pending")),
    razorpayOrderId: row.razorpay_order_id ? String(row.razorpay_order_id) : null,
    razorpayPaymentId: row.razorpay_payment_id ? String(row.razorpay_payment_id) : null,
    shipment,
    refunds,
    statusHistory: history,
  };
}

export async function listAdminOrders(filters: OrderFilters = {}) {
  const { search = "", paymentStatus = "All", orderStatus = "All", from, to, sort = "date", dir = "desc", page = 1, pageSize = 10 } = filters;
  const where: string[] = [];
  const params: unknown[] = [];
  if (paymentStatus !== "All") {
    params.push(toDbPayment(paymentStatus));
    where.push(`payment_status = $${params.length}`);
  }
  if (orderStatus !== "All") {
    params.push(toDbStatus(orderStatus));
    where.push(`status = $${params.length}`);
  }
  if (search.trim()) {
    params.push(`%${search.trim()}%`);
    const idx = params.length;
    where.push(`(email ILIKE $${idx} OR first_name ILIKE $${idx} OR last_name ILIKE $${idx} OR phone ILIKE $${idx} OR CAST(id AS TEXT) ILIKE $${idx})`);
  }
  if (from) {
    params.push(`${from}T00:00:00+05:30`);
    where.push(`created_at >= $${params.length}`);
  }
  if (to) {
    params.push(`${to}T23:59:59+05:30`);
    where.push(`created_at <= $${params.length}`);
  }
  const sql = `SELECT * FROM orders ${where.length ? `WHERE ${where.join(" AND ")}` : ""} ORDER BY created_at ${dir === "asc" ? "ASC" : "DESC"}`;
  const result = await authDatabase.query(sql, params);
  const rows = result.rows as DbRow[];
  const total = rows.length;
  const safePage = Math.max(1, page);
  const start = (safePage - 1) * pageSize;
  const paged = rows.slice(start, start + pageSize);
  const orders = await Promise.all(paged.map(async (row) => {
    const id = Number(row.id);
    const [items, refunds, history] = await Promise.all([getItems(id), getRefunds(id), getStatusHistory(id)]);
    return rowToOrder(row, items, refunds, history);
  }));
  return { orders, total, page: safePage, pageSize };
}

export async function getAdminOrder(id: string): Promise<Order | null> {
  const result = await authDatabase.query(`SELECT * FROM orders WHERE id = $1 LIMIT 1`, [id]);
  const row = result.rows[0] as DbRow | undefined;
  if (!row) return null;
  const dbId = Number(row.id);
  const [items, refunds, history] = await Promise.all([getItems(dbId), getRefunds(dbId), getStatusHistory(dbId)]);
  return rowToOrder(row, items, refunds, history);
}

export async function updateAdminOrderStatus(id: string, orderStatus: OrderStatus): Promise<Order> {
  const dbStatus = toDbStatus(orderStatus);
  const result = await authDatabase.query(
    `UPDATE orders SET status = $2, updated_at = NOW() WHERE id = $1 RETURNING *`,
    [id, dbStatus],
  );
  const row = result.rows[0] as DbRow | undefined;
  if (!row) throw new Error("Order not found.");
  await authDatabase.query(
    `INSERT INTO order_status_history (order_id, status, created_at) VALUES ($1, $2, NOW())`,
    [Number(row.id), orderStatus],
  );
  const dbId = Number(row.id);
  const [items, refunds, history] = await Promise.all([getItems(dbId), getRefunds(dbId), getStatusHistory(dbId)]);
  return rowToOrder(row, items, refunds, history);
}

export async function updateAdminPaymentStatus(id: string, paymentStatus: PaymentStatus): Promise<Order> {
  const result = await authDatabase.query(
    `UPDATE orders SET payment_status = $2, updated_at = NOW() WHERE id = $1 RETURNING *`,
    [id, toDbPayment(paymentStatus)],
  );
  const row = result.rows[0] as DbRow | undefined;
  if (!row) throw new Error("Order not found.");
  const dbId = Number(row.id);
  const [items, refunds, history] = await Promise.all([getItems(dbId), getRefunds(dbId), getStatusHistory(dbId)]);
  return rowToOrder(row, items, refunds, history);
}

export async function updateAdminOrderShipment(id: string, courier: string, trackingNumber: string): Promise<Order> {
  const result = await authDatabase.query(
    `UPDATE orders SET shipment_courier = $2, shipment_tracking_number = $3, shipment_shipped_at = NOW(), status = 'shipped', updated_at = NOW() WHERE id = $1 RETURNING *`,
    [id, courier, trackingNumber],
  );
  const row = result.rows[0] as DbRow | undefined;
  if (!row) throw new Error("Order not found.");
  const dbId = Number(row.id);
  await authDatabase.query(`INSERT INTO order_status_history (order_id, status, created_at) VALUES ($1, 'Shipped', NOW())`, [dbId]);
  const [items, refunds, history] = await Promise.all([getItems(dbId), getRefunds(dbId), getStatusHistory(dbId)]);
  return rowToOrder(row, items, refunds, history);
}

export async function addAdminOrderRefund(id: string, amount: number, reason: string): Promise<Order> {
  const check = await authDatabase.query(`SELECT id FROM orders WHERE id = $1`, [id]);
  if (!check.rows[0]) throw new Error("Order not found.");
  await authDatabase.query(
    `INSERT INTO order_refunds (id, order_id, amount, reason) VALUES ($1, $2, $3, $4)`,
    [makeId("ref"), Number(id), amount, reason],
  );
  await authDatabase.query(`UPDATE orders SET payment_status = 'refunded', updated_at = NOW() WHERE id = $1`, [id]);
  const result = await authDatabase.query(`SELECT * FROM orders WHERE id = $1`, [id]);
  const row = result.rows[0] as DbRow;
  const dbId = Number(row.id);
  const [items, refunds, history] = await Promise.all([getItems(dbId), getRefunds(dbId), getStatusHistory(dbId)]);
  return rowToOrder(row, items, refunds, history);
}