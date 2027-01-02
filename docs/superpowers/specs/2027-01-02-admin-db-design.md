# Admin Modules Postgres Migration Design

## Intent

Move every remaining admin module off in-memory mock data and browser storage onto Postgres so all admin data persists across reloads, sessions, and server restarts, while continuing to use the existing admin UI and existing commerce data where it already exists.

The selected approach is **Hybrid Postgres + demo login**:

- Reuse existing `orders` / `order_items` for admin orders and payments.
- Reuse the existing `"user"` table for admin customers.
- Keep product-category membership in `products.category_ids` backed by a new `categories` table.
- Add dedicated tables for enquiries, subscribers, store settings, admin users/roles, inventory batches/history, and admin notifications.
- Wire the storefront contact, wholesale, and newsletter forms to public API routes so admin enquiries/subscribers receive real submissions.
- Keep the current demo admin login/session (`lib/admin-auth.ts` + `x-bucks-admin-session`) unchanged in this phase.

## Goals

- Categories, orders, payments, customers, enquiries, subscribers, settings/admin users/roles, inventory batches/history, notifications, and dashboard data all read from/write to Postgres through server APIs.
- Existing checkout orders and registered customer accounts appear in the admin immediately.
- Every field currently exposed by each admin module is persisted (or deterministically derived from persisted data where the field is server-computed).
- All existing client service function signatures and UI components continue to work with minimal UI changes.
- Existing product CRUD, storefront `/products`, product detail pages, hidden-product behavior, cart, checkout, and customer auth remain intact.
- Migration script remains idempotent and non-destructive on rerun.
- Admin-only styling (Open Sans, existing dashboard look) and customer storefront styling remain unchanged.

## Non-goals

- No real payment gateway integration; payment/refund records are admin-side data only.
- No production admin authentication migration; hardcoded demo credentials and localStorage/sessionStorage admin session remain as-is.
- No email/SMS sending from enquiries, subscribers, or notifications.
- No checkout pricing/shipping logic changes beyond persisting the new order metadata/defaults.
- No customer-facing profile/address management.
- No UI redesign of admin or storefront pages.
- No separate persisted dashboard activity table; dashboard data is derived from persisted orders/products/customers/categories/enquiries/notifications.

## Approaches Considered

1. **Hybrid Postgres + demo login (selected)** - Reuse existing commerce tables and add focused admin tables. Least duplication, existing orders/users immediately visible, lower migration risk, keeps current admin login behavior.
2. **Hybrid Postgres + real admin auth** - Same data migration plus DB-backed admin credentials and HttpOnly server sessions. More secure and self-consistent, but expands scope and risks changing/locking current admin login.
3. **Separate `admin_*` tables only** - Mirror every admin type in new tables without reusing `orders`/`"user"`. Simpler type mapping, but duplicates commerce data and existing checkout orders/accounts would not appear in admin without sync.

## Architecture

### Server layers

- **Repositories** in `lib/server/*-repository.ts` own SQL, validation, filtering, transactions, and mapping DB rows to existing admin client types. Use `authDatabase` from `lib/auth.ts` (same Pool/SSL setup as existing product repository).
- **Admin API routes** under `app/api/admin/<module>/route.ts` validate `x-bucks-admin-session` using `requireAdminSession` and return JSON matching client service expectations. All routes use `runtime = "nodejs"` and `dynamic = "force-dynamic"`.
- **Public API routes** for storefront forms do not require an admin session:
  - `POST /api/enquiries`
  - `POST /api/subscribers`
- **Client services** in `lib/admin/<module>/*-service.ts` keep their current exported function names/signatures but call the admin APIs using a shared `adminFetch` helper (based on the existing product service helper) that forwards the admin session header.
- Admin session parsing helper extended to expose the current session (username/displayName/adminId) so settings can compute `isCurrentUser`, and server writes can record `adminName` for enquiry notes/inventory history. Session validation remains demo-level.

### Validation and errors

