export type StoreSettings = {
  shippingCharge: number;
  freeShippingLimit: number;
  gstRate: number;
  pricesIncludeGst: boolean;
  supportEmail: string;
  supportPhone: string;
};

export type AdminRole = "Owner" | "Manager" | "Staff";

export type AdminUserStatus = "Active" | "Inactive";

export type AdminUser = {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  status: AdminUserStatus;
  lastLogin: string | null;
  isCurrentUser: boolean;
};

export type RolePermission = {
  role: AdminRole;
  permissions: string[];
};

export type StoreSettingsInput = {
  shippingCharge: string;
  freeShippingLimit: string;
  gstRate: string;
  pricesIncludeGst: boolean;
  supportEmail: string;
  supportPhone: string;
};
