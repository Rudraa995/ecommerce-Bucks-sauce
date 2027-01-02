import { getCategories } from "@/lib/admin/categories/categories-service";
import { getCustomers } from "@/lib/admin/customers/customers-service";
import { getOrders } from "@/lib/admin/orders/orders-service";
import type { Order } from "@/lib/admin/orders/types";
import { getProducts } from "@/lib/admin/products/products-service";
import type { AdminProduct as CatalogProduct } from "@/lib/admin/products/types";
import { formatINR, formatNumber, formatOrderDate, formatOrderTime } from "@/lib/admin/format";
import type {
  ActivityTone,
  ActivityType,
  AdminActivity,
  AdminCategory,
  AdminOrder,
  AdminProduct,
  DashboardStat,
  OrderStatus,
  OrderStatusSlice,
  PaymentMethod,
  RevenuePoint,
  RevenueRange,
  RevenueRangeKey,
  SalesOverview,
} from "@/lib/admin/types";

export const REVENUE_RANGES: RevenueRange[] = [
  { key: "today", label: "Today", description: "Hourly revenue" },
  { key: "7d", label: "Last 7 Days", description: "Daily revenue" },
  { key: "30d", label: "Last 30 Days", description: "Daily revenue" },
  { key: "year", label: "This Year", description: "Monthly revenue" },
];

export type DashboardData = {
  stats: DashboardStat[];
  revenue: Record<RevenueRangeKey, RevenuePoint[]>;
  overview: SalesOverview;
  hasComparison: boolean;
  recentOrders: AdminOrder[];
  orderStatusSlices: OrderStatusSlice[];
  bestSellingProducts: AdminProduct[];
  topCategories: AdminCategory[];
  recentActivities: AdminActivity[];
};

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const MONTH_LABELS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const DASHBOARD_STATUS_MAP: Record<string, OrderStatus> = {
  Placed: "Pending",
  Packed: "Confirmed",
  Shipped: "Shipped",
  Delivered: "Delivered",
  Cancelled: "Cancelled",
};

const STATUS_COLORS: Record<OrderStatus, string> = {
  Pending: "#C9821B",
  Confirmed: "#356F97",
  Processing: "#6B4EA8",
  Shipped: "#2F6BB9",
  Delivered: "#2F6B3A",
  Cancelled: "#B3261E",
};

const CATEGORY_COLORS = ["#2F6B3A", "#C9821B", "#356F97", "#6B4EA8", "#B3261E"];

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function toIstParts(value: string | number) {
  const date = new Date(new Date(value).getTime() + IST_OFFSET_MS);
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth(),
    day: date.getUTCDate(),
    hour: date.getUTCHours(),
  };
}

function dayKey(year: number, month: number, day: number) {
  return `${year}-${pad(month + 1)}-${pad(day)}`;
}

function utcDateFromParts(year: number, month: number, day: number) {
  return new Date(Date.UTC(year, month, day));
}

function todayIstDate() {
  const parts = toIstParts(Date.now());
  return utcDateFromParts(parts.year, parts.month, parts.day);
}

