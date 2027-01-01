export type CustomerAddress = {
  id: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
  country: "India";
  isDefault: boolean;
};

export type Customer = {
  id: string;
  name: string;
  email: string;
  phone: string;
  joinDate: string;
  addresses: CustomerAddress[];
};

export type CustomerFilters = {
  search?: string;
  from?: string;
  to?: string;
  hasOrders?: "all" | "yes" | "no";
  sort?: "joinDate" | "orders" | "totalSpent";
  dir?: "asc" | "desc";
  page?: number;
  pageSize?: number;
};

export type CustomerSummary = {
  customer: Customer;
  orderCount: number;
  totalSpent: number;
  averageOrderValue: number;
  lastOrderDate: string | null;
};
