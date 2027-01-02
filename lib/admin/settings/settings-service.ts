import { MOCK_ADMIN_USERS, MOCK_STORE_SETTINGS } from "./mock-settings";
import type {
  AdminRole,
  AdminUser,
  RolePermission,
  StoreSettings,
  StoreSettingsInput,
} from "./types";

const NETWORK_DELAY_MS = 150;

let storeSettings: StoreSettings = structuredClone(MOCK_STORE_SETTINGS);
let adminUsers: AdminUser[] = structuredClone(MOCK_ADMIN_USERS);

function delay(ms = NETWORK_DELAY_MS) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const ROLE_PERMISSIONS: RolePermission[] = [
  {
    role: "Owner",
    permissions: ["Products", "Inventory", "Orders", "Refunds", "Customers", "Enquiries", "Subscribers", "Users", "Settings", "Reports"],
  },
  {
    role: "Manager",
    permissions: ["Products", "Inventory", "Orders", "Refunds", "Customers", "Enquiries", "Subscribers"],
  },
  {
    role: "Staff",
    permissions: ["View/update orders", "View/update inventory", "View/update enquiries"],
  },
];

function currentUser() {
  return adminUsers.find((user) => user.isCurrentUser) ?? null;
}

function activeOwnerCount() {
  return adminUsers.filter((user) => user.role === "Owner" && user.status === "Active").length;
}

export async function getStoreSettings() {
  await delay(100);
  return structuredClone(storeSettings);
}

export async function updateStoreSettings(input: StoreSettingsInput) {
  await delay(150);
  const shippingCharge = Number(input.shippingCharge);
  const freeShippingLimit = Number(input.freeShippingLimit);
  const gstRate = Number(input.gstRate);
  if (!Number.isFinite(shippingCharge) || shippingCharge < 0) throw new Error("Shipping charge must be 0 or more.");
  if (!Number.isFinite(freeShippingLimit) || freeShippingLimit < 0) throw new Error("Free-shipping limit must be 0 or more.");
  if (!Number.isFinite(gstRate) || gstRate < 0 || gstRate > 100) throw new Error("GST rate must be between 0 and 100.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.supportEmail.trim())) throw new Error("Enter a valid support email.");
  if (!/^\+91[0-9]{10}$/.test(input.supportPhone.trim())) throw new Error("Enter a valid Indian phone number (+91XXXXXXXXXX).");

  storeSettings = {
    shippingCharge,
    freeShippingLimit,
    gstRate,
    pricesIncludeGst: input.pricesIncludeGst,
    supportEmail: input.supportEmail.trim(),
    supportPhone: input.supportPhone.trim(),
  };
  return structuredClone(storeSettings);
}

export async function getAdminUsers() {
  await delay(100);
  return adminUsers.map((user) => ({ ...user }));
}

export async function inviteAdminUser(input: { name: string; email: string; role: AdminRole }) {
  await delay(150);
  if (!input.name.trim()) throw new Error("Name is required.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) throw new Error("Enter a valid email.");
  if (adminUsers.some((user) => user.email.toLowerCase() === input.email.trim().toLowerCase())) {
    throw new Error("A user with that email already exists.");
  }
  const user: AdminUser = {
    id: `user-${adminUsers.length + 1}`,
    name: input.name.trim(),
    email: input.email.trim(),
    role: input.role,
    status: "Active",
    lastLogin: null,
    isCurrentUser: false,
  };
  adminUsers = [...adminUsers, user];
  return { ...user };
}

export async function updateAdminUserRole(id: string, role: AdminRole) {
  await delay(120);
  const user = adminUsers.find((entry) => entry.id === id);
  if (!user) throw new Error("User not found.");
  if (user.isCurrentUser) throw new Error("You cannot change your own role.");
  if (user.role === "Owner" && role !== "Owner" && activeOwnerCount() <= 1) {
    throw new Error("You cannot downgrade the last active Owner.");
  }
  user.role = role;
  return { ...user };
}

export async function deactivateAdminUser(id: string) {
  await delay(120);
  const user = adminUsers.find((entry) => entry.id === id);
  if (!user) throw new Error("User not found.");
  if (user.isCurrentUser) throw new Error("You cannot deactivate your own account.");
  if (user.role === "Owner" && user.status === "Active" && activeOwnerCount() <= 1) {
    throw new Error("You cannot deactivate the last active Owner.");
  }
  user.status = user.status === "Active" ? "Inactive" : "Active";
  return { ...user };
}

export async function removeAdminUser(id: string) {
  await delay(120);
  const user = adminUsers.find((entry) => entry.id === id);
  if (!user) throw new Error("User not found.");
  if (user.isCurrentUser) throw new Error("You cannot remove your own account.");
  if (user.role === "Owner" && user.status === "Active" && activeOwnerCount() <= 1) {
    throw new Error("You cannot remove the last active Owner.");
  }
  adminUsers = adminUsers.filter((entry) => entry.id !== id);
  return true;
}

export async function getRoles() {
  await delay(60);
  return ROLE_PERMISSIONS.map((role) => ({ ...role, permissions: [...role.permissions] }));
}

export function getCurrentAdminUser() {
  return adminUsers.find((user) => user.isCurrentUser) ?? null;
}
