import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/server/admin-auth";
import {
  ProductValidationError,
  createAdminProduct,
  listAdminProducts,
} from "@/lib/server/products-repository";
import type { ProductFilters, ProductFormInput } from "@/lib/admin/products/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function errorResponse(error: unknown, fallback: string) {
  if (error instanceof ProductValidationError) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  console.error(error);
  return NextResponse.json({ error: fallback }, { status: 500 });
}

export async function GET(request: Request) {
  const denied = requireAdminSession(request);
  if (denied) return denied;

  const url = new URL(request.url);
  const filters: ProductFilters = {
    search: url.searchParams.get("search") ?? "",
    status: (url.searchParams.get("status") as ProductFilters["status"]) || "All",
    categoryId: url.searchParams.get("categoryId") || "All",
    lowStock: url.searchParams.get("lowStock") === "true",
    outOfStock: url.searchParams.get("outOfStock") === "true",
  };

  try {
    const products = await listAdminProducts(filters);
    return NextResponse.json({ products });
  } catch (error) {
    return errorResponse(error, "Could not load products.");
  }
}

export async function POST(request: Request) {
  const denied = requireAdminSession(request);
  if (denied) return denied;

  const body = (await request.json().catch(() => null)) as ProductFormInput | null;
  if (!body) {
    return NextResponse.json({ error: "Invalid product data." }, { status: 400 });
  }

  try {
    const product = await createAdminProduct(body);
    return NextResponse.json({ product }, { status: 201 });
  } catch (error) {
    return errorResponse(error, "Could not create product.");
  }
}
