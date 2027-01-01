import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { authDatabase } from "@/lib/auth";
import { requireUser } from "@/lib/auth-server";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const user = await requireUser(request);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const res = await authDatabase.query(
    `SELECT product_id, name, price, quantity, image FROM cart_items WHERE user_id = $1`,
    [user.id],
  );
  const items = res.rows.map((r) => ({
    id: r.product_id,
    name: r.name,
    price: Number(r.price),
    quantity: r.quantity,
    image: r.image,
  }));
  return NextResponse.json({ items });
}

export async function PUT(request: Request) {
  const user = await requireUser(request);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => ({}));
  const items = Array.isArray(body?.items) ? body.items : [];

  const client = await authDatabase.connect();
  try {
    await client.query("BEGIN");
    await client.query(`DELETE FROM cart_items WHERE user_id = $1`, [user.id]);

    for (const it of items) {
      const productRes = await client.query(
        `SELECT name, price, image, active FROM products WHERE id = $1`,
        [String(it.id)],
      );
      const product = productRes.rows[0];
      if (!product || product.active !== true) {
        throw new Error("INVALID_PRODUCT");
      }

      await client.query(
        `INSERT INTO cart_items (id, user_id, product_id, name, price, quantity, image) VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [
          randomUUID(),
          user.id,
          String(it.id),
          product.name,
          Number(product.price),
          Math.max(1, Number(it.quantity) || 1),
          product.image ?? it.image ?? null,
        ],
      );
    }

    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK");
    if (e instanceof Error && e.message === "INVALID_PRODUCT") {
      return NextResponse.json({ error: "Invalid product" }, { status: 400 });
    }
    return NextResponse.json({ error: "Failed to save cart" }, { status: 500 });
  } finally {
    client.release();
  }

  return NextResponse.json({ ok: true });
}