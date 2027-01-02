import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/server/admin-auth";
import { toErrorResponse } from "@/lib/server/api-errors";
import {
  listAdminCategories,
  createAdminCategory,
} from "@/lib/server/categories-repository";
import type { CategoryFilters, CategoryFormInput } from "@/lib/admin/categories/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const denied = requireAdminSession(request);
  if (denied) return denied;

  const url = new URL(request.url);
  const filters: CategoryFilters = {
    search: url.searchParams.get("search") ?? "",
    status: (url.searchParams.get("status") as CategoryFilters["status"]) || "All",
  };

  try {
    const categories = await listAdminCategories(filters);
    return NextResponse.json({ categories });
  } catch (error) {
    return toErrorResponse(error, "Could not load categories.");
  }
}

export async function POST(request: Request) {
  const denied = requireAdminSession(request);
  if (denied) return denied;

  const body = (await request.json().catch(() => null)) as CategoryFormInput | null;
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Invalid category data." }, { status: 400 });
  }

  try {
    const category = await createAdminCategory(body);
    return NextResponse.json({ category }, { status: 201 });
  } catch (error) {
    return toErrorResponse(error, "Could not create category.");
  }
}
