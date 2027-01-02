"use client";


import { useParams } from "next/navigation";
import { CustomerDetailView } from "@/components/admin/customers/customer-detail-view";

export default function CustomerDetailPage() {
  const params = useParams();
  const id = typeof params?.id === "string" ? params.id : Array.isArray(params?.id) ? params.id[0] : "";
  return <CustomerDetailView id={id} />;
}
