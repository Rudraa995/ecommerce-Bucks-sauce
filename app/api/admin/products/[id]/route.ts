import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/server/admin-auth";
import {
  ProductValidationError,
  deleteAdminProduct,
  getAdminProduct,
  patchAdminProduct,
  updateAdminProduct,
} from "@/lib/server/products-repository";
import type { ProductFormInput } from "@/lib/admin/products/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function errorResponse(error: unknown, fallback: string, status = 400) {
  if (error instanceof ProductValidationError) {
    return NextResponse.json({ error: error.message }, { status });
  }
  console.error(error);
  return NextResponse.json({ error: fallback }, { status: 500 });
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const denied = requireAdminSession(request);
  if (denied) return denied;

  const { id } = await params;
  try {
    const product = await getAdminProduct(id);
    if (!product) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }
    return NextResponse.json({ product });
  } catch (error) {
    return errorResponse(error, "Could not load product.", 500);
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const denied = requireAdminSession(request);
  if (denied) return denied;

  const { id } = await params;
  const body = (await request.json().catch(() => null)) as ProductFormInput | null;
  if (!body) {
    return NextResponse.json({ error: "Invalid product data." }, { status: 400 });
  }

  try {
    const product = await updateAdminProduct(id, body);
    return NextResponse.json({ product });
  } catch (error) {
    return errorResponse(error, "Could not update product.");
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const denied = requireAdminSession(request);
  if (denied) return denied;

  const { id } = await params;
  const body = (await request.json().catch(() => null)) as
    | { action?: string; stock?: number; lowStockLimit?: number; categoryIds?: string[] }
    | null;
  if (!body || !body.action) {
    return NextResponse.json({ error: "Invalid update request." }, { status: 400 });
  }

  try {
    if (body.action === "stock") {
      const product = await patchAdminProduct(id, {
        action: "stock",
        stock: Number(body.stock),
      });
      return NextResponse.json({ product });
    }
    if (body.action === "lowStockLimit") {
      const product = await patchAdminProduct(id, {
        action: "lowStockLimit",
        lowStockLimit: Number(body.lowStockLimit),
      });
      return NextResponse.json({ product });
    }
    if (body.action === "categories") {
      const product = await patchAdminProduct(id, {
        action: "categories",
        categoryIds: Array.isArray(body.categoryIds)
          ? body.categoryIds.map((categoryId) => String(categoryId))
          : [],
      });
      return NextResponse.json({ product });
    }
    return NextResponse.json({ error: "Unknown update action." }, { status: 400 });
  } catch (error) {
    return errorResponse(error, "Could not update product.");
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
    await deleteAdminProduct(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof ProductValidationError && /not found/i.test(error.message)) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    return errorResponse(error, "Could not delete product.");
  }
}
