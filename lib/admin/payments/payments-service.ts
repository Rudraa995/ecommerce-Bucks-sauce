import { getOrders, refundOrder } from "@/lib/admin/orders/orders-service";
import type { Payment, PaymentFilters, PaymentStats, PaymentMethodSplit } from "./types";
import type { Order } from "@/lib/admin/orders/types";

const NETWORK_DELAY_MS = 160;

let payments: Payment[] = [];

function delay(ms = NETWORK_DELAY_MS) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function normalize(value: string) {
  return value.trim().toLowerCase();
}

function hashIndex(value: string, length: number) {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  return length ? hash % length : 0;
}

function methodDetails(method: Payment["method"], seed: string) {
  if (method === "UPI") {
    return { upiId: `${seed.toLowerCase().replace(/[^a-z]/g, "") || "user"}@okaxis`, cardNetwork: null, cardLast4: null, bankName: null, walletName: null };
  }
  if (method === "Card") {
    const networks = ["Visa", "Mastercard", "RuPay"];
    return { upiId: null, cardNetwork: networks[hashIndex(seed, networks.length)], cardLast4: seed.replace(/\D/g, "").slice(-4).padStart(4, "0"), bankName: null, walletName: null };
  }
  if (method === "Netbanking") {
    const banks = ["HDFC Bank", "ICICI Bank", "State Bank of India", "Axis Bank"];
    return { upiId: null, cardNetwork: null, cardLast4: null, bankName: banks[hashIndex(seed, banks.length)], walletName: null };
  }
  const wallets = ["Paytm", "PhonePe", "Amazon Pay"];
  return { upiId: null, cardNetwork: null, cardLast4: null, bankName: null, walletName: wallets[hashIndex(seed, wallets.length)] };
}

function mapPaymentStatus(order: Order): Payment["status"] {
  const refunds = order.refunds ?? [];
  const refundedTotal = refunds.reduce((sum, refund) => sum + refund.amount, 0);
  if (order.paymentStatus === "Failed") return "Failed";
  if (order.paymentStatus === "Pending") return "Pending";
  if (refundedTotal >= order.total - 0.005) return refundedTotal > 0 ? "Refunded" : "Captured";
  if (refundedTotal > 0) return "PartiallyRefunded";
  return "Captured";
}

function buildPayment(order: Order): Payment {
  const paymentId = order.razorpayPaymentId || `pay_${order.id.padStart(6, "0")}`;
  const gatewayFee = Math.round(order.total * 0.02 * 100) / 100;
  const gstOnFee = Math.round(gatewayFee * 0.18 * 100) / 100;
  const netAmount = Math.round((order.total - gatewayFee - gstOnFee) * 100) / 100;
  const status = mapPaymentStatus(order);
  const capturedAt = order.paymentStatus === "Paid" || order.paymentStatus === "Refunded" ? order.createdAt : null;
  const failedAt = order.paymentStatus === "Failed" ? order.createdAt : null;
  const method = order.paymentMethod;
  const details = methodDetails(method, order.customerPhone || order.id);
  const refunds = (order.refunds ?? []).map((refund, index) => ({
    id: refund.id || `ref-${index + 1}`,
    amount: refund.amount,
    reason: refund.reason,
    createdAt: refund.createdAt,
  }));

  const timeline: Payment["timeline"] = [{ status: "Created", at: order.createdAt }];
  if (status === "Failed") timeline.push({ status: "Failed", at: failedAt ?? order.createdAt });
  else if (status !== "Pending") timeline.push({ status: "Captured", at: capturedAt ?? order.createdAt });
  refunds.forEach((refund) => timeline.push({ status: "Refunded", at: refund.createdAt }));

  return {
    id: order.id,
    paymentId,
    razorpayOrderId: order.razorpayOrderId,
    orderId: order.id,
    orderNumber: order.orderNumber,
    customerName: order.customerName,
    customerEmail: order.customerEmail,
    customerPhone: order.customerPhone,
    createdAt: order.createdAt,
    capturedAt,
    failedAt,
    method,
    amount: order.total,
    gatewayFee,
    gstOnFee,
    netAmount,
    status,
    orderStatus: order.orderStatus,
    orderPaymentStatus: order.paymentStatus,
    failureReason: order.paymentStatus === "Failed" ? "Payment was declined by the gateway." : null,
    ...details,
    refunds,
    timeline,
  };
}

