export type ProductStatus = "Active" | "Hidden";

export type ProductLabel =
  | "No Corn Syrup"
  | "No Seed Oils"
  | "Gluten Free"
  | "No Preservatives";

export const FIXED_LABELS: ProductLabel[] = [
  "No Corn Syrup",
  "No Seed Oils",
  "Gluten Free",
  "No Preservatives",
];

export type ProductImage = {
  id: string;
  url: string;
};

export type AdminProduct = {
  id: string;
  name: string;
  slug: string;
  shortDescription: string;
  description: string;
  ingredients: string;
  price: number;
  compareAtPrice: number | null;
  bottleSize: string;
  images: ProductImage[];
  mainImageIndex: number;
  cardBg: string;
  labels: string[];
  categoryIds: string[];
  stock: number;
  lowStockLimit: number;
  sku: string;
  status: ProductStatus;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
};

export type ProductFilters = {
  search?: string;
  status?: ProductStatus | "All";
  categoryId?: string | "All";
  lowStock?: boolean;
  outOfStock?: boolean;
};

export type ProductFormInput = {
  name: string;
  slug: string;
  shortDescription: string;
  description: string;
  ingredients: string;
  price: string;
  compareAtPrice: string;
  bottleSize: string;
  images: ProductImage[];
  mainImageIndex: number;
  cardBg: string;
  labels: string[];
  categoryIds: string[];
  stock: string;
  lowStockLimit: string;
  sku: string;
  status: ProductStatus;
  displayOrder: string;
};
