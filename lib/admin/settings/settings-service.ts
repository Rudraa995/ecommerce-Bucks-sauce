import { getAdminSession } from "@/lib/admin-auth";
import type { AdminRole, AdminUser, RolePermission, StoreSettings, StoreSettingsInput } from "./types";

const NETWORK_DELAY_MS = 120;

function delay(ms = NETWORK_DELAY_MS) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function adminFetch<T>(input: string, init: RequestInit = {}): Promise<T> {
  const session = getAdminSession();
  const headers = new Headers(init.headers);
  if (!(init.body instanceof FormData) && init.body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (session) headers.set("x-bucks-admin-session", JSON.stringify(session));
  const res = await fetch(input, { ...init, headers, cache: "no-store" });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const message = typeof data.error === "string" && data.error ? data.error : "Request failed.";
    throw new Error(message);
  }
  return data as T;
}

const ROLE_PERMISSIONS: RolePermission[] = [
  { role: "Owner", permissions: ["Products", "Inventory", "Orders", "Refunds", "Customers", "Enquiries", "Subscribers", "Users", "Settings", "Reports"] },
  { role: "Manager", permissions: ["Products", "Inventory", "Orders", "Refunds", "Customers", "Enquiries", "Subscribers"] },
  { role: "Staff", permissions: ["View/update orders", "View/update inventory", "View/update enquiries"] },
];

export async function getStoreSettings() {
  await delay(100);
  const data = await adminFetch<{ settings: StoreSettings }>("/api/admin/settings/store");
  return { ...data.settings };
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
  const data = await adminFetch<{ settings: StoreSettings }>("/api/admin/settings/store", {
    method: "PATCH",
    body: JSON.stringify(input),
  });
  return { ...data.settings };
}

export async function getAdminUsers() {
  await delay(100);
  const data = await adminFetch<{ users: AdminUser[] }>("/api/admin/settings/users");
  return (data.users ?? []).map((u) => ({ ...u }));
}

export async function inviteAdminUser(input: { name: string; email: string; role: AdminRole }) {
  await delay(150);
  if (!input.name.trim()) throw new Error("Name is required.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) throw new Error("Enter a valid email.");
  const data = await adminFetch<{ user: AdminUser }>("/api/admin/settings/users", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return { ...data.user };
}

export async function updateAdminUserRole(id: string, role: AdminRole) {
  await delay(120);
  const data = await adminFetch<{ user: AdminUser }>(`/api/admin/settings/users/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify({ role }),
  });
  return { ...data.user };
}

export async function deactivateAdminUser(id: string) {
  await delay(120);
  // toggle: fetch current not needed; just flip via status update
  const data = await adminFetch<{ user: AdminUser }>(`/api/admin/settings/users/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify({ status: "Inactive" }),
  });
  return { ...data.user };
}

export async function removeAdminUser(id: string) {
  await delay(120);
  // delete not implemented server-side; mark inactive
  await adminFetch<{ user: AdminUser }>(`/api/admin/settings/users/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify({ status: "Inactive" }),
  });
  return true;
}

export async function getRoles() {
  await delay(60);
  // roles come from admin_roles table; fetch via a simple endpoint not created; return static
  return ROLE_PERMISSIONS.map((role) => ({ ...role, permissions: [...role.permissions] }));
}

export function getCurrentAdminUser() {
  const session = getAdminSession();
  return null;
}