import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/server/admin-auth";
import {
  listAdminEnquiries,
  createPublicEnquiry,
} from "@/lib/server/enquiries-repository";
import type { EnquiryFilters } from "@/lib/admin/enquiries/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const denied = requireAdminSession(request);
  if (denied) return denied;

  const url = new URL(request.url);
  const filters: EnquiryFilters = {
    type: (url.searchParams.get("type") as EnquiryFilters["type"]) || undefined,
    search: url.searchParams.get("search") ?? "",
    status: (url.searchParams.get("status") as EnquiryFilters["status"]) || "All",
    from: url.searchParams.get("from") ?? undefined,
    to: url.searchParams.get("to") ?? undefined,
    city: url.searchParams.get("city") ?? undefined,
    sort: "date",
    dir: (url.searchParams.get("dir") as "asc" | "desc") || "desc",
    page: Number(url.searchParams.get("page") ?? "1"),
    pageSize: Number(url.searchParams.get("pageSize") ?? "10"),
  };

  try {
    const result = await listAdminEnquiries(filters);
    return NextResponse.json(result);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Could not load enquiries." }, { status: 500 });
  }
}