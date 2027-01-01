import { NextResponse } from "next/server";
import { authDatabase } from "@/lib/auth";
import { requireUser } from "@/lib/auth-server";

export const runtime = "nodejs";

async function resolveProducts(
  items: Array<{ id: string | number; quantity?: number }>,
) {
  const resolved: Array<{
    productId: number;
    sku: string;
    name: string;
    price: number;
    currency: string;
    image: string | null;
    quantity: number;
  }> = [];

  for (const item of items) {
    const rawId = String(item.id ?? "").trim();
    if (!rawId) continue;
    const qty = Math.max(1, Math.floor(Number(item.quantity) || 1));
    const numericId = /^\d+$/.test(rawId) ? Number(rawId) : null;
    const result = numericId
      ? await authDatabase.query(
          `SELECT id, sku, name, price, currency, image FROM products WHERE id = $1 AND active = TRUE`,
          [numericId],
        )
      : await authDatabase.query(
          `SELECT id, sku, name, price, currency, image FROM products WHERE sku = $1 AND active = TRUE`,
          [rawId],
        );
    const product = result.rows[0];
    if (!product) continue;
    resolved.push({
      productId: product.id,
      sku: product.sku,
      name: product.name,
      price: Number(product.price),
      currency: product.currency,
      image: product.image,
      quantity: qty,
    });
  }
  return resolved;
}

export async function GET(request: Request) {
  const user = await requireUser(request);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const res = await authDatabase.query(
    `SELECT c.product_id, c.quantity, p.sku, p.name, p.price, p.currency, p.image
     FROM cart_items c
     JOIN products p ON p.id = c.product_id
     WHERE c.user_id = $1
     ORDER BY c.created_at`,
    [user.id],
  );
  const items = res.rows.map((r) => ({
    id: r.sku,
    productId: r.product_id,
    name: r.name,
    price: Number(r.price),
    currency: r.currency,
    quantity: r.quantity,
    image: r.image,
  }));
  return NextResponse.json({ items });
}

export async function PUT(request: Request) {
  const user = await requireUser(request);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => ({}));
  const rawItems = Array.isArray(body?.items) ? body.items : [];
  const items = await resolveProducts(rawItems);

  const client = await authDatabase.connect();
  try {
    await client.query("BEGIN");
    await client.query(`DELETE FROM cart_items WHERE user_id = $1`, [user.id]);
    for (const it of items) {
      await client.query(
        `INSERT INTO cart_items (user_id, product_id, quantity)
         VALUES ($1, $2, $3)
         ON CONFLICT (user_id, product_id)
         DO UPDATE SET quantity = EXCLUDED.quantity, updated_at = NOW()`,
        [user.id, it.productId, it.quantity],
      );
    }
    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK");
    return NextResponse.json({ error: "Failed to save cart" }, { status: 500 });
  } finally {
    client.release();
  }

  const saved = await authDatabase.query(
    `SELECT c.product_id, c.quantity, p.sku, p.name, p.price, p.currency, p.image
     FROM cart_items c
     JOIN products p ON p.id = c.product_id
     WHERE c.user_id = $1
     ORDER BY c.created_at`,
    [user.id],
  );
  return NextResponse.json({
    ok: true,
    items: saved.rows.map((r) => ({
      id: r.sku,
      productId: r.product_id,
      name: r.name,
      price: Number(r.price),
      currency: r.currency,
      quantity: r.quantity,
      image: r.image,
    })),
  });
}