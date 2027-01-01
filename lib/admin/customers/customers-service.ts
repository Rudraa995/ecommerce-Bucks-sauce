import { getOrders } from "@/lib/admin/orders/orders-service";
import { MOCK_CUSTOMERS } from "./mock-customers";
import type { Customer, CustomerFilters, CustomerSummary } from "./types";

const NETWORK_DELAY_MS = 160;

function delay(ms = NETWORK_DELAY_MS) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function normalize(value: string) {
  return value.trim().toLowerCase();
}

function ordersForCustomer(customer: Customer, allOrders: Awaited<ReturnType<typeof getOrders>>["orders"]) {
  return allOrders.filter(
    (order) =>
      order.customerEmail.toLowerCase() === customer.email.toLowerCase() ||
      order.customerPhone.replace(/\s+/g, "") === customer.phone.replace(/\s+/g, ""),
  );
}

function summaryFor(customer: Customer, allOrders: Awaited<ReturnType<typeof getOrders>>["orders"]): CustomerSummary {
  const customerOrders = ordersForCustomer(customer, allOrders);
  // Refunded orders are tracked via paymentStatus; ensure refunded excluded.
  const eligible = customerOrders.filter(
    (order) => order.paymentStatus === "Paid" && order.orderStatus !== "Cancelled",
  );
  const totalSpent = eligible.reduce((sum, order) => sum + order.total, 0);
  const orderCount = customerOrders.length;
  const averageOrderValue = eligible.length ? totalSpent / eligible.length : 0;
  const lastOrderDate =
    customerOrders.length > 0
      ? customerOrders
          .map((order) => order.createdAt)
          .sort()
          .at(-1) ?? null
      : null;

  return {
    customer,
    orderCount,
    totalSpent: Math.round(totalSpent * 100) / 100,
    averageOrderValue: Math.round(averageOrderValue * 100) / 100,
    lastOrderDate,
  };
}

export async function getCustomers(filters: CustomerFilters = {}) {
  await delay();
  const { search = "", from, to, hasOrders = "all", sort = "joinDate", dir = "desc", page = 1, pageSize = 10 } = filters;

  const ordersResult = await getOrders({ pageSize: 1000 });
  const allOrders = ordersResult.orders;

  let summaries = MOCK_CUSTOMERS.map((customer) => summaryFor(customer, allOrders));

  if (search.trim()) {
    const q = normalize(search);
    summaries = summaries.filter(({ customer }) =>
      customer.name.toLowerCase().includes(q) ||
      customer.email.toLowerCase().includes(q) ||
      customer.phone.replace(/\s+/g, "").toLowerCase().includes(q),
    );
  }

  if (from) {
    const start = new Date(`${from}T00:00:00+05:30`).getTime();
    summaries = summaries.filter(({ customer }) => new Date(customer.joinDate).getTime() >= start);
  }
  if (to) {
    const end = new Date(`${to}T23:59:59+05:30`).getTime();
    summaries = summaries.filter(({ customer }) => new Date(customer.joinDate).getTime() <= end);
  }

  if (hasOrders === "yes") {
    summaries = summaries.filter(({ orderCount }) => orderCount > 0);
  } else if (hasOrders === "no") {
    summaries = summaries.filter(({ orderCount }) => orderCount === 0);
  }

  summaries.sort((a, b) => {
    let diff = 0;
    if (sort === "orders") diff = a.orderCount - b.orderCount;
    else if (sort === "totalSpent") diff = a.totalSpent - b.totalSpent;
    else diff = new Date(a.customer.joinDate).getTime() - new Date(b.customer.joinDate).getTime();
    return dir === "asc" ? diff : -diff;
  });

  const total = summaries.length;
  const safePage = Math.max(1, page);
  const start = (safePage - 1) * pageSize;
  const paged = summaries.slice(start, start + pageSize);

  return { customers: paged, total, page: safePage, pageSize };
}

export async function getCustomer(id: string) {
  await delay(120);
  const customer = MOCK_CUSTOMERS.find((entry) => entry.id === id);
  if (!customer) return null;
  const ordersResult = await getOrders({ pageSize: 1000 });
  return { customer, summary: summaryFor(customer, ordersResult.orders) };
}

export async function getCustomerOrders(customer: Customer) {
  await delay(120);
  const ordersResult = await getOrders({ pageSize: 1000 });
  return ordersResult.orders
    .filter(
      (order) =>
        order.customerEmail.toLowerCase() === customer.email.toLowerCase() ||
        order.customerPhone.replace(/\s+/g, "") === customer.phone.replace(/\s+/g, ""),
    )
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}
