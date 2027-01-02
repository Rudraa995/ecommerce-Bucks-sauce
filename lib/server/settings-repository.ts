import { authDatabase } from "@/lib/auth";
import type { AdminUser, RolePermission, StoreSettings, StoreSettingsInput } from "@/lib/admin/settings/types";

type DbRow = Record<string, unknown>;

export async function getStoreSettings(): Promise<StoreSettings> {
  const result = await authDatabase.query(`SELECT * FROM store_settings WHERE id = 1 LIMIT 1`);
  const row = result.rows[0] as DbRow | undefined;
  if (!row) {
    return { shippingCharge: 49, freeShippingLimit: 499, gstRate: 18, pricesIncludeGst: true, supportEmail: "support@buckssauce.in", supportPhone: "+919876543210" };
  }
  return {
    shippingCharge: Number(row.shipping_charge),
    freeShippingLimit: Number(row.free_shipping_limit),
    gstRate: Number(row.gst_rate),
    pricesIncludeGst: Boolean(row.prices_include_gst),
    supportEmail: String(row.support_email ?? ""),
    supportPhone: String(row.support_phone ?? ""),
  };
}

export async function updateStoreSettings(input: StoreSettingsInput): Promise<StoreSettings> {
  const shippingCharge = Number(input.shippingCharge);
  const freeShippingLimit = Number(input.freeShippingLimit);
  const gstRate = Number(input.gstRate);
  if (!Number.isFinite(shippingCharge) || shippingCharge < 0) throw new Error("Shipping charge must be 0 or more.");
  if (!Number.isFinite(freeShippingLimit) || freeShippingLimit < 0) throw new Error("Free-shipping limit must be 0 or more.");
  if (!Number.isFinite(gstRate) || gstRate < 0 || gstRate > 100) throw new Error("GST rate must be between 0 and 100.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.supportEmail.trim())) throw new Error("Enter a valid support email.");
  if (!/^\+91[0-9]{10}$/.test(input.supportPhone.trim())) throw new Error("Enter a valid Indian phone number (+91XXXXXXXXXX).");

  const result = await authDatabase.query(
    `UPDATE store_settings SET shipping_charge=$1, free_shipping_limit=$2, gst_rate=$3, prices_include_gst=$4, support_email=$5, support_phone=$6, updated_at=NOW() WHERE id=1 RETURNING *`,
    [shippingCharge, freeShippingLimit, gstRate, input.pricesIncludeGst, input.supportEmail.trim(), input.supportPhone.trim()],
  );
  const row = result.rows[0] as DbRow;
  return {
    shippingCharge: Number(row.shipping_charge),
    freeShippingLimit: Number(row.free_shipping_limit),
    gstRate: Number(row.gst_rate),
    pricesIncludeGst: Boolean(row.prices_include_gst),
    supportEmail: String(row.support_email ?? ""),
    supportPhone: String(row.support_phone ?? ""),
  };
}

export async function getAdminRoles(): Promise<RolePermission[]> {
  const result = await authDatabase.query(`SELECT * FROM admin_roles`);
  return (result.rows as DbRow[]).map((row) => ({
    role: String(row.role) as RolePermission["role"],
    permissions: Array.isArray(row.permissions) ? (row.permissions as string[]) : [],
  }));
}

export async function getAdminUsers() {
  const result = await authDatabase.query(`SELECT * FROM admin_users ORDER BY created_at DESC`);
  return (result.rows as DbRow[]).map((row) => ({
    id: String(row.id),
    username: String(row.username ?? ""),
    name: String(row.name ?? ""),
    email: String(row.email ?? ""),
    role: String(row.role) as any,
    status: String(row.status ?? "Active") as any,
    lastLogin: row.last_login ? new Date(String(row.last_login)).toISOString() : null,
    createdAt: new Date(String(row.created_at)).toISOString(),
    isCurrentUser: false,
  }));
}

export async function inviteAdminUser(input: { name: string; email: string; role: any }) {
  if (!input.name.trim()) throw new Error("Name is required.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) throw new Error("Enter a valid email.");
  const existing = await authDatabase.query(`SELECT id FROM admin_users WHERE lower(email) = $1`, [input.email.trim().toLowerCase()]);
  if (existing.rows[0]) throw new Error("A user with that email already exists.");
  const result = await authDatabase.query(
    `INSERT INTO admin_users (username, name, email, role, status) VALUES ($1, $2, $3, $4, 'Active') RETURNING *`,
    [input.email.trim().split("@")[0], input.name.trim(), input.email.trim(), input.role],
  );
  const row = result.rows[0] as DbRow;
  return {
    id: String(row.id),
    username: String(row.username ?? ""),
    name: String(row.name ?? ""),
    email: String(row.email ?? ""),
    role: String(row.role) as any,
    status: String(row.status ?? "Active") as any,
    lastLogin: null,
    createdAt: new Date(String(row.created_at)).toISOString(),
    isCurrentUser: false,
  };
}

export async function updateAdminUserStatus(id: string, status: any) {
  const result = await authDatabase.query(`UPDATE admin_users SET status = $2, updated_at = NOW() WHERE id = $1 RETURNING *`, [id, status]);
  const row = result.rows[0] as DbRow | undefined;
  if (!row) throw new Error("User not found.");
  return {
    id: String(row.id),
    username: String(row.username ?? ""),
    name: String(row.name ?? ""),
    email: String(row.email ?? ""),
    role: String(row.role) as any,
    status: String(row.status ?? "Active") as any,
    lastLogin: row.last_login ? new Date(String(row.last_login)).toISOString() : null,
    createdAt: new Date(String(row.created_at)).toISOString(),
    isCurrentUser: false,
  };
}

export async function updateAdminUserRole(id: string, role: any) {
  const result = await authDatabase.query(`UPDATE admin_users SET role = $2, updated_at = NOW() WHERE id = $1 RETURNING *`, [id, role]);
  const row = result.rows[0] as DbRow | undefined;
  if (!row) throw new Error("User not found.");
  return {
    id: String(row.id),
    username: String(row.username ?? ""),
    name: String(row.name ?? ""),
    email: String(row.email ?? ""),
    role: String(row.role) as any,
    status: String(row.status ?? "Active") as any,
    lastLogin: row.last_login ? new Date(String(row.last_login)).toISOString() : null,
    createdAt: new Date(String(row.created_at)).toISOString(),
    isCurrentUser: false,
  };
}