export type OrderStatus = "Placed" | "Packed" | "Shipped" | "Delivered" | "Cancelled";

export type PaymentStatus = "Paid" | "Pending" | "Failed" | "Refunded";

export type OrderItem = {
  id: string;
  productId: string;
  name: string;
  image: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  lineTotal: number;
  currency: "INR";
};

export type ShippingDetails = {
  courier: string;
  trackingNumber: string;
  shippedAt: string;
};

export type RefundRecord = {
  id: string;
  amount: number;
  reason: string;
  createdAt: string;
};

export type StatusHistoryEntry = {
  status: OrderStatus;
  at: string;
};

export type OrderAddress = {
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
  country: "India";
};

export type Order = {
  id: string;
  orderNumber: string;
  createdAt: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  address: OrderAddress;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  currency: "INR";
  paymentMethod: "UPI" | "Card" | "Netbanking" | "Wallet";
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  razorpayOrderId: string | null;
  razorpayPaymentId: string | null;
  shipment: ShippingDetails | null;
  refunds: RefundRecord[];
  statusHistory: StatusHistoryEntry[];
};

export type OrderFilters = {
  search?: string;
  paymentStatus?: PaymentStatus | "All";
  orderStatus?: OrderStatus | "All";
  from?: string;
  to?: string;
  sort?: "date" | "total";
  dir?: "asc" | "desc";
  page?: number;
  pageSize?: number;
};