- Repository validation throws typed/domain errors with user-facing messages (e.g. `ValidationError` / existing `ProductValidationError` pattern).
- API routes map validation/not-found conflicts to 400/404, unexpected errors to 500 with generic message.
- Client services surface `error` messages exactly as current UI expects.

## Database Schema

All changes are appended to `scripts/migrate-all.mjs` using `CREATE TABLE IF NOT EXISTS` / `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` and safe constraint updates. Seeds use `ON CONFLICT DO NOTHING` so reruns do not overwrite admin edits.

### 1. Existing `orders` extensions

Add to `orders`:

- `payment_status TEXT NOT NULL DEFAULT 'pending'` with values `pending | paid | failed | refunded`.
- `razorpay_order_id TEXT`
- `razorpay_payment_id TEXT`
- `shipment_courier TEXT`
- `shipment_tracking_number TEXT`
- `shipment_shipped_at TIMESTAMPTZ`
- Extend `status` check constraint with `packed` while keeping existing values: `pending | paid | packed | shipped | delivered | cancelled`.

Mapping between DB `orders.status` and admin `OrderStatus`:

| DB status | Admin status |
| --- | --- |
| `pending`, `paid` | `Placed` |
| `packed` | `Packed` |
| `shipped` | `Shipped` |
| `delivered` | `Delivered` |
| `cancelled` | `Cancelled` |

Admin transitions write back to `orders.status`:
`Placed -> Packed` sets `packed`; `Packed -> Shipped` sets `shipped`; `Shipped -> Delivered` sets `delivered`; cancellation from Placed/Packed sets `cancelled`. Existing `paid` rows map to Placed for admin fulfillment unless already shipped/delivered.

Existing rows get `payment_status` derived on migration: `paid` when `status = 'paid'`, otherwise `pending`; `orders.status` itself is unchanged except constraint extension.

New tables:

- `order_refunds`: `id TEXT PRIMARY KEY` (`ref-...`), `order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE`, `amount NUMERIC(12,2) > 0`, `reason TEXT NOT NULL`, `created_at TIMESTAMPTZ DEFAULT NOW()`.
- `order_status_history`: `id SERIAL PRIMARY KEY`, `order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE`, `status TEXT NOT NULL` (admin status values or normalized), `created_at TIMESTAMPTZ DEFAULT NOW()`, index on `(order_id, created_at)`. Backfill one `Placed`/mapped-status entry from `orders.created_at` for existing rows that have no history.

Existing `order_items` already stores product/name/quantity/price/discount/line_total/currency; item image resolves from the joined product's main image (`images[main_image_index]`, fallback `image`) and item `productId` maps to product `admin_id`/`sku`.

Order number is derived as `BS-${id padded to 6 digits}` (e.g. `BS-000001`), so it is deterministic and no extra column is required; search accepts the formatted/numeric id.

### 2. Categories

New `categories` table:

- `id TEXT PRIMARY KEY` (generated server-side `cat-...`)
- `name TEXT NOT NULL`
- `slug TEXT NOT NULL UNIQUE`
- `description TEXT NOT NULL DEFAULT ''`
- `image TEXT`
- `status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active','Hidden'))`
- `display_order INTEGER NOT NULL DEFAULT 0`
- `created_at`, `updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`

Product-category membership continues to live in `products.category_ids` JSONB (already used by products/storefront). Category operations validate category IDs and mutate `products.category_ids` in the same transaction:

- Create/update category optionally assigns/unassigns products based on submitted `productIds`.
- Delete removes the category id from all affected products before deleting the row.
- Reorder updates `display_order`.
- Product counts computed from DB product rows.

This keeps product APIs/form/storefront category filtering compatible and avoids a parallel join-table source of truth.

### 3. Customers

No new customer table. Customers are rows from existing `"user"`:

- `id` -> string user id
- `name` -> `name` (fallback username/displayUsername/email if needed)
- `email`, `phone` -> `phoneNumber` (empty string if null)
- `joinDate` -> `"createdAt"`
- `addresses` -> distinct addresses derived from that user's `orders` rows (`address` -> line1, `apartment` -> line2, `city`, `state`, `zip` -> pincode, `country` fallback "India"), with first address marked default and a generated id.