function keyFromUtcDate(date: Date) {
  return dayKey(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

function formatDayLabel(date: Date) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function formatHourLabel(hour: number) {
  if (hour === 0) return "12 AM";
  if (hour < 12) return `${hour} AM`;
  if (hour === 12) return "12 PM";
  return `${hour - 12} PM`;
}

function isRevenueOrder(order: Order) {
  return order.paymentStatus === "Paid" && order.orderStatus !== "Cancelled";
}

function mapPaymentMethod(method: Order["paymentMethod"]): PaymentMethod {
  if (method === "Card") return "Credit Card";
  if (method === "Netbanking") return "Net Banking";
  if (method === "Wallet") return "Wallet";
  return "UPI";
}

function mapOrderStatus(status: Order["orderStatus"]): OrderStatus {
  return DASHBOARD_STATUS_MAP[status] ?? "Pending";
}

function summarizeByDay(orders: Order[]) {
  const map = new Map<string, { revenue: number; orders: number }>();
  for (const order of orders) {
    const parts = toIstParts(order.createdAt);
    const key = dayKey(parts.year, parts.month, parts.day);
    const entry = map.get(key) ?? { revenue: 0, orders: 0 };
    entry.orders += 1;
    if (isRevenueOrder(order)) entry.revenue += order.total;
    map.set(key, entry);
  }
  return map;
}

function summarizeByHour(orders: Order[]) {
  const map = new Map<string, { revenue: number; orders: number }>();
  for (const order of orders) {
    const parts = toIstParts(order.createdAt);
    const key = `${dayKey(parts.year, parts.month, parts.day)}|${parts.hour}`;
    const entry = map.get(key) ?? { revenue: 0, orders: 0 };
    entry.orders += 1;
    if (isRevenueOrder(order)) entry.revenue += order.total;
    map.set(key, entry);
  }
  return map;
}

function summarizeByMonth(orders: Order[]) {
  const map = new Map<string, { revenue: number; orders: number }>();
  for (const order of orders) {
    const parts = toIstParts(order.createdAt);
    const key = `${parts.year}-${pad(parts.month)}`;
    const entry = map.get(key) ?? { revenue: 0, orders: 0 };
    entry.orders += 1;
    if (isRevenueOrder(order)) entry.revenue += order.total;
    map.set(key, entry);
  }
  return map;
}

function hasActivity(points: RevenuePoint[]) {
  return points.some(
    (point) => point.revenue > 0 || point.orders > 0 || point.previousRevenue > 0,
  );
}

function buildRevenueData(orders: Order[]): Record<RevenueRangeKey, RevenuePoint[]> {
  if (orders.length === 0) {
    return { today: [], "7d": [], "30d": [], year: [] };
  }

  const today = todayIstDate();
  const dayMap = summarizeByDay(orders);
  const hourMap = summarizeByHour(orders);
  const monthMap = summarizeByMonth(orders);
  const currentParts = toIstParts(Date.now());

  const todayPoints: RevenuePoint[] = [];
  const yesterday = new Date(today.getTime() - DAY_MS);
  const todayKey = keyFromUtcDate(today);
  const yesterdayKey = keyFromUtcDate(yesterday);
  for (let hour = 9; hour <= 20; hour += 1) {
    const current = hourMap.get(`${todayKey}|${hour}`) ?? { revenue: 0, orders: 0 };
    const previous = hourMap.get(`${yesterdayKey}|${hour}`);
    todayPoints.push({
      label: formatHourLabel(hour),
      revenue: current.revenue,
      orders: current.orders,
      previousRevenue: previous?.revenue ?? 0,
    });
  }

  const buildDailyRange = (days: number) => {
    const points: RevenuePoint[] = [];
    for (let index = 0; index < days; index += 1) {
      const currentDate = new Date(today.getTime() - (days - 1 - index) * DAY_MS);
      const previousDate = new Date(currentDate.getTime() - days * DAY_MS);
      const current = dayMap.get(keyFromUtcDate(currentDate)) ?? { revenue: 0, orders: 0 };
      const previous = dayMap.get(keyFromUtcDate(previousDate));
      points.push({
        label: formatDayLabel(currentDate),
        revenue: current.revenue,
        orders: current.orders,
        previousRevenue: previous?.revenue ?? 0,
      });
    }
    return points;
  };

  const yearPoints: RevenuePoint[] = [];
  for (let month = 0; month < 12; month += 1) {
    const current = monthMap.get(`${currentParts.year}-${pad(month)}`) ?? {
      revenue: 0,
      orders: 0,
    };
    const previous = monthMap.get(`${currentParts.year - 1}-${pad(month)}`);
    yearPoints.push({
      label: MONTH_LABELS[month],
      revenue: current.revenue,
      orders: current.orders,
      previousRevenue: previous?.revenue ?? 0,
    });
  }

  const range7d = buildDailyRange(7);
  const range30d = buildDailyRange(30);

  return {
    today: hasActivity(todayPoints) ? todayPoints : [],
    "7d": hasActivity(range7d) ? range7d : [],
    "30d": hasActivity(range30d) ? range30d : [],
    year: hasActivity(yearPoints) ? yearPoints : [],
  };
}

function buildOrderStatusSlices(orders: Order[]): OrderStatusSlice[] {
  const counts = new Map<OrderStatus, number>();
  for (const order of orders) {
    const status = mapOrderStatus(order.orderStatus);
    counts.set(status, (counts.get(status) ?? 0) + 1);
  }
  const order: OrderStatus[] = [
    "Pending",
    "Confirmed",
    "Processing",
    "Shipped",
    "Delivered",
    "Cancelled",
  ];
  return order
    .filter((status) => (counts.get(status) ?? 0) > 0)
    .map((status) => ({
      status,
      count: counts.get(status) ?? 0,
      color: STATUS_COLORS[status],
    }));
}

function buildBestSellingProducts(
  orders: Order[],
  products: CatalogProduct[],
  categoryNames: Map<string, string>,
): AdminProduct[] {
  const performance = new Map<string, { name: string; units: number; revenue: number }>();
  for (const order of orders) {
    if (!isRevenueOrder(order)) continue;
    for (const item of order.items) {
      const entry = performance.get(item.productId) ?? {
        name: item.name,
        units: 0,
        revenue: 0,
      };
      entry.units += item.quantity;
      entry.revenue += item.lineTotal;
      performance.set(item.productId, entry);
    }
  }

  return Array.from(performance.entries())
    .map(([productId, stats]) => {
      const product = products.find((entry) => entry.id === productId);
      const category =
        product && product.categoryIds.length > 0
          ? product.categoryIds
              .map((id) => categoryNames.get(id))
              .filter((name): name is string => Boolean(name))
              .join(", ")
          : "";
      const mainImage =
        product?.images[product.mainImageIndex]?.url ?? product?.images[0]?.url ?? "";
      return {
        id: productId,
        name: product?.name ?? stats.name,
        sku: product?.sku ?? productId,
        category: category || "Uncategorised",
        price: product?.price ?? 0,
        image: mainImage,
        unitsSold: stats.units,
        revenue: stats.revenue,
        stock: product?.stock ?? 0,
        lowStockLimit: product?.lowStockLimit,
        active: product?.status === "Active",
      };
    })
    .sort((a, b) => b.unitsSold - a.unitsSold || b.revenue - a.revenue)
    .slice(0, 5);
}

function buildTopCategories(
  orders: Order[],
  products: CatalogProduct[],
  categories: Array<{ id: string; name: string; productCount: number }>,
): AdminCategory[] {
  const productById = new Map(products.map((product) => [product.id, product]));
  const performance = new Map<string, { units: number; revenue: number }>();

  for (const order of orders) {
    if (!isRevenueOrder(order)) continue;
    for (const item of order.items) {
      const product = productById.get(item.productId);
      if (!product) continue;
      for (const categoryId of product.categoryIds) {
        const entry = performance.get(categoryId) ?? { units: 0, revenue: 0 };
        entry.units += item.quantity;
        entry.revenue += item.lineTotal;
        performance.set(categoryId, entry);
      }
    }
  }

  const totalRevenue = Array.from(performance.values()).reduce(
    (sum, entry) => sum + entry.revenue,
    0,
  );

  return categories
    .map((category, index) => {
      const stats = performance.get(category.id) ?? { units: 0, revenue: 0 };
      return {
        id: category.id,
        name: category.name,
        products: category.productCount,
        unitsSold: stats.units,
        revenue: stats.revenue,
        contribution:
          totalRevenue > 0
            ? Math.round((stats.revenue / totalRevenue) * 1000) / 10
            : 0,
        color: CATEGORY_COLORS[index % CATEGORY_COLORS.length],
      };
    })
    .filter((category) => category.revenue > 0 || category.unitsSold > 0)
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5);
}

function activityMeta(status: Order["orderStatus"]): {
  type: ActivityType;
  tone: ActivityTone;
  title: (order: Order) => string;
  indicator: string;
} {
  switch (status) {
    case "Delivered":
      return {
        type: "status",
        tone: "success",
        title: (order) => `Order ${order.orderNumber} delivered`,
        indicator: "Delivered",
      };
    case "Shipped":
      return {
        type: "status",
        tone: "info",
        title: (order) => `Order ${order.orderNumber} shipped`,
        indicator: "Shipped",
      };
    case "Cancelled":
      return {
        type: "cancel",
        tone: "danger",
        title: (order) => `Order ${order.orderNumber} cancelled`,
        indicator: "Cancelled",
      };
    case "Packed":
      return {
        type: "order",
        tone: "neutral",
        title: (order) => `Order ${order.orderNumber} packed`,
        indicator: "Packed",
      };
    default:
      return {
        type: "order",
        tone: "warning",
        title: (order) => `Order ${order.orderNumber} placed`,
        indicator: "Placed",
      };
  }
}

function buildActivities(orders: Order[]): AdminActivity[] {
  const entries: Array<{ at: string; activity: AdminActivity }> = [];

  for (const order of orders) {
    const history =
      order.statusHistory.length > 0
        ? order.statusHistory
        : [{ status: order.orderStatus, at: order.createdAt }];
    for (const entry of history) {
      const meta = activityMeta(entry.status);
      entries.push({
        at: entry.at,
        activity: {
          id: `activity-${order.id}-${entry.status}-${entry.at}`,
          type: meta.type,
          title: meta.title(order),
          description: `${order.customerName} · ${formatINR(order.total)} · ${order.paymentMethod}`,
          date: formatOrderDate(entry.at),
          time: formatOrderTime(entry.at),
          tone: meta.tone,
          indicator: meta.indicator,
        },
      });
    }
  }

  return entries
    .filter((entry) => !Number.isNaN(new Date(entry.at).getTime()))
    .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
    .slice(0, 8)
    .map((entry) => entry.activity);
}

function buildSalesOverview(orders: Order[]): {
  overview: SalesOverview;
  hasComparison: boolean;
} {
  const paidOrders = orders.filter(isRevenueOrder);
  const totalSales = paidOrders.reduce((sum, order) => sum + order.total, 0);
  const totalOrders = orders.length;
  const productsSold = paidOrders.reduce(
    (sum, order) => sum + order.items.reduce((itemSum, item) => itemSum + item.quantity, 0),
    0,
  );
  const averageOrderValue = paidOrders.length > 0 ? totalSales / paidOrders.length : 0;

  const now = Date.now();
  const last30Start = now - 30 * DAY_MS;
  const previous30Start = now - 60 * DAY_MS;
  let current30 = 0;
  let previous30 = 0;
  for (const order of paidOrders) {
    const createdAt = new Date(order.createdAt).getTime();
    if (Number.isNaN(createdAt)) continue;
    if (createdAt >= last30Start && createdAt <= now) current30 += order.total;
    else if (createdAt >= previous30Start && createdAt < last30Start) {
      previous30 += order.total;
    }
  }

  const hasComparison = previous30 > 0;
  const revenueGrowth = hasComparison
    ? Math.round(((current30 - previous30) / previous30) * 1000) / 10
    : 0;

  return {
    overview: {
      totalSales: Math.round(totalSales * 100) / 100,
      totalOrders,
      averageOrderValue: Math.round(averageOrderValue * 100) / 100,
      productsSold,
      revenueGrowth,
    },
    hasComparison,
  };
}

export async function getDashboardData(): Promise<DashboardData> {
  const [products, ordersResult, customersResult, categories] = await Promise.all([
    getProducts({}),
    getOrders({ pageSize: 10000 }),
    getCustomers({ pageSize: 1 }),
    getCategories({}),
  ]);

  const orders = ordersResult.orders;
  const paidOrders = orders.filter(isRevenueOrder);
  const totalRevenue = paidOrders.reduce((sum, order) => sum + order.total, 0);
  const activeProducts = products.filter((product) => product.status === "Active").length;
  const outOfStock = products.filter((product) => product.stock <= 0).length;
  const lowStock = products.filter(
    (product) => product.stock > 0 && product.stock <= product.lowStockLimit,
  ).length;
  const pendingOrders = orders.filter(
    (order) => order.orderStatus === "Placed" || order.orderStatus === "Packed",
  ).length;
  const totalCustomers = customersResult.total;

  const stats: DashboardStat[] = [
    {
      id: "revenue",
      title: "Total Revenue",
      value: formatINR(totalRevenue),
      supporting: paidOrders.length > 0 ? "From paid orders" : "No orders yet",
    },
    {
      id: "orders",
      title: "Total Orders",
      value: formatNumber(orders.length),
      supporting: orders.length > 0 ? "All orders" : "No orders yet",
    },
    {
      id: "products",
      title: "Total Products",
      value: formatNumber(products.length),
      supporting: `${formatNumber(activeProducts)} active product${activeProducts === 1 ? "" : "s"}`,
    },
    {
      id: "customers",
      title: "Total Customers",
      value: formatNumber(totalCustomers),
      supporting: totalCustomers > 0 ? "Registered customers" : "No customers yet",
    },
    {
      id: "pending",
      title: "Pending Orders",
      value: formatNumber(pendingOrders),
      supporting: pendingOrders > 0 ? "Requires attention" : "No pending orders",
      warning: pendingOrders > 0,
    },
    {
      id: "lowStock",
      title: "Low Stock Products",
      value: formatNumber(lowStock),
      supporting:
        lowStock > 0
          ? "Restock soon"
          : outOfStock > 0
            ? `${formatNumber(outOfStock)} out of stock`
            : "No low stock",
      warning: lowStock > 0,
    },
  ];

  const categoryNames = new Map(categories.map((category) => [category.id, category.name]));
  const { overview, hasComparison } = buildSalesOverview(orders);

  const recentOrders: AdminOrder[] = [...orders]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 50)
    .map((order) => ({
      id: order.orderNumber,
      detailHref: `/admin/orders/${order.id}`,
      customerName: order.customerName,
      customerEmail: order.customerEmail,
      date: order.createdAt,
      items: order.items.reduce((sum, item) => sum + item.quantity, 0),
      total: order.total,
      paymentMethod: mapPaymentMethod(order.paymentMethod),
      paymentStatus: order.paymentStatus,
      orderStatus: mapOrderStatus(order.orderStatus),
    }));

  return {
    stats,
    revenue: buildRevenueData(orders),
    overview,
    hasComparison,
    recentOrders,
    orderStatusSlices: buildOrderStatusSlices(orders),
    bestSellingProducts: buildBestSellingProducts(orders, products, categoryNames),
    topCategories: buildTopCategories(orders, products, categories),
    recentActivities: buildActivities(orders),
  };
}
