import { authDatabase } from "@/lib/auth";
import { PRODUCT_COLORS } from "@/lib/cart-pricing";
import { PRODUCT_DETAILS } from "@/lib/product-details";
import type {
  AdminProduct,
  ProductFilters,
  ProductFormInput,
  ProductImage,
} from "@/lib/admin/products/types";
import type { StorefrontProduct } from "@/lib/storefront-products";

export class ProductValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProductValidationError";
  }
}

type DbRow = Record<string, unknown>;

function parseJsonArray<T>(value: unknown): T[] {
  if (Array.isArray(value)) return value as T[];
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? (parsed as T[]) : [];
    } catch {
      return [];
    }
  }
  return [];
}

function parseImages(value: unknown): ProductImage[] {
  return parseJsonArray<Record<string, unknown>>(value)
    .filter((item) => item && typeof item.url === "string" && item.url.trim())
    .map((item, index) => ({
      id: typeof item.id === "string" && item.id ? item.id : `img-${index + 1}`,
      url: String(item.url).trim(),
    }));
}

function parseLabels(value: unknown): string[] {
  return parseJsonArray<unknown>(value)
    .filter((label): label is string => typeof label === "string")
    .map((label) => label.trim())
    .filter(Boolean);
}

function parseCategoryIds(value: unknown): string[] {
  return parseJsonArray<unknown>(value)
    .filter((id): id is string => typeof id === "string" || typeof id === "number")
    .map((id) => String(id));
}

function toIso(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string") {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? value : parsed.toISOString();
  }
  return new Date().toISOString();
}

export function rowToAdminProduct(row: DbRow): AdminProduct {
  const images = parseImages(row.images);
  const mainImageIndex = Number(row.main_image_index) || 0;
  return {
    id: String(row.admin_id ?? row.sku ?? ""),
    name: String(row.name ?? ""),
    slug: String(row.slug ?? ""),
    shortDescription: String(row.short_description ?? row.tagline ?? ""),
    description: String(row.description ?? ""),
    ingredients: String(row.ingredients ?? ""),
    price: Number(row.price) || 0,
    compareAtPrice:
      row.compare_at_price === null || row.compare_at_price === undefined
        ? null
        : Number(row.compare_at_price),
    bottleSize: String(row.bottle_size ?? ""),
    images,
    mainImageIndex: Math.min(Math.max(0, mainImageIndex), Math.max(0, images.length - 1)),
    cardBg: String(row.card_bg ?? "#120C08"),
    labels: parseLabels(row.labels),
    categoryIds: parseCategoryIds(row.category_ids),
    stock: Number(row.stock) || 0,
    lowStockLimit: Number(row.low_stock_limit) || 0,
    sku: String(row.sku ?? ""),
    status: row.status === "Hidden" ? "Hidden" : "Active",
    displayOrder: Number(row.display_order) || 0,
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  };
}

function rowToStorefrontProduct(row: DbRow): StorefrontProduct {
  const admin = rowToAdminProduct(row);
  const mainImage =
    admin.images[admin.mainImageIndex]?.url ??
    admin.images[0]?.url ??
    (typeof row.image === "string" ? row.image : "");
  const staticDetail = PRODUCT_DETAILS.find((entry) => entry.slug === admin.slug);
  return {
    id: admin.sku,
    adminId: admin.id,
    sku: admin.sku,
    slug: admin.slug,
    name: admin.name,
    tagline: admin.shortDescription,
    shortDescription: admin.shortDescription,
    description: admin.description,
    ingredients: admin.ingredients,
    price: admin.price,
    compareAtPrice: admin.compareAtPrice,
    bottleSize: admin.bottleSize || "250 ml",
    images: admin.images.map((image) => image.url),
    mainImage,
    cardBg: admin.cardBg || "#120C08",
    accent: PRODUCT_COLORS[admin.sku] ?? admin.cardBg ?? "#EF8F4A",
    labels: admin.labels,
    categoryIds: admin.categoryIds,
    stock: admin.stock,
    displayOrder: admin.displayOrder,
    heatLabel: staticDetail?.heatLabel ?? "Small Batch",
  };
}

