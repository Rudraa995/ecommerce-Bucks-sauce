import type { PoolClient } from "pg";
import { authDatabase } from "@/lib/auth";
import { RequestValidationError, ResourceNotFoundError } from "@/lib/server/api-errors";
import { createDomainId } from "@/lib/server/ids";
import type {
  AdminCategory,
  CategoryFilters,
  CategoryFormInput,
  CategoryStatus,
} from "@/lib/admin/categories/types";

export type AdminCategoryWithCount = AdminCategory & { productCount: number };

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

function toCategoryStatus(value: unknown): CategoryStatus {
  return value === "Hidden" ? "Hidden" : "Active";
}

function rowToAdminCategory(row: DbRow): AdminCategory {
  return {
    id: String(row.id ?? ""),
    name: String(row.name ?? ""),
    slug: String(row.slug ?? ""),
    description: String(row.description ?? ""),
    image: row.image === null || row.image === undefined || row.image === "" ? null : String(row.image),
    status: toCategoryStatus(row.status),
    displayOrder: Number(row.display_order) || 0,
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  };
}

function isUniqueViolation(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: string }).code === "23505"
  );
}

type NormalizedCategoryInput = {
  name: string;
  slug: string;
  description: string;
  image: string | null;
  status: CategoryStatus;
  displayOrder: number | null;
  productIds: string[];
};

function normalizeInput(input: CategoryFormInput): NormalizedCategoryInput {
  const name = String(input?.name ?? "").trim();
  const slug = String(input?.slug ?? "").trim();
  const description = String(input?.description ?? "").trim();
  const image = String(input?.image ?? "").trim() || null;
  const status = toCategoryStatus(input?.status);

  if (!name) throw new RequestValidationError("Name is required.");
  if (!slug) throw new RequestValidationError("Slug is required.");

  const rawOrder =
    input?.displayOrder === null || input?.displayOrder === undefined
      ? ""
      : String(input.displayOrder).trim();
  let displayOrder: number | null = null;
  if (rawOrder !== "") {
    const parsed = Number(rawOrder);
    if (!Number.isInteger(parsed) || parsed < 0) {
      throw new RequestValidationError("Display order must be 0 or more.");
    }
    displayOrder = parsed;
  }

  const productIds = Array.isArray(input?.productIds)
    ? Array.from(
        new Set(
          input.productIds
            .map((id) => String(id).trim())
            .filter(Boolean),
        ),
      )
    : [];

  return {
    name,
    slug,
    description,
    image,
    status,
    displayOrder,
    productIds,
  };
}

async function withTransaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await authDatabase.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Syncs product membership for a category. Reads each product's category_ids
 * JSONB array and only updates products whose membership actually changes.
 */
async function applyCategoryAssignments(
  client: PoolClient,
  categoryId: string,
  productIds: string[],
) {
  const desired = new Set(productIds);
  const result = await client.query(
    `SELECT id, admin_id, sku, category_ids FROM products`,
  );
  for (const row of result.rows as DbRow[]) {
    const adminId = String(row.admin_id ?? "");
    const sku = String(row.sku ?? "");
    const shouldInclude = desired.has(adminId) || desired.has(sku);
    const currentIds = parseCategoryIds(row.category_ids);
    const currentlyIncluded = currentIds.includes(categoryId);
    if (shouldInclude === currentlyIncluded) continue;
    const nextIds = shouldInclude
      ? [...currentIds, categoryId]
      : currentIds.filter((id) => id !== categoryId);
    await client.query(
      `UPDATE products SET category_ids = $2::jsonb, updated_at = NOW() WHERE id = $1`,
      [row.id, JSON.stringify(nextIds)],
    );
  }
}

async function countCategoryProducts(client: PoolClient, categoryId: string): Promise<number> {
  const result = await client.query(
    `SELECT COUNT(*)::int AS count FROM products WHERE category_ids ? $1`,
    [categoryId],
  );
  return Number((result.rows[0] as DbRow | undefined)?.count) || 0;
}

export async function listAdminCategories(
  filters: CategoryFilters = {},
): Promise<AdminCategoryWithCount[]> {
  const where: string[] = [];
  const params: unknown[] = [];

  if (filters.status && filters.status !== "All") {
    params.push(filters.status);
    where.push(`c.status = $${params.length}`);
  }
  if (filters.search?.trim()) {
    params.push(`%${filters.search.trim()}%`);
    where.push(`(c.name ILIKE $${params.length} OR c.slug ILIKE $${params.length})`);
  }

  const sql = `SELECT c.*,
      (SELECT COUNT(*)::int FROM products p WHERE p.category_ids ? c.id) AS product_count
    FROM categories c
    ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
    ORDER BY c.display_order ASC, c.name ASC`;
  const result = await authDatabase.query(sql, params);
  return (result.rows as DbRow[]).map((row) => ({
    ...rowToAdminCategory(row),
    productCount: Number(row.product_count) || 0,
  }));
}

