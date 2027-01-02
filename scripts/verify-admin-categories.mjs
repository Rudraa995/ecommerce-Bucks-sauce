// Verifies the admin categories API.
// Usage: node scripts/verify-admin-categories.mjs [baseUrl]
import { api, check, finish } from "./verify-admin-helpers.mjs";

const baseUrl = process.argv[2] || "http://localhost:3000";
const suffix = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
const slug = `test-category-${suffix}`;
const name = `Test Category ${suffix}`;
const image = "/images/processed/jar-peach-chipotle-cutout.png";
const productId = "smoked-peach-01";

let categoryId = null;
let deleted = false;

async function cleanup() {
  if (!categoryId || deleted) return;
  try {
    await api(baseUrl, `/api/admin/categories/${encodeURIComponent(categoryId)}`, {
      method: "DELETE",
    });
  } catch {
    // Best-effort cleanup.
  }
}

try {
  const unauthorized = await api(baseUrl, "/api/admin/categories", { admin: false });
  check("GET /api/admin/categories without admin session returns 401", unauthorized.status === 401, {
    status: unauthorized.status,
    data: unauthorized.data,
  });

  const created = await api(baseUrl, "/api/admin/categories", {
    method: "POST",
    body: {
      name,
      slug,
      description: "Temporary category for verification",
      image,
      status: "Active",
      displayOrder: "7",
      productIds: [productId],
    },
  });
  const category = created.data?.category;
  categoryId = typeof category?.id === "string" && category.id ? category.id : null;
  check("POST /api/admin/categories returns 201", created.status === 201, {
    status: created.status,
    data: created.data,
  });
  check("created category id starts with cat-", Boolean(categoryId) && categoryId.startsWith("cat-"), {
    id: categoryId,
  });
  check("created category has productCount 1", category?.productCount === 1, {
    productCount: category?.productCount,
  });

  if (categoryId) {
    const searchParams = new URLSearchParams({ search: slug, status: "Active" });
    const listed = await api(baseUrl, `/api/admin/categories?${searchParams.toString()}`);
    const listedCategories = Array.isArray(listed.data?.categories) ? listed.data.categories : [];
    check(
      "GET /api/admin/categories?search=<slug>&status=Active contains created category",
      listed.status === 200 && listedCategories.some((entry) => entry.id === categoryId),
      { status: listed.status, count: listedCategories.length },
    );

    const productAfterCreate = await api(
      baseUrl,
      `/api/admin/products/${encodeURIComponent(productId)}`,
    );
    check(
      "product categoryIds includes created category",
      Array.isArray(productAfterCreate.data?.product?.categoryIds) &&
        productAfterCreate.data.product.categoryIds.includes(categoryId),
      {
        status: productAfterCreate.status,
        categoryIds: productAfterCreate.data?.product?.categoryIds,
      },
    );

    const assignMissingBody = await api(
      baseUrl,
      `/api/admin/categories/${encodeURIComponent(categoryId)}/assign`,
      { method: "POST", body: {} },
    );
    check(
      "POST assign without productIds returns 400",
      assignMissingBody.status === 400,
      { status: assignMissingBody.status, data: assignMissingBody.data },
    );

    const assignNonArray = await api(
      baseUrl,
      `/api/admin/categories/${encodeURIComponent(categoryId)}/assign`,
      { method: "POST", body: { productIds: productId } },
    );
    check(
      "POST assign with non-array productIds returns 400",
      assignNonArray.status === 400,
      { status: assignNonArray.status, data: assignNonArray.data },
    );

    const assignMalformed = await api(
      baseUrl,
      `/api/admin/categories/${encodeURIComponent(categoryId)}/assign`,
      { method: "POST", body: "{not-json" },
    );
    check(
      "POST assign with malformed JSON returns 400",
      assignMalformed.status === 400,
      { status: assignMalformed.status, data: assignMalformed.data },
    );

    const productAfterRejectedAssigns = await api(
      baseUrl,
      `/api/admin/products/${encodeURIComponent(productId)}`,
    );
    check(
      "product associations preserved after rejected assign requests",
      Array.isArray(productAfterRejectedAssigns.data?.product?.categoryIds) &&
        productAfterRejectedAssigns.data.product.categoryIds.includes(categoryId),
      {
        status: productAfterRejectedAssigns.status,
        categoryIds: productAfterRejectedAssigns.data?.product?.categoryIds,
      },
    );

    const putMissingProductIds = await api(
      baseUrl,
      `/api/admin/categories/${encodeURIComponent(categoryId)}`,
      {
        method: "PUT",
        body: {
          name: `${name} Invalid`,
          slug,
          description: "Should be rejected",
          image: "",
          status: "Hidden",
          displayOrder: "7",
        },
      },
    );
    check(
      "PUT without productIds returns 400",
      putMissingProductIds.status === 400,
      { status: putMissingProductIds.status, data: putMissingProductIds.data },
    );

    const putNonArrayProductIds = await api(
      baseUrl,
      `/api/admin/categories/${encodeURIComponent(categoryId)}`,
      {
        method: "PUT",
        body: {
          name: `${name} Invalid`,
          slug,
          description: "Should be rejected",
          image: "",
          status: "Hidden",
          displayOrder: "7",
          productIds: productId,
        },
      },
    );
    check(
      "PUT with non-array productIds returns 400",
      putNonArrayProductIds.status === 400,
      { status: putNonArrayProductIds.status, data: putNonArrayProductIds.data },
    );

    const productAfterRejectedPuts = await api(
      baseUrl,
      `/api/admin/products/${encodeURIComponent(productId)}`,
    );
    check(
      "product associations preserved after rejected PUT requests",
      Array.isArray(productAfterRejectedPuts.data?.product?.categoryIds) &&
        productAfterRejectedPuts.data.product.categoryIds.includes(categoryId),
      {
        status: productAfterRejectedPuts.status,
        categoryIds: productAfterRejectedPuts.data?.product?.categoryIds,
      },
    );

    const updated = await api(
      baseUrl,
      `/api/admin/categories/${encodeURIComponent(categoryId)}`,
      {
        method: "PUT",
        body: {
          name: `${name} Updated`,
          slug,
          description: "Updated temporary category",
          image: "",
          status: "Hidden",
          displayOrder: "7",
          productIds: [],
        },
      },
    );
    check("PUT updated category has productCount 0", updated.data?.category?.productCount === 0, {
      status: updated.status,
      data: updated.data,
    });

    const productAfterUpdate = await api(
      baseUrl,
      `/api/admin/products/${encodeURIComponent(productId)}`,
    );
    check(
      "product no longer includes category after PUT with empty productIds",
      Array.isArray(productAfterUpdate.data?.product?.categoryIds) &&
        !productAfterUpdate.data.product.categoryIds.includes(categoryId),
      {
        status: productAfterUpdate.status,
        categoryIds: productAfterUpdate.data?.product?.categoryIds,
      },
    );

    const reordered = await api(baseUrl, "/api/admin/categories/reorder", {
      method: "POST",
      body: { orderedIds: [categoryId] },
    });
    const reorderedCategories = Array.isArray(reordered.data?.categories)
      ? reordered.data.categories
      : [];
    const reorderedEntry = reorderedCategories.find((entry) => entry.id === categoryId);
    check(
      "POST reorder sets category displayOrder to 1",
      reordered.status === 200 && reorderedEntry?.displayOrder === 1,
      { status: reordered.status, displayOrder: reorderedEntry?.displayOrder },
    );

    const assigned = await api(
      baseUrl,
      `/api/admin/categories/${encodeURIComponent(categoryId)}/assign`,
      {
        method: "POST",
        body: { productIds: [productId] },
      },
    );
    check("POST assign returns ok true", assigned.status === 200 && assigned.data?.ok === true, {
      status: assigned.status,
      data: assigned.data,
    });

    const productAfterAssign = await api(
      baseUrl,
      `/api/admin/products/${encodeURIComponent(productId)}`,
    );
    check(
      "product categoryIds includes category after assign",
      Array.isArray(productAfterAssign.data?.product?.categoryIds) &&
        productAfterAssign.data.product.categoryIds.includes(categoryId),
      {
        status: productAfterAssign.status,
        categoryIds: productAfterAssign.data?.product?.categoryIds,
      },
    );

    const deletedResponse = await api(
      baseUrl,
      `/api/admin/categories/${encodeURIComponent(categoryId)}`,
      { method: "DELETE" },
    );
    if (deletedResponse.status === 200) deleted = true;
    check(
      "DELETE category returns affectedCount 1",
      deletedResponse.status === 200 &&
        deletedResponse.data?.deleted === true &&
        deletedResponse.data?.affectedCount === 1,
      { status: deletedResponse.status, data: deletedResponse.data },
    );

    const productAfterDelete = await api(
      baseUrl,
      `/api/admin/products/${encodeURIComponent(productId)}`,
    );
    check(
      "product no longer includes category after DELETE",
      Array.isArray(productAfterDelete.data?.product?.categoryIds) &&
        !productAfterDelete.data.product.categoryIds.includes(categoryId),
      {
        status: productAfterDelete.status,
        categoryIds: productAfterDelete.data?.product?.categoryIds,
      },
    );

    const listAfterDelete = await api(
      baseUrl,
      `/api/admin/categories?search=${encodeURIComponent(slug)}`,
    );
    const remaining = Array.isArray(listAfterDelete.data?.categories)
      ? listAfterDelete.data.categories
      : [];
    check(
      "GET categories omits deleted category",
      listAfterDelete.status === 200 && !remaining.some((entry) => entry.id === categoryId),
      { status: listAfterDelete.status, remaining: remaining.length },
    );
  }
} finally {
  await cleanup();
}

await finish();
