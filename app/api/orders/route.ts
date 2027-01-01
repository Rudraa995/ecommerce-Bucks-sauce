import { NextResponse } from "next/server";
import { authDatabase } from "@/lib/auth";
import { requireUser } from "@/lib/auth-server";

export const runtime = "nodejs";

function normalizeIndianPhone(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const digits = value.replace(/\D/g, "");
  let local = "";
  if (digits.length === 10) local = digits;
  else if (digits.length === 12 && digits.startsWith("91")) local = digits.slice(2);
  else if (digits.length === 13 && digits.startsWith("091")) local = digits.slice(3);
  else if (digits.length > 10) local = digits.slice(-10);
  if (!/^\d{10}$/.test(local)) return null;
  return `+91${local}`;
}

export async function GET(request: Request) {
  const user = await requireUser(request);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const ordersRes = await authDatabase.query(
    `SELECT id, status, currency, subtotal, discount, shipping, total, phone, email, payment_method, created_at
     FROM orders WHERE user_id = $1 ORDER BY created_at DESC`,
    [user.id],
  );
  const ids = ordersRes.rows.map((r) => r.id);
  const itemsByOrder: Record<number, unknown[]> = {};
  if (ids.length) {
    const itemsRes = await authDatabase.query(
      `SELECT oi.order_id, oi.product_id, p.sku, oi.product_name, oi.quantity,
              oi.unit_price, oi.discount, oi.line_total, oi.currency, p.image
       FROM order_items oi
       JOIN products p ON p.id = oi.product_id
       WHERE oi.order_id = ANY($1::int[])`,
      [ids],
    );
    for (const row of itemsRes.rows) {
      (itemsByOrder[row.order_id] ||= []).push({
        productId: row.product_id,
        id: row.sku,
        name: row.product_name,
        quantity: row.quantity,
        unitPrice: Number(row.unit_price),
        discount: Number(row.discount),
        lineTotal: Number(row.line_total),
        currency: row.currency,
        image: row.image,
      });
    }
  }

  const orders = ordersRes.rows.map((r) => ({
    id: r.id,
    status: r.status,
    currency: r.currency,
    subtotal: Number(r.subtotal),
    discount: Number(r.discount),
    shipping: Number(r.shipping),
    total: Number(r.total),
    phone: r.phone,
    email: r.email,
    paymentMethod: r.payment_method,
    createdAt: r.created_at,
    items: itemsByOrder[r.id] || [],
  }));
  return NextResponse.json({ orders });
}

export async function POST(request: Request) {
  const user = await requireUser(request);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => ({}));
  const rawItems = Array.isArray(body?.items) ? body.items : [];
  if (!rawItems.length) {
    return NextResponse.json({ error: "No items" }, { status: 400 });
  }

  const phone = normalizeIndianPhone(body?.phone ?? user.phoneNumber);
  if (body?.phone !== undefined && phone === null) {
    return NextResponse.json(
      { error: "Phone number must be a valid 10-digit Indian number" },
      { status: 400 },
    );
  }

  // Resolve products and compute all money on the server.
  const lines: Array<{
    productId: number;
    name: string;
    unitPrice: number;
    quantity: number;
    discount: number;
    lineTotal: number;
    currency: string;
  }> = [];
  for (const item of rawItems) {
    const rawId = String(item?.id ?? "").trim();
    if (!rawId) continue;
    const numericId = /^\d+$/.test(rawId) ? Number(rawId) : null;
    const result = numericId
      ? await authDatabase.query(
          `SELECT id, name, price, currency FROM products WHERE id = $1 AND active = TRUE`,
          [numericId],
        )
      : await authDatabase.query(
          `SELECT id, name, price, currency FROM products WHERE sku = $1 AND active = TRUE`,
          [rawId],
        );
    const product = result.rows[0];
    if (!product) continue;
    const quantity = Math.max(1, Math.floor(Number(item?.quantity) || 1));
    const unitPrice = Number(product.price);
    lines.push({
      productId: product.id,
      name: product.name,
      unitPrice,
      quantity,
      discount: 0,
      lineTotal: Math.round(unitPrice * quantity * 100) / 100,
      currency: product.currency,
    });
  }

  if (!lines.length) {
    return NextResponse.json({ error: "No valid products" }, { status: 400 });
  }

  // Mirror the storefront 3-pack discount exactly (3 bottles save ₹50,
  // spread evenly per bottle with leftover cents to earlier lines).
  const PACK_SIZE = 3;
  const PACK_SAVINGS_CENTS = 5000;
  const totalQuantity = lines.reduce((sum, l) => sum + l.quantity, 0);
  const packCount = Math.floor(totalQuantity / PACK_SIZE);
  const savingsCents = packCount * PACK_SAVINGS_CENTS;
  if (savingsCents > 0 && totalQuantity > 0) {
    const baseShare = Math.floor(savingsCents / totalQuantity);
    let remainder = savingsCents - baseShare * totalQuantity;
    for (const line of lines) {
      let lineSavings = baseShare * line.quantity;
      if (remainder > 0) {
        const extra = Math.min(remainder, line.quantity);
        lineSavings += extra;
        remainder -= extra;
      }
      line.discount = lineSavings / 100;
      line.lineTotal = Math.round((line.lineTotal * 100 - lineSavings)) / 100;
    }
  }

  const currency = lines[0].currency;
  const subtotalCents = lines.reduce(
    (sum, l) => sum + Math.round((l.unitPrice * l.quantity) * 100),
    0,
  );
  const subtotal = subtotalCents / 100;
  const discount = savingsCents / 100;
  const shipping = 0;
  const total = Math.round((subtotalCents - savingsCents) + shipping * 100) / 100;

  const client = await authDatabase.connect();
  let orderId = 0;
  try {
    await client.query("BEGIN");
    const orderRes = await client.query(
      `INSERT INTO orders
         (user_id, status, currency, subtotal, discount, shipping, total, phone, email,
          first_name, last_name, address, apartment, city, state, zip, country, payment_method)
       VALUES ($1,'pending',$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)
       RETURNING id`,
      [
        user.id,
        currency,
        subtotal,
        discount,
        shipping,
        total,
        phone,
        body?.email ?? user.email,
        body?.firstName ?? null,
        body?.lastName ?? null,
        body?.address ?? null,
        body?.apartment ?? null,
        body?.city ?? null,
        body?.state ?? null,
        body?.zip ?? null,
        body?.country ?? null,
        body?.paymentMethod ?? null,
      ],
    );
    orderId = orderRes.rows[0].id;
    for (const line of lines) {
      await client.query(
        `INSERT INTO order_items
           (order_id, product_id, product_name, quantity, unit_price, discount, line_total, currency)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
        [
          orderId,
          line.productId,
          line.name,
          line.quantity,
          line.unitPrice,
          line.discount,
          line.lineTotal,
          line.currency,
        ],
      );
    }
    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK");
    return NextResponse.json({ error: "Failed to save order" }, { status: 500 });
  } finally {
    client.release();
  }

  return NextResponse.json({
    orderId,
    currency,
    subtotal,
    discount,
    shipping,
    total,
  });
}