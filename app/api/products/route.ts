import { NextResponse } from "next/server";
import { listStorefrontProducts } from "@/lib/server/products-repository";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const products = await listStorefrontProducts();
    return NextResponse.json(
      { products },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Could not load products." }, { status: 500 });
  }
}