Customer summary (order count, eligible total spent where `payment_status='paid'` and status != cancelled, average order value, last order date) is computed from DB orders joined by `user_id`. Admin customer detail orders return the same Order shape as orders module. Existing account/session user data is untouched.

### 4. Enquiries

New tables:

- `enquiries`:
  - `id TEXT PRIMARY KEY` (`enq-...`)
  - `type TEXT NOT NULL CHECK (type IN ('wholesale','contact'))`
  - `status TEXT NOT NULL DEFAULT 'New' CHECK (status IN ('New','Replied','Closed'))`
  - Shared/type-specific fields: `business_name`, `contact_person`, `name`, `email`, `phone`, `city`, `expected_quantity`, `subject`, `message TEXT NOT NULL`
  - `created_at`, `updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`
  - indexes on `(created_at DESC)`, `type`, `status`
- `enquiry_notes`: `id TEXT PRIMARY KEY` (`note-...`), `enquiry_id TEXT NOT NULL REFERENCES enquiries(id) ON DELETE CASCADE`, `text TEXT NOT NULL`, `admin_name TEXT NOT NULL`, `created_at TIMESTAMPTZ DEFAULT NOW()`, index on `enquiry_id`.

Mapping to existing union types:

- `contact`: `name`, `email`, optional `phone`, `subject`, `message`.
- `wholesale`: `businessName`, `contactPerson`, `phone`, `email`, `city`, `expectedQuantity`, `message`.

Public contact form currently collects name/email/message only: default `subject` to "General enquiry", optional phone empty. Wholesale form collects name/email/business/how/message: map name->contactPerson, business->businessName, message, and default missing city/expectedQuantity/phone to empty strings. `how` may be appended to message or stored as empty; preserve all submitted fields by including the selected `how` value in the stored message text (e.g. newline + "How did you hear about us: ...") if present. No UI fields are added in this phase.

Stats computed with DB counts; this-month uses IST month boundary matching current logic.

### 5. Subscribers

New `subscribers` table:

- `id TEXT PRIMARY KEY` (`sub-...`)
- `email TEXT NOT NULL` (stored trimmed/lowercased, unique case-insensitive via unique index on lower(email) or normalized unique column)
- `signup_date TIMESTAMPTZ NOT NULL DEFAULT NOW()`
- `source TEXT NOT NULL DEFAULT 'Footer' CHECK (source IN ('Footer','Popup','Checkout'))`
- `status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active','Unsubscribed'))`

Public `POST /api/subscribers` validates email, records source (Footer from current form), and is idempotent: an existing email is reactivated/returned rather than duplicated. Admin list filters/sorts/paginates in SQL; stats computed from DB with IST month boundary.

### 6. Settings, admin users, roles

New tables:

- `store_settings` (singleton row `id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1)`):
  - `shipping_charge NUMERIC(12,2) NOT NULL DEFAULT 49`
  - `free_shipping_limit NUMERIC(12,2) NOT NULL DEFAULT 499`
  - `gst_rate NUMERIC(5,2) NOT NULL DEFAULT 18`
  - `prices_include_gst BOOLEAN NOT NULL DEFAULT TRUE`
  - `support_email TEXT`, `support_phone TEXT`, `updated_at TIMESTAMPTZ DEFAULT NOW()`
  - Seeded once from existing `MOCK_STORE_SETTINGS` with `ON CONFLICT DO NOTHING`.
- `admin_roles`:
  - `role TEXT PRIMARY KEY` (`Owner`, `Manager`, `Staff`)
  - `permissions JSONB NOT NULL DEFAULT '[]'`
  - Seeded with existing `ROLE_PERMISSIONS` once (`ON CONFLICT DO NOTHING`).
