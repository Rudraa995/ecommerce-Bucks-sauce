import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/server/admin-auth";
import { getStockHistoryInventory } from "@/lib/server/inventory-repository";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const denied = requireAdminSession(request);
  if (denied) return denied;
  const url = new URL(request.url);
  try {
    const history = await getStockHistoryInventory({
      productId: url.searchParams.get("productId") ?? undefined,
      type: (url.searchParams.get("type") as any) || "All",
      from: url.searchParams.get("from") ?? undefined,
      to: url.searchParams.get("to") ?? undefined,
    });
    return NextResponse.json({ history });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Could not load history." }, { status: 500 });
  }
}