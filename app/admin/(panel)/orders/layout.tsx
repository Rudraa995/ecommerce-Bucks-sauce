import { ToastProvider } from "@/components/admin/orders/toast-provider";

export default function AdminOrdersLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <ToastProvider>{children}</ToastProvider>;
}