- `admin_users`:
  - `id SERIAL PRIMARY KEY` (returned as string)
  - `username TEXT NOT NULL UNIQUE`
  - `name TEXT NOT NULL`
  - `email TEXT NOT NULL UNIQUE`
  - `role TEXT NOT NULL REFERENCES admin_roles(role)`
  - `status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active','Inactive'))`
  - `last_login TIMESTAMPTZ`
  - `created_at`, `updated_at`
  - Seeded one demo owner (`username 'admin'`, name `Bucks Sauce Admin`, email `admin@buckssauce.in`, role Owner, status Active) once.

`isCurrentUser` is computed by matching the request session's adminId/username (demo session adminId `"admin"`) to `admin_users.username`. All existing business rules remain server-enforced: cannot change own role/deactivate/remove self, cannot downgrade/deactivate/remove the last active Owner, duplicate email rejected. `getRoles` reads `admin_roles`. `getCurrentAdminUser` (currently unused) is removed or made async only if a caller is found; no sync server read is added.

Store settings validation stays identical (shipping/free limit >= 0, GST 0-100, valid email, `+91` phone).

### 7. Inventory batches and history

New tables:

- `inventory_batches`:
  - `id TEXT PRIMARY KEY` (`batch-...`)
  - `product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE`
  - `batch_number TEXT NOT NULL`
  - `manufacture_date DATE NOT NULL`, `expiry_date DATE NOT NULL`
  - `quantity INTEGER NOT NULL CHECK (quantity > 0)`
  - `remaining INTEGER NOT NULL CHECK (remaining >= 0)`
  - `cost_per_bottle NUMERIC(12,2) NOT NULL DEFAULT 0`
  - `supplier TEXT NOT NULL`
  - `created_at TIMESTAMPTZ DEFAULT NOW()`
- `inventory_history`:
  - `id TEXT PRIMARY KEY` (`hist-...`)
  - `product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE`
  - `product_name TEXT NOT NULL` (snapshot)
  - `batch_id TEXT REFERENCES inventory_batches(id) ON DELETE SET NULL`
  - `batch_number TEXT`
  - `type TEXT NOT NULL CHECK (type IN ('restock','sale','return','adjustment'))`
  - `change INTEGER NOT NULL`
  - `stock_before INTEGER NOT NULL`, `stock_after INTEGER NOT NULL`
  - `reason TEXT NOT NULL DEFAULT ''`
  - `order_number TEXT`
  - `admin_name TEXT NOT NULL DEFAULT 'Admin'`
  - `created_at TIMESTAMPTZ DEFAULT NOW()`

Operations:

- Product stock (`products.stock`) remains the on-hand source of truth; low stock limit remains `products.low_stock_limit`.
- `addStock`: in one transaction lock product row, insert batch, increment product stock, insert restock history. Validate quantity/batch/supplier/cost/dates as current service does.
- `adjustStock`: in one transaction lock product and batch, validate direction/quantity, ensure batch remaining and on-hand never go below 0 or below reserved quantity, update batch remaining + product stock, insert adjustment history.
- Reserved quantity computed from DB: sum of order item quantities for orders with `payment_status='paid'` and DB status not in (`shipped`,`delivered`,`cancelled`).
- `getInventory`: product + reserved + expired remaining from batches; `available = max(0, onHand - reserved - expiredRemaining)`; status out/low/in; cost price from latest batch cost or fallback `round(price * 0.6)`; last updated from latest batch/history or product updated_at.
- Batches/history queries filter in SQL; expiry filters validated.
- Deleting a product cascades its batches/history so existing product delete behavior is not blocked.

### 8. Admin notifications

New `admin_notifications` table:

- `id TEXT PRIMARY KEY` (`notif-...`)
- `type TEXT NOT NULL CHECK (type IN ('order','stock','payment','cancelled'))`
- `title TEXT NOT NULL`, `message TEXT NOT NULL`
- `created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`
- `read BOOLEAN NOT NULL DEFAULT FALSE`
- index on `(created_at DESC)` and `read`.

Existing mock notifications list is empty, so no legacy localStorage migration is needed. Events create notifications server-side:

