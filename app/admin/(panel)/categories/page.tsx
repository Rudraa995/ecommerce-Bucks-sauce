import type { Metadata } from "next";
import { Tags } from "lucide-react";
import { AdminPlaceholderPage } from "@/components/admin/placeholder-page";

export const metadata: Metadata = {
  title: "Categories",
  description: "Bucks Sauce admin categories module.",
};

export default function AdminCategoriesPage() {
  return (
    <AdminPlaceholderPage
      title="Categories"
      description="Organise your products into clear collections for the storefront."
      icon={Tags}
    />
  );
}
