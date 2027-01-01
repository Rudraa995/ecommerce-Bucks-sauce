import type { Metadata } from "next";
import { Warehouse } from "lucide-react";
import { AdminPlaceholderPage } from "@/components/admin/placeholder-page";

export const metadata: Metadata = {
  title: "Inventory",
  description: "Bucks Sauce admin inventory module.",
};

export default function AdminInventoryPage() {
  return (
    <AdminPlaceholderPage
      title="Inventory"
      description="Monitor stock levels and keep your best-selling sauces available."
      icon={Warehouse}
    />
  );
}
