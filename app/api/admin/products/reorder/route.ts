import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/server/admin-auth";
import { reorderAdminProducts } from "@/lib/server/products-repository";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const denied = requireAdminSession(request);
  if (denied) return denied;

  const body = (await request.json().catch(() => null)) as { orderedIds?: unknown } | null;
  const orderedIds = Array.isArray(body?.orderedIds)
    ? body.orderedIds.map((id) => String(id))
    : [];

  try {
    const products = await reorderAdminProducts(orderedIds);
    return NextResponse.json({ products });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Could not reorder products." }, { status: 500 });
  }
}