async function ensureLoaded() {
  if (payments.length) return;
  const result = await getOrders({ pageSize: 1000 });
  payments = result.orders.map(buildPayment);
}

function inRange(payment: Payment, from?: string, to?: string) {
  const created = new Date(payment.createdAt).getTime();
  if (from) {
    const start = new Date(`${from}T00:00:00+05:30`).getTime();
    if (created < start) return false;
  }
  if (to) {
    const end = new Date(`${to}T23:59:59+05:30`).getTime();
    if (created > end) return false;
  }
  return true;
}

function matchesSearch(payment: Payment, query: string) {
  if (!query) return true;
  const q = normalize(query);
  return (
    payment.paymentId.toLowerCase().includes(q) ||
    (payment.razorpayOrderId ?? "").toLowerCase().includes(q) ||
    payment.orderNumber.toLowerCase().includes(q) ||
    payment.customerName.toLowerCase().includes(q) ||
    payment.customerEmail.toLowerCase().includes(q) ||
    payment.customerPhone.replace(/\s+/g, "").toLowerCase().includes(q)
  );
}

function tabMatches(payment: Payment, tab: PaymentFilters["tab"]) {
  if (!tab || tab === "all") return true;
  if (tab === "successful") return payment.status === "Captured" || payment.status === "PartiallyRefunded";
  if (tab === "refunded") return payment.status === "Refunded" || payment.status === "PartiallyRefunded";
  if (tab === "pending") return payment.status === "Pending";
  if (tab === "failed") return payment.status === "Failed";
  return true;
}

export async function getPayments(filters: PaymentFilters = {}) {
  await delay();
  await ensureLoaded();

  const {
    search = "",
    tab = "all",
    from,
    to,
    method = "All",
    minAmount,
    maxAmount,
    sort = "date",
    dir = "desc",
    page = 1,
    pageSize = 10,
  } = filters;

  let result = payments.filter((payment) => {
    if (!matchesSearch(payment, search)) return false;
    if (!tabMatches(payment, tab)) return false;
    if (method !== "All" && payment.method !== method) return false;
    if (!inRange(payment, from, to)) return false;
    if (minAmount && payment.amount < Number(minAmount)) return false;
    if (maxAmount && payment.amount > Number(maxAmount)) return false;
    return true;
  });

  result.sort((a, b) => {
    const diff = sort === "amount" ? a.amount - b.amount : new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    return dir === "asc" ? diff : -diff;
  });

  const total = result.length;
  const safePage = Math.max(1, page);
  const start = (safePage - 1) * pageSize;
  const paged = result.slice(start, start + pageSize);

  return { payments: paged.map((payment) => ({ ...payment, refunds: [...payment.refunds], timeline: [...payment.timeline] })), total, page: safePage, pageSize };
}

export async function getPayment(id: string) {
  await delay(120);
  await ensureLoaded();
  const payment = payments.find((entry) => entry.id === id);
  return payment ? { ...payment, refunds: [...payment.refunds], timeline: [...payment.timeline] } : null;
}

