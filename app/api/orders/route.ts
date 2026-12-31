import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { authDatabase } from "@/lib/auth";
import { requireUser } from "@/lib/auth-server";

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
  const total = items.reduce(
    (sum: number, it: any) => sum + Number(it.price) * Number(it.quantity),
    0,
  );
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
    await client.query(
      `INSERT INTO orders (id, user_id, status, total, latitude, longitude) VALUES ($1, $2, $3, $4, $5, $6)`,
      [orderId, user.id, "pending", total, latitude, longitude],
    );
    for (const it of items) {
      await client.query(
        `INSERT INTO order_items (id, order_id, product_id, name, price, quantity, image) VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [
          randomUUID(),
          orderId,
          String(it.id),
          String(it.name),
          Number(it.price),
          Math.max(1, Number(it.quantity) || 1),
          it.image ?? null,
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

  return NextResponse.json({ orderId, total });
}