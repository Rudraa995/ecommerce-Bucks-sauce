import { readFileSync } from 'node:fs';
import { Pool } from 'pg';

const envText = readFileSync(new URL('../.env', import.meta.url), 'utf8');
for (const line of envText.split(/\r?\n/)) {
  const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
  if (m) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
}

const databaseUrl = process.env.DATABASE_URL || process.env.NEON_DATABASE_URL;
const pool = new Pool({ connectionString: databaseUrl, ssl: { rejectUnauthorized: false } });

const schema = `
-- ============ Better Auth tables (numeric SERIAL ids) ============
CREATE TABLE IF NOT EXISTS "user" (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  "emailVerified" BOOLEAN NOT NULL DEFAULT FALSE,
  image TEXT,
  "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW(),
  username TEXT UNIQUE,
  "displayUsername" TEXT,
  "phoneNumber" TEXT UNIQUE,
  "phoneNumberVerified" BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS session (
  id SERIAL PRIMARY KEY,
  "expiresAt" TIMESTAMP NOT NULL,
  token TEXT NOT NULL UNIQUE,
  "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW(),
  "ipAddress" TEXT,
  "userAgent" TEXT,
  "userId" INTEGER NOT NULL REFERENCES "user"(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_session_user_id ON session("userId");

CREATE TABLE IF NOT EXISTS account (
  id SERIAL PRIMARY KEY,
  "accountId" TEXT NOT NULL,
  "providerId" TEXT NOT NULL,
  "userId" INTEGER NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  "accessToken" TEXT,
  "refreshToken" TEXT,
  "idToken" TEXT,
  "accessTokenExpiresAt" TIMESTAMP,
  "refreshTokenExpiresAt" TIMESTAMP,
  scope TEXT,
  password TEXT,
  "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_account_user_id ON account("userId");

CREATE TABLE IF NOT EXISTS verification (
  id SERIAL PRIMARY KEY,
  identifier TEXT NOT NULL,
  value TEXT NOT NULL,
  "expiresAt" TIMESTAMP NOT NULL,
  "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_verification_identifier ON verification(identifier);

CREATE TABLE IF NOT EXISTS jwks (
  id SERIAL PRIMARY KEY,
  "publicKey" TEXT NOT NULL,
  "privateKey" TEXT NOT NULL,
  "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
  "expiresAt" TIMESTAMP,
  alg TEXT,
  crv TEXT
);
ALTER TABLE jwks ADD COLUMN IF NOT EXISTS alg TEXT;
ALTER TABLE jwks ADD COLUMN IF NOT EXISTS crv TEXT;

CREATE TABLE IF NOT EXISTS login_challenge (
  id SERIAL PRIMARY KEY,
  token_hash TEXT NOT NULL UNIQUE,
  user_id INTEGER NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  channel TEXT NOT NULL CHECK (channel IN ('phone', 'email')),
  identifier TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  last_sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  send_count INTEGER NOT NULL DEFAULT 1,
  attempt_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS login_challenge_user_idx ON login_challenge(user_id);
CREATE INDEX IF NOT EXISTS login_challenge_expires_idx ON login_challenge(expires_at);

-- ============ Commerce tables ============
CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  sku TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  tagline TEXT,
  image TEXT,
  price NUMERIC(12,2) NOT NULL CHECK (price >= 0),
  currency VARCHAR(3) NOT NULL DEFAULT 'INR',
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cart_items (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, product_id)
);
CREATE INDEX IF NOT EXISTS idx_cart_items_user_id ON cart_items(user_id);
CREATE INDEX IF NOT EXISTS idx_cart_items_product_id ON cart_items(product_id);

CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES "user"(id) ON DELETE RESTRICT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','paid','shipped','delivered','cancelled')),
  currency VARCHAR(3) NOT NULL DEFAULT 'INR',
  subtotal NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (subtotal >= 0),
  discount NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (discount >= 0),
  shipping NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (shipping >= 0),
  total NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (total >= 0),
  phone TEXT CHECK (phone IS NULL OR phone ~ '^\\+91[0-9]{10}$'),
  email TEXT,
  first_name TEXT,
  last_name TEXT,
  address TEXT,
  apartment TEXT,
  city TEXT,
  state TEXT,
  zip TEXT,
  country TEXT,
  payment_method TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS discount NUMERIC(12,2) NOT NULL DEFAULT 0;
ALTER TABLE order_items ADD COLUMN IF NOT EXISTS discount NUMERIC(12,2) NOT NULL DEFAULT 0;
ALTER TABLE products ALTER COLUMN currency SET DEFAULT 'INR';
ALTER TABLE orders ALTER COLUMN currency SET DEFAULT 'INR';
ALTER TABLE order_items ALTER COLUMN currency SET DEFAULT 'INR';
CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at DESC);

CREATE TABLE IF NOT EXISTS order_items (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  product_name TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(12,2) NOT NULL CHECK (unit_price >= 0),
  discount NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (discount >= 0),
  line_total NUMERIC(12,2) NOT NULL CHECK (line_total >= 0),
  currency VARCHAR(3) NOT NULL DEFAULT 'INR',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_product_id ON order_items(product_id);

ALTER TABLE products ADD COLUMN IF NOT EXISTS image TEXT;

-- ============ Admin product catalog fields ============
ALTER TABLE products ADD COLUMN IF NOT EXISTS admin_id TEXT;
UPDATE products SET admin_id = sku WHERE admin_id IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS products_admin_id_key ON products(admin_id);

ALTER TABLE products ADD COLUMN IF NOT EXISTS short_description TEXT NOT NULL DEFAULT '';
ALTER TABLE products ADD COLUMN IF NOT EXISTS description TEXT NOT NULL DEFAULT '';
ALTER TABLE products ADD COLUMN IF NOT EXISTS ingredients TEXT NOT NULL DEFAULT '';
ALTER TABLE products ADD COLUMN IF NOT EXISTS compare_at_price NUMERIC(12,2);
ALTER TABLE products ADD COLUMN IF NOT EXISTS bottle_size TEXT NOT NULL DEFAULT '';
ALTER TABLE products ADD COLUMN IF NOT EXISTS images JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE products ADD COLUMN IF NOT EXISTS main_image_index INTEGER NOT NULL DEFAULT 0;
ALTER TABLE products ADD COLUMN IF NOT EXISTS card_bg TEXT NOT NULL DEFAULT '#120C08';
ALTER TABLE products ADD COLUMN IF NOT EXISTS labels JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE products ADD COLUMN IF NOT EXISTS category_ids JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE products ADD COLUMN IF NOT EXISTS stock INTEGER NOT NULL DEFAULT 0;
ALTER TABLE products ADD COLUMN IF NOT EXISTS low_stock_limit INTEGER NOT NULL DEFAULT 5;
ALTER TABLE products ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'Active';
ALTER TABLE products ADD COLUMN IF NOT EXISTS display_order INTEGER NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS product_media (
  id SERIAL PRIMARY KEY,
  product_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
  filename TEXT,
  mime_type TEXT NOT NULL,
  byte_size INTEGER NOT NULL,
  data BYTEA NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_product_media_product_id ON product_media(product_id);

-- ============ Row-Level Security ============
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS products_public_read ON products;
CREATE POLICY products_public_read ON products FOR SELECT USING (TRUE);

ALTER TABLE cart_items ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS cart_items_owner ON cart_items;
CREATE POLICY cart_items_owner ON cart_items
  USING (user_id = NULLIF(current_setting('app.user_id', true), '')::int)
  WITH CHECK (user_id = NULLIF(current_setting('app.user_id', true), '')::int);

ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS orders_owner ON orders;
CREATE POLICY orders_owner ON orders
  USING (user_id = NULLIF(current_setting('app.user_id', true), '')::int)
  WITH CHECK (user_id = NULLIF(current_setting('app.user_id', true), '')::int);

ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS order_items_owner ON order_items;
CREATE POLICY order_items_owner ON order_items
  USING (EXISTS (
    SELECT 1 FROM orders o
    WHERE o.id = order_items.order_id
      AND o.user_id = NULLIF(current_setting('app.user_id', true), '')::int
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM orders o
    WHERE o.id = order_items.order_id
      AND o.user_id = NULLIF(current_setting('app.user_id', true), '')::int
  ));

-- ============ Seed products ============
INSERT INTO products (
  admin_id, sku, slug, name, tagline, short_description, description, ingredients,
  image, images, main_image_index, card_bg, labels, category_ids,
  price, compare_at_price, bottle_size, stock, low_stock_limit, status, active,
  display_order, currency
)
VALUES
  (
    'smoked-peach-01', 'smoked-peach-01', 'smoked-peach-chipotle', 'Smoked Peach Chipotle',
    'Small-batch BBQ sauce with a smoky peach kick.',
    'Small-batch BBQ sauce with a smoky peach kick.',
    'We start with real peaches, add smoky chipotle, garlic and spices, and let them do the work. Sweet first, then smoke, then a little heat.',
    'Crushed Tomatoes, Real Peaches, Pure Cane Sugar, Apple Cider Vinegar, Chipotle Peppers, Garlic, Onion, Smoked Paprika, Sea Salt.',
    '/images/processed/jar-peach-chipotle-cutout.png',
    '[{"id":"img-1","url":"/images/processed/jar-peach-chipotle-cutout.png"},{"id":"img-2","url":"/images/processed/peach1.png"},{"id":"img-3","url":"/images/processed/peach2.png"}]'::jsonb,
    0, '#120C08',
    '["No Corn Syrup","No Seed Oils","Gluten Free","No Preservatives"]'::jsonb, '[]'::jsonb,
    200.00, 250.00, '250 ml', 0, 8, 'Active', TRUE, 1, 'INR'
  ),
  (
    'crushed-pineapple-02', 'crushed-pineapple-02', 'crushed-pineapple-sriracha', 'Crushed Pineapple Sriracha',
    'Crushed pineapple, sriracha heat and a sweet tropical kick.',
    'Crushed pineapple, sriracha heat and a sweet tropical kick.',
    'We start with real pineapple, add sriracha, garlic and spices, and keep it simple. Sweet first, then a bright kick of heat.',
    'Real Pineapple, Distilled Vinegar, Pure Cane Sugar, Red Chili Peppers, Tomato Puree, Roasted Garlic, Lime Juice, Sea Salt.',
    '/images/processed/pineapple-bottle-cutout.png',
    '[{"id":"img-1","url":"/images/processed/pineapple-bottle-cutout.png"},{"id":"img-2","url":"/images/processed/pineapple1.png"}]'::jsonb,
    0, '#120C08',
    '["No Corn Syrup","No Seed Oils","Gluten Free"]'::jsonb, '[]'::jsonb,
    200.00, NULL, '250 ml', 0, 10, 'Active', TRUE, 2, 'INR'
  ),
  (
    'crushed-habanero-garlic-03', 'crushed-habanero-garlic-03', 'crushed-habanero-garlic', 'Crushed Habanero Garlic',
    'Crushed habanero, roasted garlic and a fiery BBQ kick.',
    'Crushed habanero, roasted garlic and a fiery BBQ kick.',
    'We start with real ingredients, add heat, garlic and spices, and keep it simple. No fake flavor. Just a really good sauce.',
    'Crushed Tomatoes, Habanero Peppers, Roasted Garlic, Apple Cider Vinegar, Pure Cane Sugar, Onion, Lime Juice, Sea Salt.',
    '/images/processed/habanero-bottle-cutout.png',
    '[{"id":"img-1","url":"/images/processed/habanero-bottle-cutout.png"},{"id":"img-2","url":"/images/processed/h1.png"}]'::jsonb,
    0, '#120C08',
    '["No Corn Syrup","No Seed Oils","Gluten Free","No Preservatives"]'::jsonb, '[]'::jsonb,
    200.00, 220.00, '250 ml', 0, 5, 'Active', TRUE, 3, 'INR'
  ),
  (
    'crushed-cherry-garlic-04', 'crushed-cherry-garlic-04', 'crushed-cherry-garlic', 'Crushed Cherry Garlic',
    'Crushed cherry, roasted garlic and a savoury BBQ kick.',
    'Crushed cherry, roasted garlic and a savoury BBQ kick.',
    'We start with real ingredients, add heat, garlic and spices, and keep it simple. No fake flavor. Just a really good sauce.',
    'Crushed Dark Cherries, Tomato Puree, Apple Cider Vinegar, Roasted Garlic, Pure Cane Sugar, Onion, Sea Salt.',
    '/images/processed/cg4-bottle-cutout.png',
    '[{"id":"img-1","url":"/images/processed/cg4-bottle-cutout.png"},{"id":"img-2","url":"/images/processed/cherry1.png"}]'::jsonb,
    0, '#120C08',
    '["Gluten Free","No Preservatives"]'::jsonb, '[]'::jsonb,
    200.00, NULL, '250 ml', 0, 6, 'Hidden', FALSE, 4, 'INR'
  )
ON CONFLICT (sku) DO UPDATE SET
  admin_id = COALESCE(products.admin_id, EXCLUDED.admin_id),
  slug = EXCLUDED.slug,
  name = EXCLUDED.name,
  tagline = EXCLUDED.tagline,
  short_description = EXCLUDED.short_description,
  description = EXCLUDED.description,
  ingredients = EXCLUDED.ingredients,
  image = EXCLUDED.image,
  images = EXCLUDED.images,
  main_image_index = EXCLUDED.main_image_index,
  card_bg = EXCLUDED.card_bg,
  labels = EXCLUDED.labels,
  category_ids = EXCLUDED.category_ids,
  price = EXCLUDED.price,
  compare_at_price = EXCLUDED.compare_at_price,
  bottle_size = EXCLUDED.bottle_size,
  stock = EXCLUDED.stock,
  low_stock_limit = EXCLUDED.low_stock_limit,
  status = EXCLUDED.status,
  active = EXCLUDED.active,
  display_order = EXCLUDED.display_order,
  currency = EXCLUDED.currency,
  updated_at = NOW()
WHERE products.admin_id IS NULL;

-- ============ Admin modules schema ============
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_status TEXT NOT NULL DEFAULT 'pending';
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'orders'::regclass
      AND conname = 'orders_payment_status_check'
  ) THEN
    ALTER TABLE orders ADD CONSTRAINT orders_payment_status_check
      CHECK (payment_status IN ('pending', 'paid', 'failed', 'refunded'));
  END IF;
END $$;

ALTER TABLE orders ADD COLUMN IF NOT EXISTS razorpay_order_id TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS razorpay_payment_id TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS shipment_courier TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS shipment_tracking_number TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS shipment_shipped_at TIMESTAMPTZ;

-- Replace whichever single-column check constrains orders.status with one
-- that also allows 'packed'. Safe to rerun.
DO $$
DECLARE
  status_attnum smallint;
  con record;
BEGIN
  SELECT attnum INTO status_attnum
  FROM pg_attribute
  WHERE attrelid = 'orders'::regclass
    AND attname = 'status'
    AND NOT attisdropped;

  FOR con IN
    SELECT c.conname
    FROM pg_constraint c
    WHERE c.conrelid = 'orders'::regclass
      AND c.contype = 'c'
      AND c.conkey = ARRAY[status_attnum]
  LOOP
    EXECUTE format('ALTER TABLE orders DROP CONSTRAINT %I', con.conname);
  END LOOP;

  ALTER TABLE orders ADD CONSTRAINT orders_status_check
    CHECK (status IN ('pending', 'paid', 'packed', 'shipped', 'delivered', 'cancelled'));
END $$;

UPDATE orders
SET payment_status = 'paid'
WHERE status = 'paid' AND payment_status = 'pending';

CREATE TABLE IF NOT EXISTS order_refunds (
  id TEXT PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
  reason TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_order_refunds_order_id ON order_refunds(order_id);

CREATE TABLE IF NOT EXISTS order_status_history (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_order_status_history_order_created
  ON order_status_history(order_id, created_at);

INSERT INTO order_status_history (order_id, status, created_at)
SELECT
  o.id,
  CASE o.status
    WHEN 'packed' THEN 'Packed'
    WHEN 'shipped' THEN 'Shipped'
    WHEN 'delivered' THEN 'Delivered'
    WHEN 'cancelled' THEN 'Cancelled'
    ELSE 'Placed'
  END,
  o.created_at
FROM orders o
WHERE NOT EXISTS (
  SELECT 1 FROM order_status_history h WHERE h.order_id = o.id
);

CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  image TEXT,
  status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Hidden')),
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS enquiries (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN ('wholesale', 'contact')),
  status TEXT NOT NULL DEFAULT 'New' CHECK (status IN ('New', 'Replied', 'Closed')),
  business_name TEXT,
  contact_person TEXT,
  name TEXT,
  email TEXT,
  phone TEXT,
  city TEXT,
  expected_quantity TEXT,
  subject TEXT,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_enquiries_created_at ON enquiries(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_enquiries_type ON enquiries(type);
CREATE INDEX IF NOT EXISTS idx_enquiries_status ON enquiries(status);

CREATE TABLE IF NOT EXISTS enquiry_notes (
  id TEXT PRIMARY KEY,
  enquiry_id TEXT NOT NULL REFERENCES enquiries(id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  admin_name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_enquiry_notes_enquiry_id ON enquiry_notes(enquiry_id);

CREATE TABLE IF NOT EXISTS subscribers (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  signup_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  source TEXT NOT NULL DEFAULT 'Footer' CHECK (source IN ('Footer', 'Popup', 'Checkout')),
  status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Unsubscribed'))
);
CREATE UNIQUE INDEX IF NOT EXISTS subscribers_email_lower_idx
  ON subscribers (lower(email));

CREATE TABLE IF NOT EXISTS store_settings (
  id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  shipping_charge NUMERIC(12,2) NOT NULL DEFAULT 49,
  free_shipping_limit NUMERIC(12,2) NOT NULL DEFAULT 499,
  gst_rate NUMERIC(5,2) NOT NULL DEFAULT 18,
  prices_include_gst BOOLEAN NOT NULL DEFAULT TRUE,
  support_email TEXT,
  support_phone TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
INSERT INTO store_settings (
  id, shipping_charge, free_shipping_limit, gst_rate, prices_include_gst,
  support_email, support_phone
) VALUES (
  1, 49, 499, 18, TRUE, 'support@buckssauce.in', '+919876543210'
)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS admin_roles (
  role TEXT PRIMARY KEY,
  permissions JSONB NOT NULL DEFAULT '[]'::jsonb
);
INSERT INTO admin_roles (role, permissions) VALUES
  ('Owner', '["Products","Inventory","Orders","Refunds","Customers","Enquiries","Subscribers","Users","Settings","Reports"]'::jsonb),
  ('Manager', '["Products","Inventory","Orders","Refunds","Customers","Enquiries","Subscribers"]'::jsonb),
  ('Staff', '["View/update orders","View/update inventory","View/update enquiries"]'::jsonb)
ON CONFLICT (role) DO NOTHING;

CREATE TABLE IF NOT EXISTS admin_users (
  id SERIAL PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL REFERENCES admin_roles(role),
  status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Inactive')),
  last_login TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
INSERT INTO admin_users (username, name, email, role, status, last_login)
VALUES (
  'admin', 'Bucks Sauce Admin', 'admin@buckssauce.in', 'Owner', 'Active',
  '2027-01-01T09:00:00+05:30'
)
ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS inventory_batches (
  id TEXT PRIMARY KEY,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  batch_number TEXT NOT NULL,
  manufacture_date DATE NOT NULL,
  expiry_date DATE NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  remaining INTEGER NOT NULL CHECK (remaining >= 0),
  cost_per_bottle NUMERIC(12,2) NOT NULL DEFAULT 0,
  supplier TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_inventory_batches_product_id ON inventory_batches(product_id);

CREATE TABLE IF NOT EXISTS inventory_history (
  id TEXT PRIMARY KEY,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  product_name TEXT NOT NULL,
  batch_id TEXT REFERENCES inventory_batches(id) ON DELETE SET NULL,
  batch_number TEXT,
  type TEXT NOT NULL CHECK (type IN ('restock', 'sale', 'return', 'adjustment')),
  change INTEGER NOT NULL,
  stock_before INTEGER NOT NULL,
  stock_after INTEGER NOT NULL,
  reason TEXT NOT NULL DEFAULT '',
  order_number TEXT,
  admin_name TEXT NOT NULL DEFAULT 'Admin',
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_inventory_history_product_id ON inventory_history(product_id);
CREATE INDEX IF NOT EXISTS idx_inventory_history_created_at ON inventory_history(created_at DESC);

CREATE TABLE IF NOT EXISTS admin_notifications (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN ('order', 'stock', 'payment', 'cancelled')),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  read BOOLEAN NOT NULL DEFAULT FALSE
);
CREATE INDEX IF NOT EXISTS idx_admin_notifications_created_at ON admin_notifications(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_notifications_read ON admin_notifications(read);
`;

const run = async () => {
  await pool.query(schema);
  console.log('all tables + products ready');
  await pool.end();
};

run().catch((e) => {
  console.error(e);
  process.exit(1);
});