- Checkout `POST /api/orders` successful order creation -> `order` notification ("New order ...").
- Admin order cancel -> `cancelled`; refund recorded -> `payment`; shipment/status updates -> `order` where useful.
- Inventory add/adjust -> `stock` notification when stock is low/out or an adjustment occurs (at minimum record restock/adjustment event).
- Notification creation should not break the primary transaction if notification insert fails only where safe; order creation can insert in the same transaction.

Admin notification service/menu fetches `/api/admin/notifications`, marks one/all read via API, persists read state in DB, and no longer relies on localStorage as source of truth (legacy localStorage key can be cleared/ignored).

### 9. Dashboard

`getDashboardData` continues to aggregate from the module services (`getProducts`, `getOrders`, `getCustomers`, `getCategories`), which now all hit Postgres. No separate dashboard table is needed. Recent activities remain derived from persisted orders (extended where useful with stock notifications/history), and top categories/best-selling products derive from persisted orders/products/categories. All existing returned shapes remain identical.

## API Surface

Admin routes (require admin session):

- Categories: `GET/POST /api/admin/categories`, `GET/PUT/DELETE /api/admin/categories/[id]`, `POST /api/admin/categories/reorder`, `POST /api/admin/categories/[id]/assign` (or PATCH with action).
- Orders: `GET /api/admin/orders`, `GET /api/admin/orders/[id]`, `PATCH /api/admin/orders/[id]` with actions `status` / `refund` (or dedicated `status` and `refund` routes).
- Payments: `GET /api/admin/payments`, `GET /api/admin/payments/[id]`, `GET /api/admin/payments/stats`, `POST /api/admin/payments/[id]/refund`.
- Customers: `GET /api/admin/customers`, `GET /api/admin/customers/[id]`, `GET /api/admin/customers/[id]/orders`.
- Enquiries: `GET /api/admin/enquiries`, `GET /api/admin/enquiries/stats`, `GET /api/admin/enquiries/[id]`, `PATCH /api/admin/enquiries/[id]` (status/note), `DELETE /api/admin/enquiries/[id]`.
- Subscribers: `GET /api/admin/subscribers`, `GET /api/admin/subscribers/stats`, `PATCH /api/admin/subscribers/[id]`, `DELETE /api/admin/subscribers/[id]`.
- Settings: `GET/PUT /api/admin/settings/store`, `GET/POST /api/admin/settings/users`, `PATCH/DELETE /api/admin/settings/users/[id]`, `GET /api/admin/settings/roles`.
- Inventory: `GET /api/admin/inventory`, `POST /api/admin/inventory/add`, `POST /api/admin/inventory/adjust`, `PATCH /api/admin/inventory/low-stock-limit`, `GET /api/admin/inventory/history`, `GET /api/admin/inventory/batches`.
- Notifications: `GET /api/admin/notifications`, `PATCH /api/admin/notifications` (mark one/all read).

Public routes (no admin session, validation + length limits):

- `POST /api/enquiries` for contact and wholesale submissions.
- `POST /api/subscribers` for footer newsletter.

Existing route behavior preserved:

- `GET/POST /api/orders` customer API unchanged in response shape; `POST` additionally writes `payment_status='pending'`, initial status history, and an order notification.
- Product admin APIs/storefront APIs/cart unchanged except category assignment validation if needed.

## Client Service Rewrites

Each existing service keeps its exported signatures/types and replaces module-level arrays/maps with API calls:

- `categories-service.ts`: API CRUD/reorder/assign; `productCount` computed server-side.
- `orders-service.ts`: list/detail/status/refund APIs. Keep static `STORE_DETAILS` available for order detail/print (static store info is configuration, not mutable admin data).
- `payments-service.ts`: payments list/detail/stats/refund APIs (derived server-side from orders + order_refunds).
- `customers-service.ts`: customers list/detail/orders APIs (DB user + orders). `getCustomerOrders(customer)` can call customer orders endpoint with customer id.
- `enquiries-service.ts`: list/stats/get/status/note/delete APIs.
- `subscribers-service.ts`: list/stats/status/delete APIs.
- `settings-service.ts`: store settings/users/roles APIs; `getCurrentAdminUser` sync export removed if unused.
- `inventory-service.ts`: inventory/add/adjust/low-limit/history/batches APIs; no direct product stock mutation calls from client.
- `notifications` module/menu: notification APIs with load/mark-read/mark-all-read; keep return shape `AdminNotification[]`.

