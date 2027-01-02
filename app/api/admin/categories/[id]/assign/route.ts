import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/server/admin-auth";
import { toErrorResponse } from "@/lib/server/api-errors";
import { assignCategoryProducts } from "@/lib/server/categories-repository";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const denied = requireAdminSession(request);
  if (denied) return denied;

  const { id } = await params;
  const body = (await request.json().catch(() => null)) as { productIds?: unknown } | null;
  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body) ||
    !Array.isArray(body.productIds)
  ) {
    return NextResponse.json(
      { error: "Product IDs must be an array." },
      { status: 400 },
    );
  }
  const productIds = body.productIds.map((productId) => String(productId));

  try {
    await assignCategoryProducts(id, productIds);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return toErrorResponse(error, "Could not assign products.");
  }
}
