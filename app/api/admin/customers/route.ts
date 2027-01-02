import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/server/admin-auth";
import { listAdminCustomers } from "@/lib/server/customers-repository";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const denied = requireAdminSession(request);
  if (denied) return denied;
  const url = new URL(request.url);
  try {
    const result = await listAdminCustomers({
      search: url.searchParams.get("search") ?? "",
      from: url.searchParams.get("from") ?? undefined,
      to: url.searchParams.get("to") ?? undefined,
      hasOrders: (url.searchParams.get("hasOrders") as any) || "all",
      sort: (url.searchParams.get("sort") as any) || "joinDate",
      dir: (url.searchParams.get("dir") as any) || "desc",
      page: Number(url.searchParams.get("page") ?? "1"),
      pageSize: Number(url.searchParams.get("pageSize") ?? "10"),
    });
    return NextResponse.json(result);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Could not load customers." }, { status: 500 });
  }
}