// Verifies the admin database schema and seed data. Run after `npm run auth:migrate`:
//   node scripts/verify-admin-schema.mjs
import { check, dbQuery, finish } from "./verify-admin-helpers.mjs";

async function safeQuery(text, params = []) {
  try {
    return await dbQuery(text, params);
  } catch {
    return null;
  }
}

const expectedTables = [
  "categories",
  "order_refunds",
  "order_status_history",
  "enquiries",
  "enquiry_notes",
  "subscribers",
  "store_settings",
  "admin_roles",
  "admin_users",
  "inventory_batches",
  "inventory_history",
  "admin_notifications",
];

const tableRows = await safeQuery(
  `SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'`,
);
const tableNames = new Set((tableRows ?? []).map((row) => row.table_name));
for (const table of expectedTables) {
  check(`table ${table} exists`, tableNames.has(table), { table });
}

const orderColumnRows = await safeQuery(
  `SELECT column_name, column_default
   FROM information_schema.columns
   WHERE table_schema = 'public' AND table_name = 'orders'`,
);
const orderColumns = new Map(
  (orderColumnRows ?? []).map((row) => [row.column_name, row]),
);
for (const column of [
  "payment_status",
  "razorpay_order_id",
  "razorpay_payment_id",
  "shipment_courier",
  "shipment_tracking_number",
  "shipment_shipped_at",
]) {
  check(`orders.${column} exists`, orderColumns.has(column), { column });
}
check(
  "orders.payment_status defaults to pending",
  /pending/i.test(orderColumns.get("payment_status")?.column_default ?? ""),
  orderColumns.get("payment_status") ?? null,
);

const statusConstraintRows = await safeQuery(
  `SELECT pg_get_constraintdef(oid) AS definition
   FROM pg_constraint
   WHERE conrelid = 'orders'::regclass AND conname = 'orders_status_check'`,
);
const statusDefinition = statusConstraintRows?.[0]?.definition ?? "";
check(
  "orders status check allows packed",
  statusDefinition.includes("'packed'"),
  statusDefinition || "missing orders_status_check",
);

const paymentConstraintRows = await safeQuery(
  `SELECT pg_get_constraintdef(oid) AS definition
   FROM pg_constraint
   WHERE conrelid = 'orders'::regclass AND conname = 'orders_payment_status_check'`,
);
check(
  "orders payment_status check exists",
  Boolean(paymentConstraintRows?.[0]),
  paymentConstraintRows?.[0]?.definition ?? null,
);

const settingsRows = await safeQuery(
  `SELECT shipping_charge, free_shipping_limit, gst_rate, prices_include_gst,
          support_email, support_phone
   FROM store_settings WHERE id = 1`,
);
const settings = settingsRows?.[0];
check(
  "store_settings row id=1 has seeded values",
  Boolean(settings) &&
    Number(settings.shipping_charge) === 49 &&
    Number(settings.free_shipping_limit) === 499 &&
    Number(settings.gst_rate) === 18 &&
    settings.prices_include_gst === true &&
    settings.support_email === "support@buckssauce.in" &&
    settings.support_phone === "+919876543210",
  settings ?? "missing store_settings row",
);

const settingsCountRows = await safeQuery(
  `SELECT COUNT(*)::int AS count FROM store_settings`,
);
check(
  "store_settings has exactly one row",
  settingsCountRows?.[0]?.count === 1,
  settingsCountRows,
);

const roleRows = await safeQuery(
  `SELECT role, permissions FROM admin_roles ORDER BY role`,
);
const roles = roleRows ?? [];
const roleNames = new Set(roles.map((row) => row.role));
check(
  "admin_roles has 3 seeded rows",
  Array.isArray(roleRows) && roles.length === 3,
  roleRows,
);
check(
  "admin_roles includes Owner, Manager, Staff",
  ["Owner", "Manager", "Staff"].every((role) => roleNames.has(role)),
  [...roleNames],
);
check(
  "admin_roles permissions are JSON arrays",
  roles.length === 3 && roles.every((row) => Array.isArray(row.permissions)),
  roles,
);

const adminUserRows = await safeQuery(
  `SELECT username, name, email, role, status
   FROM admin_users WHERE username = 'admin'`,
);
const adminUser = adminUserRows?.[0];
check(
  "admin_users has seeded admin Owner",
  Boolean(adminUser) &&
    adminUser.role === "Owner" &&
    adminUser.status === "Active" &&
    adminUser.email === "admin@buckssauce.in",
  adminUser ?? "missing admin user",
);

const builtInSkus = [
  "smoked-peach-01",
  "crushed-pineapple-02",
  "crushed-habanero-garlic-03",
  "crushed-cherry-garlic-04",
];
const productRows = await safeQuery(
  `SELECT sku, slug, status, active FROM products WHERE sku = ANY($1::text[])`,
  [builtInSkus],
);
const products = productRows ?? [];
const productSkus = new Set(products.map((product) => product.sku));
check(
  "4 built-in products exist",
  Array.isArray(productRows) &&
    products.length === 4 &&
    builtInSkus.every((sku) => productSkus.has(sku)),
  productRows,
);
const cherry = products.find(
  (product) => product.slug === "crushed-cherry-garlic",
);
check(
  "crushed-cherry-garlic is Hidden and inactive",
  Boolean(cherry) && cherry.status === "Hidden" && cherry.active === false,
  cherry ?? "missing crushed-cherry-garlic",
);

const missingHistoryRows = await safeQuery(
  `SELECT COUNT(*)::int AS count
   FROM orders o
   WHERE NOT EXISTS (
     SELECT 1 FROM order_status_history h WHERE h.order_id = o.id
   )`,
);
check(
  "order_status_history backfilled for existing orders",
  Array.isArray(missingHistoryRows) && missingHistoryRows[0]?.count === 0,
  missingHistoryRows,
);

const subscriberIndexRows = await safeQuery(
  `SELECT indexdef FROM pg_indexes
   WHERE schemaname = 'public' AND tablename = 'subscribers'`,
);
check(
  "subscribers has unique lower(email) index",
  (subscriberIndexRows ?? []).some(
    (row) => /unique/i.test(row.indexdef) && /lower\(/i.test(row.indexdef),
  ),
  subscriberIndexRows,
);

await finish();
