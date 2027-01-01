import { readFileSync } from 'node:fs';
import { Pool } from 'pg';

const envText = readFileSync(new URL('../.env', import.meta.url), 'utf8');
for (const line of envText.split(/\r?\n/)) {
  const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
  if (m) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
}
const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
const BASE = 'http://localhost:3000';
const results = [];
const ok = (name, pass, detail = '') => {
  results.push({ name, pass, detail });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
};

// ---------- 1. Public pages ----------
const pages = ['/', '/about', '/shop', '/shop/smoked-peach-chipotle', '/store', '/wholesale', '/contact', '/login', '/signup', '/checkout', '/faq'];
for (const p of pages) {
  try {
    const r = await fetch(BASE + p, { redirect: 'manual' });
    ok(`page ${p}`, r.status < 400 || r.status === 307 || r.status === 302, `status ${r.status}`);
  } catch (e) {
    ok(`page ${p}`, false, e.message);
  }
}

// ---------- 2. Auth flow ----------
const stamp = Date.now();
const user = {
  username: `smoke${stamp}`.slice(0, 28),
  email: `smoke${stamp}@example.com`,
  phone: '9876543210',
  password: 'SmokePass123!',
};
let cookie = '';
const captureCookie = (res) => {
  const sc = res.headers.getSetCookie?.() ?? [];
  if (sc.length) cookie = sc.map((c) => c.split(';')[0]).join('; ');
};

let signupRes = await fetch(BASE + '/api/signup', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Origin: BASE },
  body: JSON.stringify(user),
});
let signupBody = await signupRes.json().catch(() => ({}));
ok('POST /api/signup', signupRes.ok && signupBody?.user?.id != null, `status ${signupRes.status} id=${signupBody?.user?.id}`);
const userId = Number(signupBody?.user?.id);

// inspect DB rows after signup
const dbUser = await pool.query('SELECT id, email, "phoneNumber", "phoneNumberVerified" FROM "user" WHERE id = $1', [userId]).catch(() => ({ rows: [] }));
ok('DB user row', dbUser.rows.length === 1 && dbUser.rows[0].phoneNumber === '+919876543210', JSON.stringify(dbUser.rows[0]));
const dbAcc = await pool.query('SELECT "userId", password FROM account WHERE "userId" = $1', [userId]).catch(() => ({ rows: [] }));
ok('DB account password is hash (not plaintext)', dbAcc.rows.length === 1 && dbAcc.rows[0].password !== user.password && dbAcc.rows[0].password.length > 20, dbAcc.rows[0] ? `len=${dbAcc.rows[0].password.length}` : 'missing');

// sign in
let signinRes = await fetch(BASE + '/api/auth/sign-in/email', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Origin: BASE },
  body: JSON.stringify({ email: user.email, password: user.password }),
});
captureCookie(signinRes);
ok('POST /api/auth/sign-in/email', signinRes.ok, `status ${signinRes.status}`);

// me
let meRes = await fetch(BASE + '/api/account/me', { headers: { Cookie: cookie } });
let meBody = await meRes.json().catch(() => ({}));
ok('GET /api/account/me', meRes.ok && Number(meBody?.user?.id) === userId, JSON.stringify(meBody?.user));

// cart
let cartPut = await fetch(BASE + '/api/cart', {
  method: 'PUT',
  headers: { 'Content-Type': 'application/json', Cookie: cookie },
  body: JSON.stringify({ items: [{ id: 'smoked-peach-01', quantity: 2 }, { id: 'crushed-cherry-garlic-04', quantity: 1 }] }),
});
let cartPutBody = await cartPut.json().catch(() => ({}));
ok('PUT /api/cart', cartPut.ok && cartPutBody?.items?.length === 2, `status ${cartPut.status} items=${cartPutBody?.items?.length}`);
const dbCart = await pool.query('SELECT c.user_id, c.product_id, c.quantity, p.sku FROM cart_items c JOIN products p ON p.id=c.product_id WHERE c.user_id=$1 ORDER BY p.sku', [userId]);
ok('DB cart_items persisted with FK', dbCart.rows.length === 2 && dbCart.rows.every(r => Number.isInteger(r.product_id)), JSON.stringify(dbCart.rows));
let cartGet = await fetch(BASE + '/api/cart', { headers: { Cookie: cookie } });
let cartGetBody = await cartGet.json().catch(() => ({}));
ok('GET /api/cart', cartGet.ok && cartGetBody?.items?.length === 2, JSON.stringify(cartGetBody?.items));

