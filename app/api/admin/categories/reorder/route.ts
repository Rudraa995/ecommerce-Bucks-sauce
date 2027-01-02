import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/server/admin-auth";
import { toErrorResponse } from "@/lib/server/api-errors";
import { reorderAdminCategories } from "@/lib/server/categories-repository";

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
    const categories = await reorderAdminCategories(orderedIds);
    return NextResponse.json({ categories });
  } catch (error) {
    return toErrorResponse(error, "Could not reorder categories.");
  }
}