function slugToAdminId(slug: string) {
  const base = slug.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "product";
  return `prod-${base}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

type CleanProductInput = Omit<AdminProduct, "id" | "createdAt" | "updatedAt">;

function validateAndNormalizeInput(input: ProductFormInput): CleanProductInput {
  const name = String(input.name ?? "").trim();
  const slug = String(input.slug ?? "").trim();
  const sku = String(input.sku ?? "").trim();
  const shortDescription = String(input.shortDescription ?? "").trim();
  const description = String(input.description ?? "").trim();
  const ingredients = String(input.ingredients ?? "").trim();
  const bottleSize = String(input.bottleSize ?? "").trim();
  const cardBg = String(input.cardBg ?? "").trim() || "#120C08";
  const status = input.status === "Hidden" ? "Hidden" : "Active";

  const price = Number(input.price);
  const compareRaw = String(input.compareAtPrice ?? "").trim();
  const compareAtPrice = compareRaw ? Number(compareRaw) : null;
  const stock = Number(input.stock);
  const lowStockLimit = Number(input.lowStockLimit);
  const displayOrder = Number(input.displayOrder);

  if (!name) throw new ProductValidationError("Name is required.");
  if (!slug) throw new ProductValidationError("Slug is required.");
  if (!Number.isFinite(price) || price <= 0) {
    throw new ProductValidationError("Price must be greater than 0.");
  }
  if (compareAtPrice !== null && (!Number.isFinite(compareAtPrice) || compareAtPrice <= price)) {
    throw new ProductValidationError("Crossed-out price must be higher than the price.");
  }
  if (!sku) throw new ProductValidationError("SKU is required.");
  if (!Number.isInteger(stock) || stock < 0) {
    throw new ProductValidationError("Stock must be a whole number of 0 or more.");
  }
  if (!Number.isInteger(lowStockLimit) || lowStockLimit < 0) {
    throw new ProductValidationError("Low-stock limit must be a whole number of 0 or more.");
  }
  const images = Array.isArray(input.images)
    ? input.images
        .map((image, index) => ({
          id: String(image?.id ?? `img-${index + 1}`),
          url: String(image?.url ?? "").trim(),
        }))
        .filter((image) => image.url)
    : [];
  if (!images.length) throw new ProductValidationError("At least one image is required.");
  if (!Number.isFinite(displayOrder) || displayOrder < 0) {
    throw new ProductValidationError("Display order must be 0 or more.");
  }

  const labels = Array.isArray(input.labels)
    ? input.labels.map((label) => String(label).trim()).filter(Boolean)
    : [];
  const categoryIds = Array.isArray(input.categoryIds)
    ? input.categoryIds.map((id) => String(id))
    : [];

  return {
    name,
    slug,
    shortDescription,
    description,
    ingredients,
    price,
    compareAtPrice,
    bottleSize,
    images,
    mainImageIndex: Math.min(Math.max(0, Number(input.mainImageIndex) || 0), images.length - 1),
    cardBg,
    labels,
    categoryIds,
    stock,
    lowStockLimit,
    sku,
    status,
    displayOrder,
  };
}

function mainImageFor(input: CleanProductInput) {
  return input.images[input.mainImageIndex]?.url ?? input.images[0]?.url ?? null;
}

function mediaIdsFromImages(images: ProductImage[]): number[] {
  return images
    .map((image) => /^\/api\/product-media\/(\d+)$/.exec(image.url))
    .filter((match): match is RegExpExecArray => match !== null)
    .map((match) => Number(match[1]))
    .filter((id) => Number.isInteger(id) && id > 0);
}

async function linkProductMedia(productId: number, images: ProductImage[]) {
  const ids = mediaIdsFromImages(images);
  if (!ids.length) return;
  await authDatabase.query(
    `UPDATE product_media SET product_id = $1 WHERE id = ANY($2::int[])`,
    [productId, ids],
  );
}

async function assertUnique(
  fields: { slug: string; sku: string },
  excludeDbId?: number,
) {
  const result = await authDatabase.query(
    `SELECT id, slug, sku FROM products
     WHERE (slug = $1 OR sku = $2)
       AND ($3::int IS NULL OR id <> $3)`,
    [fields.slug, fields.sku, excludeDbId ?? null],
  );
  for (const row of result.rows as DbRow[]) {
    if (row.slug === fields.slug) {
      throw new ProductValidationError("That slug is already in use. Choose a different one.");
    }
    if (row.sku === fields.sku) {
      throw new ProductValidationError("That SKU is already in use. Choose a different one.");
    }
  }
}

function isUniqueViolation(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: string }).code === "23505"
  );
}

export async function listAdminProducts(filters: ProductFilters = {}): Promise<AdminProduct[]> {
  const {
    search = "",
    status = "All",
    categoryId = "All",
    lowStock = false,
    outOfStock = false,
  } = filters;
  const where: string[] = [];
  const params: unknown[] = [];

  if (status !== "All") {
    params.push(status);
    where.push(`status = $${params.length}`);
  }
  if (categoryId && categoryId !== "All") {
    params.push(categoryId);
    where.push(`category_ids ? $${params.length}`);
  }
  if (lowStock) where.push("(stock > 0 AND stock <= low_stock_limit)");
  if (outOfStock) where.push("stock = 0");
  if (search.trim()) {
    params.push(`%${search.trim()}%`);
    where.push(`(name ILIKE $${params.length} OR sku ILIKE $${params.length})`);
  }

  const sql = `SELECT * FROM products
    ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
    ORDER BY display_order ASC, name ASC`;
  const result = await authDatabase.query(sql, params);
  return (result.rows as DbRow[]).map(rowToAdminProduct);
}

export async function getAdminProduct(id: string): Promise<AdminProduct | null> {
  const result = await authDatabase.query(
    `SELECT * FROM products WHERE admin_id = $1 OR sku = $1 LIMIT 1`,
    [id],
  );
  const row = result.rows[0] as DbRow | undefined;
  return row ? rowToAdminProduct(row) : null;
}

export async function createAdminProduct(input: ProductFormInput): Promise<AdminProduct> {
  const clean = validateAndNormalizeInput(input);
  const adminId = slugToAdminId(clean.slug);
  await assertUnique({ slug: clean.slug, sku: clean.sku });

  try {
    const result = await authDatabase.query(
      `INSERT INTO products (
        admin_id, sku, slug, name, tagline, short_description, description, ingredients,
        image, images, main_image_index, card_bg, labels, category_ids,
        price, compare_at_price, bottle_size, stock, low_stock_limit, status, active,
        display_order, currency
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8,
        $9, $10::jsonb, $11, $12, $13::jsonb, $14::jsonb,
        $15, $16, $17, $18, $19, $20, $21,
        $22, 'INR'
      ) RETURNING *`,
      [
        adminId,
        clean.sku,
        clean.slug,
        clean.name,
        clean.shortDescription,
        clean.shortDescription,
        clean.description,
        clean.ingredients,
        mainImageFor(clean),
        JSON.stringify(clean.images),
        clean.mainImageIndex,
        clean.cardBg,
        JSON.stringify(clean.labels),
        JSON.stringify(clean.categoryIds),
        clean.price,
        clean.compareAtPrice,
        clean.bottleSize,
        clean.stock,
        clean.lowStockLimit,
        clean.status,
        clean.status === "Active",
        clean.displayOrder,
      ],
    );
    const row = result.rows[0] as DbRow;
    await linkProductMedia(Number(row.id), clean.images);
    return rowToAdminProduct(row);
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new ProductValidationError("That slug or SKU is already in use. Choose a different one.");
    }
    throw error;
  }
}

export async function updateAdminProduct(
  id: string,
  input: ProductFormInput,
): Promise<AdminProduct> {
  const existingResult = await authDatabase.query(
    `SELECT id FROM products WHERE admin_id = $1 OR sku = $1 LIMIT 1`,
    [id],
  );
  const existing = existingResult.rows[0] as DbRow | undefined;
  if (!existing) throw new ProductValidationError("Product not found.");

  const dbId = Number(existing.id);
  const clean = validateAndNormalizeInput(input);
  await assertUnique({ slug: clean.slug, sku: clean.sku }, dbId);

  try {
    const result = await authDatabase.query(
      `UPDATE products SET
        sku = $2, slug = $3, name = $4, tagline = $5, short_description = $6,
        description = $7, ingredients = $8, image = $9, images = $10::jsonb,
        main_image_index = $11, card_bg = $12, labels = $13::jsonb, category_ids = $14::jsonb,
        price = $15, compare_at_price = $16, bottle_size = $17, stock = $18,
        low_stock_limit = $19, status = $20, active = $21, display_order = $22,
        updated_at = NOW()
      WHERE id = $1 RETURNING *`,
      [
        dbId,
        clean.sku,
        clean.slug,
        clean.name,
        clean.shortDescription,
        clean.shortDescription,
        clean.description,
        clean.ingredients,
        mainImageFor(clean),
        JSON.stringify(clean.images),
        clean.mainImageIndex,
        clean.cardBg,
        JSON.stringify(clean.labels),
        JSON.stringify(clean.categoryIds),
        clean.price,
        clean.compareAtPrice,
        clean.bottleSize,
        clean.stock,
        clean.lowStockLimit,
        clean.status,
        clean.status === "Active",
        clean.displayOrder,
      ],
    );
    const row = result.rows[0] as DbRow;
    await linkProductMedia(dbId, clean.images);
    return rowToAdminProduct(row);
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new ProductValidationError("That slug or SKU is already in use. Choose a different one.");
    }
    throw error;
  }
}

export async function patchAdminProduct(
  id: string,
  patch:
    | { action: "stock"; stock: number }
    | { action: "lowStockLimit"; lowStockLimit: number }
    | { action: "categories"; categoryIds: string[] },
): Promise<AdminProduct> {
  const existingResult = await authDatabase.query(
    `SELECT id FROM products WHERE admin_id = $1 OR sku = $1 LIMIT 1`,
    [id],
  );
  const existing = existingResult.rows[0] as DbRow | undefined;
  if (!existing) throw new ProductValidationError("Product not found.");
  const dbId = Number(existing.id);

  let result;
  if (patch.action === "stock") {
    if (!Number.isInteger(patch.stock) || patch.stock < 0) {
      throw new ProductValidationError("Stock must be a whole number of 0 or more.");
    }
    result = await authDatabase.query(
      `UPDATE products SET stock = $2, updated_at = NOW() WHERE id = $1 RETURNING *`,
      [dbId, patch.stock],
    );
  } else if (patch.action === "lowStockLimit") {
    if (!Number.isInteger(patch.lowStockLimit) || patch.lowStockLimit < 0) {
      throw new ProductValidationError("Low-stock limit must be a whole number of 0 or more.");
    }
    result = await authDatabase.query(
      `UPDATE products SET low_stock_limit = $2, updated_at = NOW() WHERE id = $1 RETURNING *`,
      [dbId, patch.lowStockLimit],
    );
  } else {
    result = await authDatabase.query(
      `UPDATE products SET category_ids = $2::jsonb, updated_at = NOW() WHERE id = $1 RETURNING *`,
      [dbId, JSON.stringify(patch.categoryIds ?? [])],
    );
  }
  return rowToAdminProduct(result.rows[0] as DbRow);
}

export async function deleteAdminProduct(id: string): Promise<void> {
  const result = await authDatabase.query(
    `DELETE FROM products WHERE admin_id = $1 OR sku = $1 RETURNING id`,
    [id],
  );
  if (result.rows.length === 0) throw new ProductValidationError("Product not found.");
}

export async function reorderAdminProducts(orderedIds: string[]): Promise<AdminProduct[]> {
  const client = await authDatabase.connect();
  try {
    await client.query("BEGIN");
    for (let index = 0; index < orderedIds.length; index++) {
      await client.query(
        `UPDATE products SET display_order = $2, updated_at = NOW()
         WHERE admin_id = $1 OR sku = $1`,
        [orderedIds[index], index + 1],
      );
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
  return listAdminProducts();
}

export async function listStorefrontProducts(): Promise<StorefrontProduct[]> {
  const result = await authDatabase.query(
    `SELECT * FROM products
     WHERE active = TRUE AND status = 'Active'
     ORDER BY display_order ASC, name ASC`,
  );
  return (result.rows as DbRow[]).map(rowToStorefrontProduct);
}

export async function getStorefrontProductBySlug(
  slug: string,
): Promise<StorefrontProduct | null> {
  const result = await authDatabase.query(
    `SELECT * FROM products
     WHERE slug = $1 AND active = TRUE AND status = 'Active'
     LIMIT 1`,
    [slug],
  );
  const row = result.rows[0] as DbRow | undefined;
  return row ? rowToStorefrontProduct(row) : null;
}

export async function createProductMedia(input: {
  filename: string | null;
  mimeType: string;
  byteSize: number;
  data: Buffer;
}): Promise<{ id: number; url: string }> {
  const result = await authDatabase.query(
    `INSERT INTO product_media (filename, mime_type, byte_size, data)
     VALUES ($1, $2, $3, $4) RETURNING id`,
    [input.filename, input.mimeType, input.byteSize, input.data],
  );
  const id = Number((result.rows[0] as DbRow).id);
  return { id, url: `/api/product-media/${id}` };
}

export async function getProductMedia(
  id: number,
): Promise<{ mimeType: string; data: Buffer; filename: string | null } | null> {
  const result = await authDatabase.query(
    `SELECT mime_type, data, filename FROM product_media WHERE id = $1`,
    [id],
  );
  const row = result.rows[0] as DbRow | undefined;
  if (!row) return null;
  const data = Buffer.isBuffer(row.data) ? row.data : Buffer.from(row.data as Uint8Array);
  return {
    mimeType: String(row.mime_type ?? "application/octet-stream"),
    data,
    filename: typeof row.filename === "string" ? row.filename : null,
  };
}
