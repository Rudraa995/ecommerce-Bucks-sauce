import { authDatabase } from "@/lib/auth";
import type { Customer, CustomerAddress, CustomerFilters, CustomerSummary } from "@/lib/admin/customers/types";
import type { Order } from "@/lib/admin/orders/types";
import { listAdminOrders } from "./orders-repository";

type DbRow = Record<string, unknown>;

function rowToCustomer(row: DbRow): Customer {
  return {
    id: String(row.id),
    name: String(row.name ?? ""),
    email: String(row.email ?? ""),
    phone: String(row.phoneNumber ?? row.phone ?? ""),
    joinDate: new Date(String(row.createdAt ?? row.created_at ?? new Date())).toISOString(),
    addresses: [],
  };
}

function ordersForCustomer(customer: Customer, allOrders: Order[]) {
  return allOrders.filter(
    (o) =>
      o.customerEmail.toLowerCase() === customer.email.toLowerCase() ||
      (customer.phone && o.customerPhone.replace(/\s+/g, "") === customer.phone.replace(/\s+/g, "")),
  );
}

function summaryFor(customer: Customer, allOrders: Order[]): CustomerSummary {
  const customerOrders = ordersForCustomer(customer, allOrders);
  const eligible = customerOrders.filter((o) => o.paymentStatus === "Paid" && o.orderStatus !== "Cancelled");
  const totalSpent = eligible.reduce((s, o) => s + o.total, 0);
  const orderCount = customerOrders.length;
  const averageOrderValue = eligible.length ? totalSpent / eligible.length : 0;
  const lastOrderDate =
    customerOrders.length > 0
      ? customerOrders.map((o) => o.createdAt).sort().at(-1) ?? null
      : null;
  // addresses from orders
  const addrMap = new Map<string, CustomerAddress>();
  customerOrders.forEach((o, idx) => {
    const key = `${o.address.line1}|${o.address.city}|${o.address.pincode}`;
    if (!addrMap.has(key)) {
      addrMap.set(key, {
        id: `addr-${idx}`,
        line1: o.address.line1,
        line2: o.address.line2,
        city: o.address.city,
        state: o.address.state,
        pincode: o.address.pincode,
        country: "India",
        isDefault: addrMap.size === 0,
      });
    }
  });
  customer.addresses = Array.from(addrMap.values());
  return {
    customer,
    orderCount,
    totalSpent: Math.round(totalSpent * 100) / 100,
    averageOrderValue: Math.round(averageOrderValue * 100) / 100,
    lastOrderDate,
  };
}

export async function listAdminCustomers(filters: CustomerFilters = {}) {
  const { search = "", from, to, hasOrders = "all", sort = "joinDate", dir = "desc", page = 1, pageSize = 10 } = filters;
  const result = await authDatabase.query(`SELECT * FROM "user" ORDER BY "createdAt" DESC`);
  const users = result.rows as DbRow[];
  const customers: Customer[] = users.map(rowToCustomer);

  const ordersResult = await listAdminOrders({ pageSize: 10000 });
  const allOrders = ordersResult.orders;

  let summaries = customers.map((c) => summaryFor(c, allOrders));

  if (search.trim()) {
    const q = search.trim().toLowerCase();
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
  if (hasOrders === "yes") summaries = summaries.filter(({ orderCount }) => orderCount > 0);
  else if (hasOrders === "no") summaries = summaries.filter(({ orderCount }) => orderCount === 0);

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

export async function getAdminCustomer(id: string) {
  const result = await authDatabase.query(`SELECT * FROM "user" WHERE id = $1 LIMIT 1`, [id]);
  const row = result.rows[0] as DbRow | undefined;
  if (!row) return null;
  const customer = rowToCustomer(row);
  const ordersResult = await listAdminOrders({ pageSize: 10000 });
  const summary = summaryFor(customer, ordersResult.orders);
  return { customer: summary.customer, summary };
}

export async function getAdminCustomerOrders(customer: { email: string; phone: string }) {
  const ordersResult = await listAdminOrders({ pageSize: 10000 });
  return ordersResult.orders
    .filter((o) => o.customerEmail.toLowerCase() === customer.email.toLowerCase() || o.customerPhone.replace(/\s+/g, "") === customer.phone.replace(/\s+/g, ""))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}