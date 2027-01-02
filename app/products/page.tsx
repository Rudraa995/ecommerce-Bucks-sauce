import type { Metadata } from "next";
import { ProductsBrowser } from "@/components/products-browser";
import { SiteFooter } from "@/components/site-footer";
import { listStorefrontProducts } from "@/lib/server/products-repository";
import type { StorefrontProduct } from "@/lib/storefront-products";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Products — Bucks Sauce",
  description:
    "Browse the Bucks Sauce lineup of small-batch sauces.",
};

export default async function ProductsPage() {
  let products: StorefrontProduct[] = [];
  try {
    products = await listStorefrontProducts();
  } catch (error) {
    console.error("Failed to load storefront products:", error);
  }

  return (
    <>
      <main id="main-content" className="bg-[#100B06]">
        <ProductsBrowser initialProducts={products} />
      </main>
      <SiteFooter />
    </>
  );
}
