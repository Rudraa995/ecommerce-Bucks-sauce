import type { OrderStatus, PaymentStatus as OrderPaymentStatus } from "@/lib/admin/orders/types";

export type PaymentMethod = "UPI" | "Card" | "Netbanking" | "Wallet";

export type PaymentStatus = "Captured" | "Pending" | "Failed" | "Refunded" | "PartiallyRefunded";

export type PaymentTimelineEntry = {
  status: string;
  at: string;
};

export type RefundRecord = {
  id: string;
  amount: number;
  reason: string;
  createdAt: string;
};

export type Payment = {
  id: string;
  paymentId: string;
  razorpayOrderId: string | null;
  orderId: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  createdAt: string;
  capturedAt: string | null;
  failedAt: string | null;
  method: PaymentMethod;
  amount: number;
  gatewayFee: number;
  gstOnFee: number;
  netAmount: number;
  status: PaymentStatus;
  orderStatus: OrderStatus;
  orderPaymentStatus: OrderPaymentStatus;
  failureReason: string | null;
  upiId: string | null;
  cardNetwork: string | null;
  cardLast4: string | null;
  bankName: string | null;
  walletName: string | null;
  refunds: RefundRecord[];
  timeline: PaymentTimelineEntry[];
};

export type PaymentFilters = {
  search?: string;
  tab?: "all" | "successful" | "pending" | "failed" | "refunded";
  from?: string;
  to?: string;
  method?: PaymentMethod | "All";
  minAmount?: string;
  maxAmount?: string;
  sort?: "date" | "amount";
  dir?: "asc" | "desc";
  page?: number;
  pageSize?: number;
};

export type PaymentStats = {
  totalCollected: number;
  pendingAmount: number;
  failedCount: number;
  refundedAmount: number;
  netRevenue: number;
  capturedCount: number;
  pendingCount: number;
  statusCounts: Record<PaymentStatus, number>;
};

export type PaymentMethodSplit = {
  method: PaymentMethod;
  count: number;
  amount: number;
};