// orders (client sends bogus price to confirm server ignores it)
let orderPost = await fetch(BASE + '/api/orders', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Cookie: cookie },
  body: JSON.stringify({
    items: [{ id: 'smoked-peach-01', quantity: 3, price: 0.01 }],
    phone: '98765 43210',
    firstName: 'Smoke',
    lastName: 'Tester',
    address: '1 Test Road',
    city: 'Mumbai',
    state: 'Maharashtra',
    zip: '400001',
    country: 'India',
  }),
});
let orderBody = await orderPost.json().catch(() => ({}));
ok('POST /api/orders (server-side pricing + 3-pack discount + phone)', orderPost.ok && orderBody.subtotal === 600 && orderBody.discount === 50 && orderBody.total === 550 && orderBody.currency === 'INR', `status ${orderPost.status} ${JSON.stringify(orderBody)}`);
const dbOrder = await pool.query('SELECT id, user_id, total, currency, phone, status FROM orders WHERE id=$1', [orderBody.orderId]).catch(() => ({ rows: [] }));
ok('DB order row saved', dbOrder.rows.length === 1 && dbOrder.rows[0].phone === '+919876543210' && dbOrder.rows[0].user_id === userId, JSON.stringify(dbOrder.rows[0]));
const dbItems = await pool.query('SELECT oi.order_id, oi.product_id, oi.quantity, oi.unit_price, oi.discount, oi.line_total, oi.currency FROM order_items oi WHERE oi.order_id=$1', [orderBody.orderId]).catch(() => ({ rows: [] }));
ok('DB order_items saved with FK + server price + discount', dbItems.rows.length === 1 && dbItems.rows[0].unit_price === '200.00' && dbItems.rows[0].discount === '50.00' && dbItems.rows[0].line_total === '550.00', JSON.stringify(dbItems.rows[0]));
let orderGet = await fetch(BASE + '/api/orders', { headers: { Cookie: cookie } });
let orderGetBody = await orderGet.json().catch(() => ({}));
ok('GET /api/orders', orderGet.ok && orderGetBody?.orders?.length === 1, `orders=${orderGetBody?.orders?.length}`);

// invalid phone rejected
let badPhone = await fetch(BASE + '/api/orders', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Cookie: cookie },
  body: JSON.stringify({ items: [{ id: 'smoked-peach-01', quantity: 1 }], phone: 'abc' }),
});
ok('POST /api/orders rejects bad phone', badPhone.status === 400, `status ${badPhone.status}`);

// unauthenticated access rejected
let unauth = await fetch(BASE + '/api/orders');
ok('GET /api/orders requires auth', unauth.status === 401, `status ${unauth.status}`);

// cleanup
await pool.query('DELETE FROM order_items WHERE order_id=$1', [orderBody.orderId]).catch(() => {});
await pool.query('DELETE FROM orders WHERE id=$1', [orderBody.orderId]).catch(() => {});
await pool.query('DELETE FROM cart_items WHERE user_id=$1', [userId]).catch(() => {});
await pool.query('DELETE FROM session WHERE "userId"=$1', [userId]).catch(() => {});
await pool.query('DELETE FROM account WHERE "userId"=$1', [userId]).catch(() => {});
await pool.query('DELETE FROM "user" WHERE id=$1', [userId]).catch(() => {});

// ---------- 3. DB schema integrity ----------
const tables = ['user', 'account', 'session', 'verification', 'jwks', 'login_challenge', 'products', 'cart_items', 'orders', 'order_items'];
const tRes = await pool.query("SELECT table_name FROM information_schema.tables WHERE table_schema='public'");
const names = new Set(tRes.rows.map(r => r.table_name));
ok('All expected tables exist', tables.every(t => names.has(t)), [...names].sort().join(', '));
const fks = await pool.query(`
  SELECT tc.table_name, kcu.column_name, ccu.table_name AS ref_table, ccu.column_name AS ref_column
  FROM information_schema.table_constraints tc
  JOIN information_schema.key_column_usage kcu ON tc.constraint_name = kcu.constraint_name
  JOIN information_schema.constraint_column_usage ccu ON ccu.constraint_name = tc.constraint_name
  WHERE tc.constraint_type='FOREIGN KEY' AND tc.table_schema='public'
`);
console.log('\nForeign keys:');
for (const r of fks.rows) console.log(`  ${r.table_name}.${r.column_name} -> ${r.ref_table}.${r.ref_column}`);
const idx = await pool.query("SELECT tablename, indexname FROM pg_indexes WHERE schemaname='public' ORDER BY tablename, indexname");
console.log('\nIndexes:', idx.rows.length);
const products = await pool.query('SELECT id, sku, name, price, currency FROM products ORDER BY id');
ok('Products seeded (4)', products.rows.length === 4, JSON.stringify(products.rows.map(p => [p.id, p.sku, p.price, p.currency])));

const failed = results.filter(r => !r.pass);
console.log(`\nSUMMARY: ${results.length - failed.length}/${results.length} passed, ${failed.length} failed`);
await pool.end();
process.exit(failed.length ? 1 : 0);