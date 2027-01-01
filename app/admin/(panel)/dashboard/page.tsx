import type { Metadata } from "next";
import { AdminDashboard } from "@/components/admin-dashboard";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Bucks Sauce admin dashboard and store overview.",
};

export default function AdminDashboardPage() {
  return <AdminDashboard />;
}
