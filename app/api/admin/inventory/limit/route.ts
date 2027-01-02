import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/server/admin-auth";
import { updateLowStockLimitInventory } from "@/lib/server/inventory-repository";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(request: Request) {
  const denied = requireAdminSession(request);
  if (denied) return denied;
  const body = (await request.json().catch(() => null)) as any;
  if (!body) return NextResponse.json({ error: "Invalid data." }, { status: 400 });
  try {
    const lowStockLimit = await updateLowStockLimitInventory(body.productId, Number(body.lowStockLimit));
    return NextResponse.json({ lowStockLimit });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not update limit.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}