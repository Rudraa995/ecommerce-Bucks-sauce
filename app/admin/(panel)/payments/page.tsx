import type { Metadata } from "next";
import { CreditCard } from "lucide-react";
import { AdminPlaceholderPage } from "@/components/admin/placeholder-page";

export const metadata: Metadata = {
  title: "Payments",
  description: "Bucks Sauce admin payments module.",
};

export default function AdminPaymentsPage() {
  return (
    <AdminPlaceholderPage
      title="Payments"
      description="Track successful payments, pending transactions and refunds."
      icon={CreditCard}
    />
  );
}
