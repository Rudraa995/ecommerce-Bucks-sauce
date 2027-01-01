import { ToastProvider } from "@/components/admin/orders/toast-provider";

export default function AdminCustomersLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <ToastProvider>{children}</ToastProvider>;
}
