"use client";


import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ProductForm } from "@/components/admin/products/product-form";
import { getProduct, updateProduct } from "@/lib/admin/products/products-service";
import type { AdminProduct, ProductFormInput } from "@/lib/admin/products/types";
import { useToast } from "@/components/admin/orders/toast-provider";

export default function EditProductPage() {
  const params = useParams();
  const id = typeof params?.id === "string" ? params.id : Array.isArray(params?.id) ? params.id[0] : "";
  const router = useRouter();
  const { toast } = useToast();

  const [product, setProduct] = useState<AdminProduct | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);
    getProduct(id)
      .then((result) => {
        if (!active) return;
        if (!result) setNotFound(true);
        else setProduct(result);
      })
      .catch(() => {
        if (active) setNotFound(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  async function handleSubmit(input: ProductFormInput) {
    setSubmitting(true);
    try {
      const updated = await updateProduct(id, input);
      setProduct(updated);
      toast("Product updated");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not update product", "error");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-48 animate-pulse rounded bg-[var(--admin-row-hover)]" />
        <div className="h-64 animate-pulse rounded-2xl bg-[var(--admin-row-hover)]" />
      </div>
    );
  }

  if (notFound || !product) {
    return (
      <div className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--admin-border)] bg-[var(--admin-card)] px-6 py-14 text-center">
        <p className="text-[18px] font-semibold text-[var(--admin-text)]">Product not found</p>
        <p className="mt-2 text-[13px] text-[var(--admin-muted)]">
          We couldn&apos;t find a product with that ID.
        </p>
        <button
          type="button"
          onClick={() => router.push("/admin/products")}
          className="mt-5 inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-card)] px-3.5 text-[12.5px] font-medium text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
        >
          Back to products
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[24px] font-semibold tracking-[-0.025em] text-[var(--admin-text)] sm:text-[27px]">
          Edit product
        </h1>
        <p className="mt-1.5 text-[13.5px] leading-[1.55] text-[var(--admin-muted)]">
          Update {product.name}.
        </p>
      </div>
      <ProductForm
        initial={product}
        mode="edit"
        submitting={submitting}
        onSubmit={handleSubmit}
        onCancel={() => router.push("/admin/products")}
      />
    </div>
  );
}
