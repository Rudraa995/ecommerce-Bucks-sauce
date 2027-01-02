import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/server/admin-auth";
import { listAdminOrders } from "@/lib/server/orders-repository";
import type { OrderFilters } from "@/lib/admin/orders/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const denied = requireAdminSession(request);
  if (denied) return denied;
  const url = new URL(request.url);
  const filters: OrderFilters = {
    search: url.searchParams.get("search") ?? "",
    paymentStatus: (url.searchParams.get("paymentStatus") as OrderFilters["paymentStatus"]) || "All",
    orderStatus: (url.searchParams.get("orderStatus") as OrderFilters["orderStatus"]) || "All",
    from: url.searchParams.get("from") ?? undefined,
    to: url.searchParams.get("to") ?? undefined,
    sort: (url.searchParams.get("sort") as OrderFilters["sort"]) || "date",
    dir: (url.searchParams.get("dir") as OrderFilters["dir"]) || "desc",
    page: Number(url.searchParams.get("page") ?? "1"),
    pageSize: Number(url.searchParams.get("pageSize") ?? "10"),
  };
  try {
    const result = await listAdminOrders(filters);
    return NextResponse.json(result);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Could not load orders." }, { status: 500 });
  }
}