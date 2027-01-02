import { notFound } from "next/navigation";
import StaticProductDetailPage from "@/components/shop/static-product-detail";
import { AdminProductDetail } from "@/components/shop/admin-product-detail";
import { PRODUCT_DETAILS } from "@/lib/product-details";
import { getStorefrontProductBySlug } from "@/lib/server/products-repository";

export const dynamic = "force-dynamic";

export default async function ProductRoutePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const isStaticProduct = PRODUCT_DETAILS.some((entry) => entry.slug === slug);

  let product = null;
  try {
    product = await getStorefrontProductBySlug(slug);
  } catch (error) {
    console.error("Failed to load product:", error);
    // Keep the built-in pages available if the database is temporarily down.
    if (isStaticProduct) return <StaticProductDetailPage />;
  }

  if (!product) {
    notFound();
  }

  // Keep the rich, hand-designed detail page for the four original flavours.
  if (isStaticProduct) {
    return <StaticProductDetailPage />;
  }

  return <AdminProductDetail product={product} />;
}
