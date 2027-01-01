import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { authDatabase } from "@/lib/auth";
import { requireUser } from "@/lib/auth-server";
import { getCartPricing } from "@/lib/cart-pricing";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const user = await requireUser(request);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const ordersRes = await authDatabase.query(
    `SELECT id, status, total, created_at, latitude, longitude FROM orders WHERE user_id = $1 ORDER BY created_at DESC`,
    [user.id],
  );
  const ids = ordersRes.rows.map((r) => r.id);
  let itemsByOrder: Record<string, any[]> = {};
  if (ids.length) {
    const itemsRes = await authDatabase.query(
      `SELECT order_id, product_id, name, price, quantity, image FROM order_items WHERE order_id = ANY($1::text[])`,
      [ids],
    );
    for (const row of itemsRes.rows) {
      (itemsByOrder[row.order_id] ||= []).push({
        id: row.product_id,
        name: row.name,
        price: Number(row.price),
        quantity: row.quantity,
        image: row.image,
      });
    }
  }

  const orders = ordersRes.rows.map((r) => ({
    id: r.id,
    status: r.status,
    total: Number(r.total),
    createdAt: r.created_at,
    latitude: r.latitude === null ? null : Number(r.latitude),
    longitude: r.longitude === null ? null : Number(r.longitude),
    items: itemsByOrder[r.id] || [],
  }));
  return NextResponse.json({ orders });
}

export async function POST(request: Request) {
  const user = await requireUser(request);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => ({}));
  const items = Array.isArray(body?.items) ? body.items : [];
  if (!items.length) {
    return NextResponse.json({ error: "No items" }, { status: 400 });
  }

  const orderId = randomUUID();
  const latitude =
    typeof body?.latitude === "number" &&
    Number.isFinite(body.latitude) &&
    body.latitude >= -90 &&
    body.latitude <= 90
      ? body.latitude
      : null;
  const longitude =
    typeof body?.longitude === "number" &&
    Number.isFinite(body.longitude) &&
    body.longitude >= -180 &&
    body.longitude <= 180
      ? body.longitude
      : null;

  const client = await authDatabase.connect();
  try {
    await client.query("BEGIN");

    const pricedItems: { id: string; price: number; quantity: number }[] = [];
    const productData: Record<string, { name: string; price: number; image: string | null }> = {};

    for (const it of items) {
      const productRes = await client.query(
        `SELECT name, price, image, active FROM products WHERE id = $1`,
        [String(it.id)],
      );
      const product = productRes.rows[0];
      if (!product || product.active !== true) {
        throw new Error("INVALID_PRODUCT");
      }

      const quantity = Math.max(1, Number(it.quantity) || 1);
      pricedItems.push({
        id: String(it.id),
        price: Number(product.price),
        quantity,
      });
      productData[String(it.id)] = {
        name: product.name,
        price: Number(product.price),
        image: product.image ?? it.image ?? null,
      };
    }

    const pricing = getCartPricing(pricedItems);
    const total = pricing.totalCents / 100;

    await client.query(
      `INSERT INTO orders (id, user_id, status, total, latitude, longitude) VALUES ($1, $2, $3, $4, $5, $6)`,
      [orderId, user.id, "pending", total, latitude, longitude],
    );

    for (const it of items) {
      const product = productData[String(it.id)];
      await client.query(
        `INSERT INTO order_items (id, order_id, product_id, name, price, quantity, image) VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [
          randomUUID(),
          orderId,
          String(it.id),
          product.name,
          product.price,
          Math.max(1, Number(it.quantity) || 1),
          product.image,
        ],
      );
    }

    await client.query("COMMIT");
    return NextResponse.json({ orderId, total });
  } catch (e) {
    await client.query("ROLLBACK");
    if (e instanceof Error && e.message === "INVALID_PRODUCT") {
      return NextResponse.json({ error: "Invalid product" }, { status: 400 });
    }
    return NextResponse.json({ error: "Failed to save order" }, { status: 500 });
  } finally {
    client.release();
  }
}