export async function getPaymentStats(range: { from?: string; to?: string } = {}) {
  await delay(120);
  await ensureLoaded();

  const scoped = payments.filter((payment) => inRange(payment, range.from, range.to));
  const capturedPayments = scoped.filter((payment) => payment.status === "Captured" || payment.status === "PartiallyRefunded" || payment.status === "Refunded");

  const totalCollected = capturedPayments.reduce((sum, payment) => sum + payment.amount, 0);
  const refundedAmount = scoped.reduce(
    (sum, payment) => sum + payment.refunds.reduce((refundSum, refund) => refundSum + refund.amount, 0),
    0,
  );
  const pendingAmount = scoped.filter((payment) => payment.status === "Pending").reduce((sum, payment) => sum + payment.amount, 0);
  const failedCount = scoped.filter((payment) => payment.status === "Failed").length;
  const netRevenue = totalCollected - refundedAmount;

  const statusCounts: Record<Payment["status"], number> = {
    Captured: 0,
    Pending: 0,
    Failed: 0,
    Refunded: 0,
    PartiallyRefunded: 0,
  };
  scoped.forEach((payment) => {
    statusCounts[payment.status] += 1;
  });

  const dailyMap = new Map<string, { amount: number; count: number }>();
  capturedPayments.forEach((payment) => {
    const date = new Date(payment.createdAt).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
    const current = dailyMap.get(date) ?? { amount: 0, count: 0 };
    current.amount += payment.amount;
    current.count += 1;
    dailyMap.set(date, current);
  });
  const daily = Array.from(dailyMap.entries())
    .map(([date, value]) => ({ date, amount: Math.round(value.amount * 100) / 100, count: value.count }))
    .sort((a, b) => a.date.localeCompare(b.date));

  const methodMap = new Map<Payment["method"], { count: number; amount: number }>();
  capturedPayments.forEach((payment) => {
    const current = methodMap.get(payment.method) ?? { count: 0, amount: 0 };
    current.count += 1;
    current.amount += payment.amount;
    methodMap.set(payment.method, current);
  });
  const methods = (["UPI", "Card", "Netbanking", "Wallet"] as Payment["method"][]).map((method) => {
    const value = methodMap.get(method) ?? { count: 0, amount: 0 };
    return { method, count: value.count, amount: Math.round(value.amount * 100) / 100 };
  });

  return {
    stats: {
      totalCollected: Math.round(totalCollected * 100) / 100,
      pendingAmount: Math.round(pendingAmount * 100) / 100,
      failedCount,
      refundedAmount: Math.round(refundedAmount * 100) / 100,
      netRevenue: Math.round(netRevenue * 100) / 100,
      capturedCount: capturedPayments.length,
      pendingCount: scoped.filter((payment) => payment.status === "Pending").length,
      statusCounts,
    },
    daily,
    methods,
  };
}

export async function refundPayment(id: string, amount: number, reason: string) {
  await delay(180);
  await ensureLoaded();
  const payment = payments.find((entry) => entry.id === id);
  if (!payment) throw new Error("Payment not found.");
  if (payment.status !== "Captured" && payment.status !== "PartiallyRefunded") {
    throw new Error("Only successful or partially refunded payments can be refunded.");
  }
  const alreadyRefunded = payment.refunds.reduce((sum, refund) => sum + refund.amount, 0);
  const remaining = payment.amount - alreadyRefunded;
  if (!Number.isFinite(amount) || amount <= 0) throw new Error("Refund amount must be greater than zero.");
  if (amount > remaining + 0.001) throw new Error("Refund amount cannot exceed the remaining balance.");
  if (!reason.trim()) throw new Error("A refund reason is required.");

  await refundOrder(payment.orderId, amount, reason);

  const refundRecord = {
    id: `ref-${payment.refunds.length + 1}`,
    amount: Math.round(amount * 100) / 100,
    reason: reason.trim(),
    createdAt: new Date().toISOString(),
  };
  payment.refunds = [...payment.refunds, refundRecord];
  const refundedTotal = payment.refunds.reduce((sum, refund) => sum + refund.amount, 0);
  payment.status = refundedTotal >= payment.amount - 0.005 ? "Refunded" : "PartiallyRefunded";
  payment.timeline = [...payment.timeline, { status: "Refunded", at: refundRecord.createdAt }];

  // Keep order status/payment status aligned with the orders view.
  const orderResult = await getOrders({ pageSize: 1000 });
  const order = orderResult.orders.find((entry) => entry.id === payment.orderId);
  if (order) {
    payment.orderStatus = order.orderStatus;
    payment.orderPaymentStatus = order.paymentStatus;
  }

  return {
    ...payment,
    refunds: [...payment.refunds],
    timeline: [...payment.timeline],
  };
}
