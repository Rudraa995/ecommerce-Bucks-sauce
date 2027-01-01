import { formatINR, formatNumber } from "@/lib/admin/format";
import type {
  AdminActivity,
  AdminCategory,
  AdminCustomer,
  AdminOrder,
  AdminProduct,
  DashboardStat,
  OrderStatusSlice,
  RevenuePoint,
  RevenueRange,
  SalesOverview,
} from "@/lib/admin/types";

/* -------------------------------------------------------------------------- */
/*  Dashboard statistics                                                      */
/* -------------------------------------------------------------------------- */

export const DASHBOARD_STATS: DashboardStat[] = [
  {
    id: "revenue",
    title: "Total Revenue",
    value: formatINR(486220),
    change: 12.8,
    supporting: "vs previous period",
  },
  {
    id: "orders",
    title: "Total Orders",
    value: formatNumber(1284),
    change: 8.4,
    supporting: "vs previous period",
  },
  {
    id: "products",
    title: "Total Products",
    value: "12",
    supporting: "9 active products",
  },
  {
    id: "customers",
    title: "Total Customers",
    value: formatNumber(842),
    change: 5.6,
    supporting: "vs previous period",
  },
  {
    id: "pending",
    title: "Pending Orders",
    value: "18",
    supporting: "Requires attention",
    warning: true,
  },
  {
    id: "lowStock",
    title: "Low Stock Products",
    value: "4",
    supporting: "Restock soon",
    warning: true,
  },
];

/* -------------------------------------------------------------------------- */
/*  Revenue analytics                                                         */
/* -------------------------------------------------------------------------- */

export const REVENUE_RANGES: RevenueRange[] = [
  { key: "today", label: "Today", description: "Hourly revenue" },
  { key: "7d", label: "Last 7 Days", description: "Daily revenue" },
  { key: "30d", label: "Last 30 Days", description: "Daily revenue" },
  { key: "year", label: "This Year", description: "Monthly revenue" },
];

function attachPrevious(
  points: Array<Omit<RevenuePoint, "previousRevenue">>,
): RevenuePoint[] {
  return points.map((point, index) => ({
    ...point,
    // Deterministic comparison series roughly 9–13% below the current period.
    previousRevenue: Math.round(point.revenue * (0.87 + (index % 5) * 0.01)),
  }));
}

const TODAY_REVENUE = [640, 880, 1120, 1460, 1980, 2240, 1560, 1320, 1740, 2380, 2760, 2340];
const TODAY_ORDERS = [2, 2, 3, 4, 5, 6, 4, 3, 5, 6, 7, 6];
const TODAY_LABELS = [
  "9 AM",
  "10 AM",
  "11 AM",
  "12 PM",
  "1 PM",
  "2 PM",
  "3 PM",
  "4 PM",
  "5 PM",
  "6 PM",
  "7 PM",
  "8 PM",
];

const LAST_7_DAYS = [
  { label: "Dec 26", revenue: 16400, orders: 43 },
  { label: "Dec 27", revenue: 17850, orders: 47 },
  { label: "Dec 28", revenue: 15200, orders: 40 },
  { label: "Dec 29", revenue: 19300, orders: 51 },
  { label: "Dec 30", revenue: 21100, orders: 56 },
  { label: "Dec 31", revenue: 24800, orders: 65 },
  { label: "Jan 1", revenue: 20420, orders: 54 },
];

const LAST_30_DAY_VALUES = [
  12600, 13900, 12300, 14600, 15200, 13200, 16200, 17400, 14000, 13000, 14900,
  18900, 16700, 15500, 14400, 16800, 18200, 15600, 13400, 13800, 19700, 17600,
  16400, 15200, 17200, 21000, 18600, 17400, 22100, 20420,
];

const LAST_30_DAY_LABELS = Array.from({ length: 30 }, (_, index) => {
  const date = new Date(Date.UTC(2026, 11, 3 + index));
  const month = date.toLocaleString("en-US", {
    month: "short",
    timeZone: "UTC",
  });
  return `${month} ${date.getUTCDate()}`;
});

