import { MOCK_ORDERS } from "./mock-orders";
import type {
  Order,
  OrderFilters,
  OrderStatus,
  PaymentStatus,
  ShippingDetails,
} from "./types";

const NETWORK_DELAY_MS = 180;

let orders: Order[] = structuredClone(MOCK_ORDERS);

function delay(ms = NETWORK_DELAY_MS) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function normalize(value: string) {
  return value.trim().toLowerCase();
}

function matchesSearch(order: Order, query: string) {
  if (!query) return true;
  const q = normalize(query);
  return (
    order.orderNumber.toLowerCase().includes(q) ||
    order.customerName.toLowerCase().includes(q) ||
    order.customerEmail.toLowerCase().includes(q) ||
    order.customerPhone.replace(/\s+/g, "").toLowerCase().includes(q)
  );
}

function matchesDate(order: Order, from?: string, to?: string) {
  const created = new Date(order.createdAt).getTime();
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

export async function getOrders(filters: OrderFilters = {}) {
  await delay();
  const {
    search = "",
    paymentStatus = "All",
    orderStatus = "All",
    from,
    to,
    sort = "date",
    dir = "desc",
    page = 1,
    pageSize = 10,
  } = filters;

  let result = orders.filter((order) => {
    if (!matchesSearch(order, search)) return false;
    if (paymentStatus !== "All" && order.paymentStatus !== paymentStatus) return false;
    if (orderStatus !== "All" && order.orderStatus !== orderStatus) return false;
    if (!matchesDate(order, from, to)) return false;
    return true;
  });

  result.sort((a, b) => {
    const diff =
      sort === "total"
        ? a.total - b.total
        : new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    return dir === "asc" ? diff : -diff;
  });

  const total = result.length;
  const safePage = Math.max(1, page);
  const start = (safePage - 1) * pageSize;
  const paged = result.slice(start, start + pageSize);

  return { orders: paged, total, page: safePage, pageSize };
}

export async function getOrder(id: string) {
  await delay(120);
  return orders.find((order) => order.id === id) ?? null;
}

const NEXT_STATUS: Record<OrderStatus, OrderStatus | null> = {
  Placed: "Packed",
  Packed: "Shipped",
  Shipped: "Delivered",
  Delivered: null,
  Cancelled: null,
};

export async function updateOrderStatus(
  id: string,
  nextStatus: OrderStatus,
  shipment?: { courier: string; trackingNumber: string },
) {
  await delay(150);
  const order = orders.find((entry) => entry.id === id);
  if (!order) throw new Error("Order not found.");

  if (nextStatus === "Cancelled") {
    if (order.orderStatus !== "Placed" && order.orderStatus !== "Packed") {
      throw new Error("Cancel is only allowed before an order is shipped.");
    }
  } else {
    const expected = NEXT_STATUS[order.orderStatus];
    if (expected !== nextStatus) {
      throw new Error(`Cannot move an order from ${order.orderStatus} to ${nextStatus}.`);
    }
    if (nextStatus === "Shipped") {
      if (!shipment?.courier?.trim() || !shipment?.trackingNumber?.trim()) {
        throw new Error("Courier name and tracking number are required to ship an order.");
      }
    }
  }

  order.orderStatus = nextStatus;
  order.statusHistory = [...order.statusHistory, { status: nextStatus, at: new Date().toISOString() }];

  if (nextStatus === "Shipped" && shipment) {
    order.shipment = {
      courier: shipment.courier.trim(),
      trackingNumber: shipment.trackingNumber.trim(),
      shippedAt: new Date().toISOString(),
    };
  }

  return structuredClone(order);
}

export async function refundOrder(id: string, amount: number, reason: string) {
  await delay(150);
  const order = orders.find((entry) => entry.id === id);
  if (!order) throw new Error("Order not found.");
  if (order.paymentStatus !== "Paid") {
    throw new Error("Only paid orders can be refunded.");
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error("Refund amount must be greater than zero.");
  }
  if (amount > order.total) {
    throw new Error("Refund amount cannot exceed the order total.");
  }
  if (!reason.trim()) {
    throw new Error("A refund reason is required.");
  }

  order.paymentStatus = "Refunded";
  order.refunds = [
    ...order.refunds,
    {
      id: `ref-${order.refunds.length + 1}`,
      amount: Math.round(amount * 100) / 100,
      reason: reason.trim(),
      createdAt: new Date().toISOString(),
    },
  ];

  return structuredClone(order);
}
