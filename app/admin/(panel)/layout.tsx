import type { Metadata } from "next";
import { AdminRouteGuard } from "@/components/admin-route-guard";
import { AdminShell } from "@/components/admin/admin-shell";

export const metadata: Metadata = {
  title: {
    default: "Admin Dashboard | Bucks Sauce",
    template: "%s | Bucks Sauce Admin",
  },
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminPanelLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <AdminRouteGuard mode="protected" surface="light">
      <AdminShell>{children}</AdminShell>
    </AdminRouteGuard>
  );
}
