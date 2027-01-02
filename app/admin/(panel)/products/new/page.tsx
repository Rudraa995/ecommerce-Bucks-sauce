"use client";


import { useState } from "react";
import { useRouter } from "next/navigation";
import { ProductForm } from "@/components/admin/products/product-form";
import { createProduct } from "@/lib/admin/products/products-service";
import type { ProductFormInput } from "@/lib/admin/products/types";
import { useToast } from "@/components/admin/orders/toast-provider";

export default function NewProductPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(input: ProductFormInput) {
    setSubmitting(true);
    try {
      const product = await createProduct(input);
      toast("Product created");
      router.push(`/admin/products/${product.id}`);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not create product", "error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[24px] font-semibold tracking-[-0.025em] text-[var(--admin-text)] sm:text-[27px]">
          Add product
        </h1>
        <p className="mt-1.5 text-[13.5px] leading-[1.55] text-[var(--admin-muted)]">
          Create a new sauce for your catalog.
        </p>
      </div>
      <ProductForm
        mode="create"
        submitting={submitting}
        onSubmit={handleSubmit}
        onCancel={() => router.push("/admin/products")}
      />
    </div>
  );
}
