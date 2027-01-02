import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/server/admin-auth";
import { toErrorResponse } from "@/lib/server/api-errors";
import {
  deleteAdminCategory,
  getAdminCategory,
  updateAdminCategory,
} from "@/lib/server/categories-repository";
import type { CategoryFormInput } from "@/lib/admin/categories/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const denied = requireAdminSession(request);
  if (denied) return denied;

  const { id } = await params;
  try {
    const category = await getAdminCategory(id);
    if (!category) {
      return NextResponse.json({ error: "Category not found." }, { status: 404 });
    }
    return NextResponse.json({ category });
  } catch (error) {
    return toErrorResponse(error, "Could not load category.");
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const denied = requireAdminSession(request);
  if (denied) return denied;

  const { id } = await params;
  const body = (await request.json().catch(() => null)) as CategoryFormInput | null;
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Invalid category data." }, { status: 400 });
  }
  if (!Array.isArray(body.productIds)) {
    return NextResponse.json(
      { error: "Product IDs must be an array." },
      { status: 400 },
    );
  }

  try {
    const category = await updateAdminCategory(id, body);
    return NextResponse.json({ category });
  } catch (error) {
    return toErrorResponse(error, "Could not update category.");
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const denied = requireAdminSession(request);
  if (denied) return denied;

  const { id } = await params;
  try {
    const result = await deleteAdminCategory(id);
    return NextResponse.json({
      deleted: result.deleted,
      affectedCount: result.affectedCount,
    });
  } catch (error) {
    return toErrorResponse(error, "Could not delete category.");
  }
}