Shared client helper in `lib/admin/admin-api.ts` or equivalent centralizes headers, JSON parsing, and error messages (products service can reuse it). No mock data arrays are used as fallback.

## Storefront Form Wiring

- `components/contact-page.tsx`: submit posts `type: "contact"` to `/api/enquiries`; preserve existing validation, auth gate, loading state, success message; add failure message if request fails.
- `components/sign-up-section.tsx`: submit posts `type: "wholesale"` to `/api/enquiries` with current fields mapped; preserve auth gate and success state; show error on failure.
- `components/site-footer.tsx`: submit posts email + `source: "Footer"` to `/api/subscribers`; preserve auth gate, success status and clearing; show failure status on error.
- No visual redesign; only error/loading states where needed.

## Data Migration and Compatibility

- Migration extends `scripts/migrate-all.mjs`; `npm run auth:migrate` runs it.
- Idempotent reruns preserve admin edits (seeds `ON CONFLICT DO NOTHING`; no destructive resets).
- Existing built-in product seed behavior remains unchanged; hidden Cherry Garlic still excluded from storefront listing/detail.
- Existing checkout orders/users become visible in admin immediately via reuse of existing tables; existing order statuses map as defined above and receive backfilled status history.
- Existing `store_settings`/admin owner seeded once from prior mock defaults.
- Category membership stays compatible with `products.category_ids` JSONB and product PATCH category action.
- Existing customer `/api/orders` responses remain intact; admin order/status changes update the same order rows.

## Build Order

1. Migration schema additions (`orders` columns/constraints + refunds/status history, categories, enquiries/notes, subscribers, settings/roles/admin users, inventory batches/history, notifications), plus shared admin session/request helpers. Verify idempotent migration and existing products untouched.
2. Categories repository/APIs/client service.
3. Orders + payments repositories/APIs/client services; update checkout order creation for initial history/notification; customers repository/APIs/client service.
4. Enquiries + subscribers repositories/admin APIs/services + public APIs + wire contact/wholesale/newsletter forms.
5. Settings/admin users/roles repository/APIs/client service with server-side guards.
6. Inventory batches/history repository/APIs/client service using product stock transactionally.
7. Notifications repository/API/menu integration and event hooks; dashboard verification over DB-backed services.
8. Cleanup unused mock imports/files, run full verification, restart production server cleanly.

## Verification

- `npx tsc --noEmit` passes.
- `npm run build` succeeds.
- Migration rerun is idempotent and preserves edited data.
- API checks with valid/invalid admin session: all list/filter/create/update/delete/reorder/stats/refund/status endpoints persist and validate; public enquiry/subscriber POSTs create rows; invalid payloads return 400; admin endpoints reject missing/invalid session with 401.
- Browser e2e (admin login + pages):
  - Create/edit/assign/reorder/delete category; reload persists; product category membership updates.
  - Existing checkout order appears in admin orders/payments/customers; advance status Placed->Packed->Shipped->Delivered with shipment, cancel allowed only before shipped, refund persisted, status history/refunds show after reload.
  - Customer detail/orders from real user + order data.
  - Submit contact, wholesale, and footer newsletter forms as logged-in customer; entries appear in admin enquiries/subscribers; enquiry status/note/delete persist; subscriber status/delete persist; stats update.
  - Save store settings and invite/role-change/deactivate/remove admin user; reload persists; self/last-owner guards enforced.
  - Add stock/batch, adjust stock, change low-stock limit; product stock and batches/history persist after reload; reserved calculation reflects paid orders.
  - Notifications appear for order/stock events and read state persists after reload.
  - Dashboard reflects DB products/orders/customers/categories.
- Storefront regressions: `/products` listing/admin product detail, hidden Cherry Garlic 404/detail exclusion, cart/checkout order creation, customer auth/order API.
- Restart Next production server and confirm admin data still loads from Postgres.
