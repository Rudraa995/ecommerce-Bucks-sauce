import type { AdminUser, StoreSettings } from "./types";

export const MOCK_STORE_SETTINGS: StoreSettings = {
  shippingCharge: 49,
  freeShippingLimit: 499,
  gstRate: 18,
  pricesIncludeGst: true,
  supportEmail: "support@buckssauce.in",
  supportPhone: "+919876543210",
};

export const MOCK_ADMIN_USERS: AdminUser[] = [
  {
    id: "user-1",
    name: "Bucks Sauce Admin",
    email: "admin@buckssauce.in",
    role: "Owner",
    status: "Active",
    lastLogin: "2027-01-01T09:00:00+05:30",
    isCurrentUser: true,
  },
];
