import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/server/admin-auth";
import { listInventory } from "@/lib/server/inventory-repository";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const denied = requireAdminSession(request);
  if (denied) return denied;
  const url = new URL(request.url);
  try {
    const items = await listInventory({
      search: url.searchParams.get("search") ?? "",
      status: (url.searchParams.get("status") as any) || "All",
    });
    return NextResponse.json({ items });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Could not load inventory." }, { status: 500 });
  }
}