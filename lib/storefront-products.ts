export type StorefrontProduct = {
  /** Cart/order item id. Matches the Postgres SKU so cart & checkout can resolve it. */
  id: string;
  adminId: string;
  sku: string;
  slug: string;
  name: string;
  tagline: string;
  shortDescription: string;
  description: string;
  ingredients: string;
  price: number;
  compareAtPrice: number | null;
  bottleSize: string;
  images: string[];
  mainImage: string;
  cardBg: string;
  accent: string;
  labels: string[];
  categoryIds: string[];
  stock: number;
  displayOrder: number;
  heatLabel: string;
};
