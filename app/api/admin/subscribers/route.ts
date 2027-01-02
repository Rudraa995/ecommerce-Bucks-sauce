import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/server/admin-auth";
import { listAdminSubscribers } from "@/lib/server/subscribers-repository";
import type { SubscriberFilters } from "@/lib/admin/subscribers/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const denied = requireAdminSession(request);
  if (denied) return denied;
  const url = new URL(request.url);
  const filters: SubscriberFilters = {
    search: url.searchParams.get("search") ?? "",
    status: (url.searchParams.get("status") as SubscriberFilters["status"]) || "All",
    from: url.searchParams.get("from") ?? undefined,
    to: url.searchParams.get("to") ?? undefined,
    sort: "date",
    dir: (url.searchParams.get("dir") as "asc" | "desc") || "desc",
    page: Number(url.searchParams.get("page") ?? "1"),
    pageSize: Number(url.searchParams.get("pageSize") ?? "10"),
  };
  try {
    const result = await listAdminSubscribers(filters);
    return NextResponse.json(result);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Could not load subscribers." }, { status: 500 });
  }
}