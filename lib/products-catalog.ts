import { PRODUCT_COLORS } from "@/lib/cart-pricing";
import { PRODUCT_DETAILS } from "@/lib/product-details";
import { PRODUCTS } from "@/lib/products";

export type CatalogProduct = {
  id: string;
  slug: string;
  name: string;
  price: number;
  image: string;
  accent: string;
  tagline: string;
  heatLabel: string;
};

const BOTTLE_BY_SLUG: Record<string, string> = {
  "smoked-peach-chipotle": "/images/processed/jar-peach-chipotle-cutout.png",
  "crushed-pineapple-sriracha": "/images/processed/pineapple-bottle-cutout.png",
  "crushed-habanero-garlic": "/images/processed/habanero-bottle-cutout.png",
  "crushed-cherry-garlic": "/images/processed/cg4-bottle-cutout.png",
};

const PRODUCT_ORDER = [
  "smoked-peach-chipotle",
  "crushed-pineapple-sriracha",
  "crushed-habanero-garlic",
  "crushed-cherry-garlic",
];

/**
 * Products page catalogue: the four real Bucks Sauce bottles in display order.
 * Prices, names and taglines come from the existing product data so the
 * listing, detail pages and cart stay in sync.
 */
export const PRODUCT_CATALOG: CatalogProduct[] = PRODUCT_ORDER.flatMap((slug) => {
  const detail = PRODUCT_DETAILS.find((entry) => entry.slug === slug);
  if (!detail) return [];
  const base = PRODUCTS.find((entry) => entry.id === detail.id);
  return [
    {
      id: detail.id,
      slug: detail.slug,
      name: detail.name,
      price: detail.price,
      image: BOTTLE_BY_SLUG[detail.slug] ?? detail.mainBottle,
      accent: PRODUCT_COLORS[detail.id] ?? detail.accent,
      tagline: base?.tagline ?? detail.tasteProfile[0] ?? "",
      heatLabel: detail.heatLabel,
    },
  ];
});
