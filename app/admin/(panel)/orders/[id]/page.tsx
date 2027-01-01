import type { Metadata } from "next";
import { OrderDetailView } from "@/components/admin/orders/order-detail-view";

export const metadata: Metadata = {
  title: "Order details",
  description: "Bucks Sauce admin order details.",
};

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <OrderDetailView id={id} />;
}