export async function getAdminCategory(id: string): Promise<AdminCategoryWithCount | null> {
  const result = await authDatabase.query(
    `SELECT c.*,
       (SELECT COUNT(*)::int FROM products p WHERE p.category_ids ? c.id) AS product_count
     FROM categories c
     WHERE c.id = $1
     LIMIT 1`,
    [id],
  );
  const row = result.rows[0] as DbRow | undefined;
  if (!row) return null;
  return {
    ...rowToAdminCategory(row),
    productCount: Number(row.product_count) || 0,
  };
}

export async function createAdminCategory(input: CategoryFormInput): Promise<AdminCategoryWithCount> {
  const clean = normalizeInput(input);
  try {
    return await withTransaction(async (client) => {
      let displayOrder = clean.displayOrder;
      if (displayOrder === null) {
        const nextResult = await client.query(
          `SELECT COALESCE(MAX(display_order), 0) + 1 AS next FROM categories`,
        );
        displayOrder = Number((nextResult.rows[0] as DbRow | undefined)?.next) || 1;
      }

      const inserted = await client.query(
        `INSERT INTO categories (id, name, slug, description, image, status, display_order)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING *`,
        [
          createDomainId("cat"),
          clean.name,
          clean.slug,
          clean.description,
          clean.image,
          clean.status,
          displayOrder,
        ],
      );
      const row = inserted.rows[0] as DbRow;
      const categoryId = String(row.id);
      await applyCategoryAssignments(client, categoryId, clean.productIds);
      const productCount = await countCategoryProducts(client, categoryId);
      return { ...rowToAdminCategory(row), productCount };
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new RequestValidationError("That slug is already in use.");
    }
    throw error;
  }
}

export async function updateAdminCategory(
  id: string,
  input: CategoryFormInput,
): Promise<AdminCategoryWithCount> {
  const clean = normalizeInput(input);
  try {
    return await withTransaction(async (client) => {
      const existingResult = await client.query(
        `SELECT * FROM categories WHERE id = $1 LIMIT 1`,
        [id],
      );
      const existingRow = existingResult.rows[0] as DbRow | undefined;
      if (!existingRow) throw new ResourceNotFoundError("Category not found.");

      const existing = rowToAdminCategory(existingRow);
      const displayOrder = clean.displayOrder ?? existing.displayOrder;

      const updated = await client.query(
        `UPDATE categories SET
          name = $2, slug = $3, description = $4, image = $5,
          status = $6, display_order = $7, updated_at = NOW()
         WHERE id = $1
         RETURNING *`,
        [
          id,
          clean.name,
          clean.slug,
          clean.description,
          clean.image,
          clean.status,
          displayOrder,
        ],
      );
      const row = updated.rows[0] as DbRow;
      await applyCategoryAssignments(client, id, clean.productIds);
      const productCount = await countCategoryProducts(client, id);
      return { ...rowToAdminCategory(row), productCount };
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new RequestValidationError("That slug is already in use.");
    }
    throw error;
  }
}

export async function deleteAdminCategory(
  id: string,
): Promise<{ deleted: true; affectedCount: number }> {
  return await withTransaction(async (client) => {
    const existing = await client.query(
      `SELECT id FROM categories WHERE id = $1 LIMIT 1`,
      [id],
    );
    if (existing.rows.length === 0) throw new ResourceNotFoundError("Category not found.");

    const productsResult = await client.query(
      `SELECT id, category_ids FROM products WHERE category_ids ? $1`,
      [id],
    );
    const affectedRows = productsResult.rows as DbRow[];
    for (const row of affectedRows) {
      const nextIds = parseCategoryIds(row.category_ids).filter(
        (categoryId) => categoryId !== id,
      );
      await client.query(
        `UPDATE products SET category_ids = $2::jsonb, updated_at = NOW() WHERE id = $1`,
        [row.id, JSON.stringify(nextIds)],
      );
    }

    await client.query(`DELETE FROM categories WHERE id = $1`, [id]);
    return { deleted: true as const, affectedCount: affectedRows.length };
  });
}

export async function reorderAdminCategories(
  orderedIds: string[],
): Promise<AdminCategoryWithCount[]> {
  await withTransaction(async (client) => {
    for (let index = 0; index < orderedIds.length; index++) {
      await client.query(
        `UPDATE categories SET display_order = $2, updated_at = NOW() WHERE id = $1`,
        [orderedIds[index], index + 1],
      );
    }
  });
  return listAdminCategories();
}

export async function assignCategoryProducts(
  categoryId: string,
  productIds: string[],
): Promise<boolean> {
  const uniqueProductIds = Array.isArray(productIds)
    ? Array.from(
        new Set(
          productIds
            .map((id) => String(id).trim())
            .filter(Boolean),
        ),
      )
    : [];

  await withTransaction(async (client) => {
    const existing = await client.query(
      `SELECT id FROM categories WHERE id = $1 LIMIT 1`,
      [categoryId],
    );
    if (existing.rows.length === 0) throw new ResourceNotFoundError("Category not found.");
    await applyCategoryAssignments(client, categoryId, uniqueProductIds);
  });
  return true;
}
