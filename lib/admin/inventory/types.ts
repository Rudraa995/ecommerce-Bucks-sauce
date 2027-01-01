export type InventoryStatus = "out" | "low" | "in";

export type InventoryItem = {
  productId: string;
  name: string;
  sku: string;
  bottleSize: string;
  image: string;
  onHand: number;
  reserved: number;
  available: number;
  lowStockLimit: number;
  status: InventoryStatus;
  lastUpdated: string;
  costPrice: number;
};

export type InventoryFilters = {
  search?: string;
  status?: "All" | "out" | "low" | "in";
};

export type StockBatch = {
  id: string;
  productId: string;
  productName: string;
  batchNumber: string;
  manufactureDate: string;
  expiryDate: string;
  quantity: number;
  remaining: number;
  costPerBottle: number;
  supplier: string;
  createdAt: string;
};

export type BatchFilters = {
  productId?: string;
  expired?: boolean;
  expiringInDays?: 30 | 60 | 90 | null;
};

export type StockHistoryType = "restock" | "sale" | "return" | "adjustment";

export type StockHistoryEntry = {
  id: string;
  createdAt: string;
  productId: string;
  productName: string;
  batchId: string | null;
  batchNumber: string | null;
  type: StockHistoryType;
  change: number;
  stockBefore: number;
  stockAfter: number;
  reason: string;
  orderNumber: string | null;
  adminName: string;
};

export type StockHistoryFilters = {
  productId?: string;
  type?: StockHistoryType | "All";
  from?: string;
  to?: string;
};

export type AddStockInput = {
  productId: string;
  quantity: number;
  batchNumber: string;
  manufactureDate: string;
  expiryDate: string;
  supplier: string;
  costPerBottle: number;
};

export type AdjustStockInput = {
  productId: string;
  batchId: string;
  quantity: number;
  direction: "add" | "remove";
  reason: "damaged" | "expired" | "sample" | "count correction";
  note: string;
};

export type UpdateLowStockLimitInput = {
  productId: string;
  lowStockLimit: number;
};