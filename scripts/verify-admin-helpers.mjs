// Shared helpers for admin API/schema verification scripts.
import { readFileSync } from "node:fs";
import { Pool } from "pg";

function loadEnv() {
  try {
    const envText = readFileSync(new URL("../.env", import.meta.url), "utf8");
    for (const line of envText.split(/\r?\n/)) {
      const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (!match) continue;
      if (process.env[match[1]] === undefined) {
        process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, "");
      }
    }
  } catch {
    // `.env` is optional if variables are already exported.
  }
}

loadEnv();

const databaseUrl = process.env.DATABASE_URL || process.env.NEON_DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL is missing. Add the connection string to .env.");
}

const pool = new Pool({
  connectionString: databaseUrl,
  ssl: { rejectUnauthorized: false },
});

const ADMIN_SESSION = {
  adminId: "admin",
  username: "admin",
  displayName: "Bucks Sauce Admin",
  role: "admin",
};

let passed = 0;
let failed = 0;

export function check(name, condition, detail) {
  if (condition) {
    passed++;
    console.log(`PASS ${name}`);
  } else {
    failed++;
    const suffix = detail === undefined ? "" : ` :: ${JSON.stringify(detail)}`;
    console.log(`FAIL ${name}${suffix}`);
  }
}

export async function finish() {
  console.log(`\n${passed} passed, ${failed} failed`);
  await pool.end().catch(() => {});
  process.exit(failed > 0 ? 1 : 0);
}

/** Run a SQL statement and return the resulting rows. */
export async function dbQuery(text, params = []) {
  const result = await pool.query(text, params);
  return result.rows;
}

/**
 * Fetch a JSON API endpoint. Adds the demo admin session header by default;
 * pass `admin: false` to test unauthenticated requests.
 */
export async function api(baseUrl, path, options = {}) {
  const { method = "GET", body, admin = true, headers = {} } = options;
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;
  const requestHeaders = {
    ...(isFormData ? {} : { "content-type": "application/json" }),
    ...(admin ? { "x-bucks-admin-session": JSON.stringify(ADMIN_SESSION) } : {}),
    ...headers,
  };

  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: requestHeaders,
    body:
      body === undefined
        ? undefined
        : isFormData || typeof body === "string"
          ? body
          : JSON.stringify(body),
    cache: "no-store",
  });

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }
  return { status: response.status, data };
}

function getCookieHeader(response) {
  const setCookies =
    typeof response.headers.getSetCookie === "function"
      ? response.headers.getSetCookie()
      : [];
  if (setCookies.length) {
    return setCookies.map((value) => value.split(";")[0]).join("; ");
  }
  const single = response.headers.get("set-cookie");
  return single ? single.split(";")[0] : "";
}

function parseBody(text) {
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

/**
 * Creates a Better Auth customer and signs in with username, returning the
 * session cookie header and the signed-in user object.
 */
export async function createCustomerAndLogin(baseUrl, input = {}) {
  const { username, email } = input;
  const password = input.password ?? "SauceTest123!";
  if (!username || !email) {
    throw new Error("createCustomerAndLogin requires username and email.");
  }

  const post = async (path, body, cookie) => {
    const response = await fetch(`${baseUrl}${path}`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: baseUrl,
        ...(cookie ? { cookie } : {}),
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    const text = await response.text();
    return {
      response,
      data: parseBody(text),
      cookie: getCookieHeader(response),
    };
  };

  const signUp = await post("/api/auth/sign-up/email", {
    email,
    password,
    name: input.name ?? username,
    username,
    displayUsername: username,
  });
  if (!signUp.response.ok) {
    throw new Error(
      `Customer sign-up failed (${signUp.response.status}): ${JSON.stringify(signUp.data)}`,
    );
  }

  const signIn = await post("/api/auth/sign-in/username", {
    username,
    password,
    rememberMe: true,
  });
  if (!signIn.response.ok || !signIn.cookie) {
    throw new Error(
      `Customer sign-in failed (${signIn.response.status}): ${JSON.stringify(signIn.data)}`,
    );
  }

  const user = signIn.data?.user ?? signUp.data?.user ?? null;
  return { cookie: signIn.cookie, user };
}

/** Remove a test customer and all rows that depend on it. */
export async function cleanupCustomer(userId) {
  if (userId === undefined || userId === null || userId === "") return;

  await dbQuery(`DELETE FROM orders WHERE user_id = $1`, [userId]);
  await dbQuery(`DELETE FROM cart_items WHERE user_id = $1`, [userId]);
  await dbQuery(`DELETE FROM login_challenge WHERE user_id = $1`, [userId]);
  await dbQuery(`DELETE FROM session WHERE "userId" = $1`, [userId]);
  await dbQuery(`DELETE FROM account WHERE "userId" = $1`, [userId]);
  await dbQuery(`DELETE FROM "user" WHERE id = $1`, [userId]);
}

/**
 * Create a temporary product through the admin products API and return its
 * admin product id. Defaults to stock 0, low stock limit 2 and unique
 * slug/sku values.
 */
export async function createTestProduct(baseUrl, overrides = {}) {
  const stamp = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const defaults = {
    name: `Test Product ${stamp}`,
    slug: `test-product-${stamp}`,
    sku: `test-sku-${stamp}`,
    shortDescription: "Temporary test product",
    description: "Temporary test product",
    ingredients: "",
    price: 100,
    compareAtPrice: null,
    bottleSize: "250 ml",
    images: [
      { id: "img-1", url: "/images/processed/jar-peach-chipotle-cutout.png" },
    ],
    mainImageIndex: 0,
    cardBg: "#120C08",
    labels: [],
    categoryIds: [],
    stock: 0,
    lowStockLimit: 2,
    status: "Active",
    displayOrder: 999,
  };

  const result = await api(baseUrl, "/api/admin/products", {
    method: "POST",
    body: { ...defaults, ...overrides },
  });
  if (result.status < 200 || result.status >= 300) {
    throw new Error(
      `createTestProduct failed (${result.status}): ${JSON.stringify(result.data)}`,
    );
  }
  const id = result.data?.product?.id;
  if (!id) {
    throw new Error(
      `createTestProduct returned no product id: ${JSON.stringify(result.data)}`,
    );
  }
  return id;
}