const LAST_30_DAYS = LAST_30_DAY_VALUES.map((revenue, index) => ({
  label: LAST_30_DAY_LABELS[index],
  revenue,
  orders: Math.round(revenue / 379),
}));

const THIS_YEAR_VALUES = [
  248000, 262000, 289000, 274000, 318000, 342000, 365000, 389000, 402000,
  431000, 468000, 512000,
];
const THIS_YEAR_LABELS = [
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
const THIS_YEAR = THIS_YEAR_VALUES.map((revenue, index) => ({
  label: THIS_YEAR_LABELS[index],
  revenue,
  orders: Math.round(revenue / 379),
}));

export const REVENUE_DATA: Record<
  "today" | "7d" | "30d" | "year",
  RevenuePoint[]
> = {
  today: attachPrevious(
    TODAY_LABELS.map((label, index) => ({
      label,
      revenue: TODAY_REVENUE[index],
      orders: TODAY_ORDERS[index],
    })),
  ),
  "7d": attachPrevious(LAST_7_DAYS),
  "30d": attachPrevious(LAST_30_DAYS),
  year: attachPrevious(THIS_YEAR),
};

/* -------------------------------------------------------------------------- */
/*  Sales overview                                                            */
/* -------------------------------------------------------------------------- */

export const SALES_OVERVIEW: SalesOverview = {
  totalSales: 486220,
  totalOrders: 1284,
  averageOrderValue: 379,
  productsSold: 3412,
  revenueGrowth: 12.8,
};

/* -------------------------------------------------------------------------- */
/*  Orders                                                                    */
/* -------------------------------------------------------------------------- */

export const RECENT_ORDERS: AdminOrder[] = [
  {
    id: "BS-1042",
    customerName: "Aarav Sharma",
    customerEmail: "aarav.sharma@example.com",
    date: "2027-01-01T10:42:00+05:30",
    items: 2,
    total: 400,
    paymentMethod: "UPI",
    paymentStatus: "Paid",
    orderStatus: "Pending",
  },
  {
    id: "BS-1041",
    customerName: "Diya Patel",
    customerEmail: "diya.patel@example.com",
    date: "2027-01-01T09:58:00+05:30",
    items: 1,
    total: 200,
    paymentMethod: "Credit Card",
    paymentStatus: "Paid",
    orderStatus: "Confirmed",
  },
  {
    id: "BS-1040",
    customerName: "Kabir Mehta",
    customerEmail: "kabir.mehta@example.com",
    date: "2027-01-01T09:12:00+05:30",
    items: 3,
    total: 550,
    paymentMethod: "UPI",
    paymentStatus: "Paid",
    orderStatus: "Processing",
  },
  {
    id: "BS-1039",
    customerName: "Ananya Iyer",
    customerEmail: "ananya.iyer@example.com",
    date: "2026-12-31T20:45:00+05:30",
    items: 2,
    total: 400,
    paymentMethod: "Cash on Delivery",
    paymentStatus: "Pending",
    orderStatus: "Pending",
  },
  {
    id: "BS-1038",
    customerName: "Rohan Verma",
    customerEmail: "rohan.verma@example.com",
    date: "2026-12-31T19:20:00+05:30",
    items: 4,
    total: 750,
    paymentMethod: "Credit Card",
    paymentStatus: "Paid",
    orderStatus: "Shipped",
  },
  {
    id: "BS-1037",
    customerName: "Ishita Nair",
    customerEmail: "ishita.nair@example.com",
    date: "2026-12-31T17:36:00+05:30",
    items: 1,
    total: 200,
    paymentMethod: "UPI",
    paymentStatus: "Paid",
    orderStatus: "Delivered",
  },
  {
    id: "BS-1036",
    customerName: "Vivaan Reddy",
    customerEmail: "vivaan.reddy@example.com",
    date: "2026-12-31T14:18:00+05:30",
    items: 3,
    total: 550,
    paymentMethod: "Net Banking",
    paymentStatus: "Refunded",
    orderStatus: "Cancelled",
  },
  {
    id: "BS-1035",
    customerName: "Meera Joshi",
    customerEmail: "meera.joshi@example.com",
    date: "2026-12-31T11:05:00+05:30",
    items: 2,
    total: 400,
    paymentMethod: "UPI",
    paymentStatus: "Paid",
    orderStatus: "Delivered",
  },
  {
    id: "BS-1034",
    customerName: "Arjun Kulkarni",
    customerEmail: "arjun.kulkarni@example.com",
    date: "2026-12-30T21:40:00+05:30",
    items: 6,
    total: 1100,
    paymentMethod: "Credit Card",
    paymentStatus: "Paid",
    orderStatus: "Shipped",
  },
  {
    id: "BS-1033",
    customerName: "Sneha Desai",
    customerEmail: "sneha.desai@example.com",
    date: "2026-12-30T18:12:00+05:30",
    items: 1,
    total: 200,
    paymentMethod: "Debit Card",
    paymentStatus: "Failed",
    orderStatus: "Cancelled",
  },
  {
    id: "BS-1032",
    customerName: "Aditya Rao",
    customerEmail: "aditya.rao@example.com",
    date: "2026-12-30T15:24:00+05:30",
    items: 2,
    total: 400,
    paymentMethod: "UPI",
    paymentStatus: "Paid",
    orderStatus: "Delivered",
  },
  {
    id: "BS-1031",
    customerName: "Nisha Gupta",
    customerEmail: "nisha.gupta@example.com",
    date: "2026-12-30T10:54:00+05:30",
    items: 3,
    total: 550,
    paymentMethod: "Cash on Delivery",
    paymentStatus: "Pending",
    orderStatus: "Confirmed",
  },
  {
    id: "BS-1030",
    customerName: "Karan Malhotra",
    customerEmail: "karan.malhotra@example.com",
    date: "2026-12-29T20:10:00+05:30",
    items: 4,
    total: 750,
    paymentMethod: "Credit Card",
    paymentStatus: "Paid",
    orderStatus: "Delivered",
  },
  {
    id: "BS-1029",
    customerName: "Tanvi Shah",
    customerEmail: "tanvi.shah@example.com",
    date: "2026-12-29T16:47:00+05:30",
    items: 1,
    total: 200,
    paymentMethod: "UPI",
    paymentStatus: "Refunded",
    orderStatus: "Cancelled",
  },
  {
    id: "BS-1028",
    customerName: "Yash Choudhary",
    customerEmail: "yash.choudhary@example.com",
    date: "2026-12-29T12:32:00+05:30",
    items: 2,
    total: 400,
    paymentMethod: "Net Banking",
    paymentStatus: "Paid",
    orderStatus: "Processing",
  },
  {
    id: "BS-1027",
    customerName: "Riya Kapoor",
    customerEmail: "riya.kapoor@example.com",
    date: "2026-12-28T19:05:00+05:30",
    items: 5,
    total: 950,
    paymentMethod: "Credit Card",
    paymentStatus: "Paid",
    orderStatus: "Shipped",
  },
  {
    id: "BS-1026",
    customerName: "Rohan Verma",
    customerEmail: "rohan.verma@example.com",
    date: "2026-12-28T13:26:00+05:30",
    items: 2,
    total: 400,
    paymentMethod: "UPI",
    paymentStatus: "Paid",
    orderStatus: "Delivered",
  },
  {
    id: "BS-1025",
    customerName: "Diya Patel",
    customerEmail: "diya.patel@example.com",
    date: "2026-12-28T09:15:00+05:30",
    items: 3,
    total: 550,
    paymentMethod: "UPI",
    paymentStatus: "Paid",
    orderStatus: "Confirmed",
  },
];

export const ORDER_STATUS_SLICES: OrderStatusSlice[] = [
  { status: "Pending", count: 18, color: "#E3A018" },
  { status: "Confirmed", count: 64, color: "#4C7EA8" },
  { status: "Processing", count: 92, color: "#7C5CBF" },
  { status: "Shipped", count: 156, color: "#2F7D8C" },
  { status: "Delivered", count: 918, color: "#2F6B3A" },
  { status: "Cancelled", count: 36, color: "#B3261E" },
];

/* -------------------------------------------------------------------------- */
/*  Products & categories                                                     */
/* -------------------------------------------------------------------------- */

export const LOW_STOCK_THRESHOLD = 15;

export const BEST_SELLING_PRODUCTS: AdminProduct[] = [
  {
    id: "smoked-peach-01",
    name: "Smoked Peach Chipotle",
    sku: "BS-SPC-500",
    category: "BBQ Sauces",
    price: 200,
    image: "/images/processed/peach1.png",
    unitsSold: 820,
    revenue: 164000,
    stock: 64,
    active: true,
  },
  {
    id: "crushed-pineapple-02",
    name: "Crushed Pineapple Sriracha",
    sku: "BS-CPS-500",
    category: "Hot Sauces",
    price: 200,
    image: "/images/processed/pineapple1.png",
    unitsSold: 712,
    revenue: 142400,
    stock: 48,
    active: true,
  },
  {
    id: "crushed-habanero-03",
    name: "Crushed Habanero Garlic",
    sku: "BS-CHG-500",
    category: "Hot Sauces",
    price: 200,
    image: "/images/processed/h1.png",
    unitsSold: 644,
    revenue: 128800,
    stock: 12,
    active: true,
  },
  {
    id: "crushed-cherry-04",
    name: "Crushed Cherry Garlic",
    sku: "BS-CCG-500",
    category: "Fruit & Chilli",
    price: 200,
    image: "/images/processed/cherry1.png",
    unitsSold: 568,
    revenue: 113600,
    stock: 9,
    active: true,
  },
  {
    id: "full-lineup-4pk",
    name: "The Full Lineup (4-Pack)",
    sku: "BS-BND-4PK",
    category: "Combo Packs",
    price: 750,
    image: "/images/processed/jar-peach-chipotle-cutout.png",
    unitsSold: 208,
    revenue: 156000,
    stock: 18,
    active: true,
  },
  {
    id: "smoky-duo-2pk",
    name: "Smoky Duo Pack",
    sku: "BS-BND-2PK",
    category: "Combo Packs",
    price: 380,
    image: "/images/processed/peach2.png",
    unitsSold: 180,
    revenue: 68400,
    stock: 7,
    active: true,
  },
  {
    id: "fiery-trio-3pk",
    name: "Fiery Trio Pack",
    sku: "BS-BND-3PK",
    category: "Combo Packs",
    price: 550,
    image: "/images/processed/h2.png",
    unitsSold: 152,
    revenue: 83600,
    stock: 22,
    active: true,
  },
  {
    id: "cherry-gift-box",
    name: "Cherry Garlic Gift Box",
    sku: "BS-BND-GIFT",
    category: "Combo Packs",
    price: 640,
    image: "/images/processed/cherry2.png",
    unitsSold: 128,
    revenue: 81920,
    stock: 5,
    active: true,
  },
];

export const TOP_CATEGORIES: AdminCategory[] = [
  {
    id: "bbq-sauces",
    name: "BBQ Sauces",
    products: 3,
    unitsSold: 1248,
    revenue: 268400,
    contribution: 34,
    color: "#E3A018",
  },
  {
    id: "hot-sauces",
    name: "Hot Sauces",
    products: 3,
    unitsSold: 1096,
    revenue: 230100,
    contribution: 29,
    color: "#2F6B3A",
  },
  {
    id: "fruit-chilli",
    name: "Fruit & Chilli",
    products: 2,
    unitsSold: 728,
    revenue: 152800,
    contribution: 18,
    color: "#C2603C",
  },
  {
    id: "combo-packs",
    name: "Combo Packs",
    products: 4,
    unitsSold: 340,
    revenue: 146200,
    contribution: 19,
    color: "#5C5347",
  },
];

/* -------------------------------------------------------------------------- */
/*  Customers                                                                 */
/* -------------------------------------------------------------------------- */

export const CUSTOMERS: AdminCustomer[] = [
  {
    id: "CUS-001",
    name: "Aarav Sharma",
    email: "aarav.sharma@example.com",
    phone: "+91 98765 43210",
    orders: 6,
    totalSpent: 2850,
    joined: "Aug 12, 2026",
  },
  {
    id: "CUS-002",
    name: "Diya Patel",
    email: "diya.patel@example.com",
    phone: "+91 98240 11223",
    orders: 4,
    totalSpent: 1550,
    joined: "Sep 3, 2026",
  },
  {
    id: "CUS-003",
    name: "Kabir Mehta",
    email: "kabir.mehta@example.com",
    phone: "+91 99870 66554",
    orders: 3,
    totalSpent: 1250,
    joined: "Sep 18, 2026",
  },
  {
    id: "CUS-004",
    name: "Ananya Iyer",
    email: "ananya.iyer@example.com",
    phone: "+91 90030 77881",
    orders: 2,
    totalSpent: 800,
    joined: "Oct 6, 2026",
  },
  {
    id: "CUS-005",
    name: "Rohan Verma",
    email: "rohan.verma@example.com",
    phone: "+91 98110 34567",
    orders: 5,
    totalSpent: 2150,
    joined: "Oct 21, 2026",
  },
  {
    id: "CUS-006",
    name: "Ishita Nair",
    email: "ishita.nair@example.com",
    phone: "+91 97170 88990",
    orders: 2,
    totalSpent: 600,
    joined: "Nov 9, 2026",
  },
  {
    id: "CUS-007",
    name: "Vivaan Reddy",
    email: "vivaan.reddy@example.com",
    phone: "+91 98490 22334",
    orders: 3,
    totalSpent: 1150,
    joined: "Nov 27, 2026",
  },
  {
    id: "CUS-008",
    name: "Meera Joshi",
    email: "meera.joshi@example.com",
    phone: "+91 99300 55667",
    orders: 1,
    totalSpent: 400,
    joined: "Dec 14, 2026",
  },
];

/* -------------------------------------------------------------------------- */
/*  Recent activity                                                           */
/* -------------------------------------------------------------------------- */

export const RECENT_ACTIVITIES: AdminActivity[] = [
  {
    id: "act-01",
    type: "order",
    title: "New order received",
    description: "Order BS-1042 placed by Aarav Sharma for ₹400 via UPI.",
    date: "Jan 1, 2027",
    time: "10:42 AM",
    tone: "success",
    indicator: "New",
  },
  {
    id: "act-02",
    type: "stock",
    title: "Product stock updated",
    description: "Crushed Cherry Garlic inventory was reduced to 9 units.",
    date: "Jan 1, 2027",
    time: "10:15 AM",
    tone: "warning",
    indicator: "Low stock",
  },
  {
    id: "act-03",
    type: "payment",
    title: "Payment completed",
    description: "Payment of ₹200 captured for order BS-1041 via credit card.",
    date: "Jan 1, 2027",
    time: "9:58 AM",
    tone: "success",
    indicator: "Paid",
  },
  {
    id: "act-04",
    type: "customer",
    title: "New customer registered",
    description: "Meera Joshi created an account and placed her first order.",
    date: "Dec 31, 2026",
    time: "11:05 AM",
    tone: "info",
    indicator: "New",
  },
  {
    id: "act-05",
    type: "status",
    title: "Order status changed",
    description: "Order BS-1037 moved from Shipped to Delivered.",
    date: "Dec 31, 2026",
    time: "9:40 AM",
    tone: "success",
    indicator: "Delivered",
  },
  {
    id: "act-06",
    type: "cancel",
    title: "Order cancelled",
    description: "Order BS-1036 was cancelled by the customer and refunded.",
    date: "Dec 31, 2026",
    time: "2:45 PM",
    tone: "danger",
    indicator: "Cancelled",
  },
  {
    id: "act-07",
    type: "product",
    title: "Product added",
    description: "The Full Lineup (4-Pack) was added to the combo packs catalog.",
    date: "Dec 30, 2026",
    time: "12:20 PM",
    tone: "neutral",
    indicator: "Catalog",
  },
];
