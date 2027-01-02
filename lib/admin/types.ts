export type OrderStatus =
  | "Pending"
  | "Confirmed"
  | "Processing"
  | "Shipped"
  | "Delivered"
  | "Cancelled";

export type PaymentStatus = "Pending" | "Paid" | "Failed" | "Refunded";

export type PaymentMethod =
  | "UPI"
  | "Credit Card"
  | "Debit Card"
  | "Net Banking"
  | "Wallet"
  | "Cash on Delivery";

export type AdminOrder = {
  id: string;
  detailHref?: string;
  customerName: string;
  customerEmail: string;
  /** ISO timestamp in IST. */
  date: string;
  items: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
};

export type AdminProduct = {
  id: string;
  name: string;
  sku: string;
  category: string;
  price: number;
  image: string;
  unitsSold: number;
  revenue: number;
  stock: number;
  lowStockLimit?: number;
  active: boolean;
};

export type AdminCategory = {
  id: string;
  name: string;
  products: number;
  unitsSold: number;
  revenue: number;
  contribution: number;
  color: string;
};

export type AdminCustomer = {
  id: string;
  name: string;
  email: string;
  phone: string;
  orders: number;
  totalSpent: number;
  joined: string;
};

export type NotificationType = "order" | "stock" | "payment" | "cancelled";

export type AdminNotification = {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  date: string;
  time: string;
  read: boolean;
};

export type ActivityType =
  | "order"
  | "stock"
  | "customer"
  | "status"
  | "product"
  | "payment"
  | "cancel";

export type ActivityTone = "success" | "warning" | "info" | "danger" | "neutral";

export type AdminActivity = {
  id: string;
  type: ActivityType;
  title: string;
  description: string;
  date: string;
  time: string;
  tone: ActivityTone;
  indicator: string;
};

export type OrderStatusSlice = {
  status: OrderStatus;
  count: number;
  color: string;
};

export type RevenuePoint = {
  label: string;
  revenue: number;
  previousRevenue: number;
  orders: number;
};

export type RevenueRangeKey = "today" | "7d" | "30d" | "year";

export type RevenueRange = {
  key: RevenueRangeKey;
  label: string;
  description: string;
};

export type DashboardStatId =
  | "revenue"
  | "orders"
  | "products"
  | "customers"
  | "pending"
  | "lowStock";

export type DashboardStat = {
  id: DashboardStatId;
  title: string;
  value: string;
  change?: number;
  supporting: string;
  warning?: boolean;
};

export type SalesOverview = {
  totalSales: number;
  totalOrders: number;
  averageOrderValue: number;
  productsSold: number;
  revenueGrowth: number;
};
