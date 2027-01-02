import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/server/admin-auth";
import { getBatchesInventory } from "@/lib/server/inventory-repository";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const denied = requireAdminSession(request);
  if (denied) return denied;
  const url = new URL(request.url);
  try {
    const batches = await getBatchesInventory({
      productId: url.searchParams.get("productId") ?? undefined,
      expired: url.searchParams.get("expired") === "true",
      expiringInDays: url.searchParams.get("expiringInDays") ? Number(url.searchParams.get("expiringInDays")) : undefined,
    });
    return NextResponse.json({ batches });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Could not load batches." }, { status: 500 });
  }
}