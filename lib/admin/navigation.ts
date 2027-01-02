export type AdminNavIconKey =
  | "dashboard"
  | "products"
  | "categories"
  | "orders"
  | "customers"
  | "payments"
  | "inventory"
  | "enquiries"
  | "subscribers"
  | "settings";

export type AdminNavItem = {
  href: string;
  label: string;
  icon: AdminNavIconKey;
  description: string;
};

export const ADMIN_NAV_ITEMS: AdminNavItem[] = [
  {
    href: "/admin/dashboard",
    label: "Dashboard",
    icon: "dashboard",
    description: "Store performance overview",
  },
  {
    href: "/admin/products",
    label: "Products",
    icon: "products",
    description: "Manage sauces, packs and catalog details",
  },
  {
    href: "/admin/categories",
    label: "Categories",
    icon: "categories",
    description: "Organise products into collections",
  },
  {
    href: "/admin/orders",
    label: "Orders",
    icon: "orders",
    description: "Review and fulfil customer orders",
  },
  {
    href: "/admin/customers",
    label: "Customers",
    icon: "customers",
    description: "View registered customers and history",
  },
  {
    href: "/admin/payments",
    label: "Payments",
    icon: "payments",
    description: "Track payments, refunds and settlements",
  },
  {
    href: "/admin/inventory",
    label: "Inventory",
    icon: "inventory",
    description: "Monitor stock levels and restocking",
  },
  {
    href: "/admin/enquiries",
    label: "Enquiries",
    icon: "enquiries",
    description: "Wholesale and contact enquiries",
  },
  {
    href: "/admin/subscribers",
    label: "Subscribers",
    icon: "subscribers",
    description: "Newsletter subscribers",
  },
  {
    href: "/admin/settings",
    label: "Settings",
    icon: "settings",
    description: "Store, users and permissions",
  },
];

const FALLBACK_TITLE = "Admin";

export function getAdminPageTitle(pathname: string): string {
  const item = ADMIN_NAV_ITEMS.find(
    (navItem) =>
      pathname === navItem.href || pathname.startsWith(`${navItem.href}/`),
  );
  return item?.label ?? FALLBACK_TITLE;
}

export function getAdminNavItem(href: string): AdminNavItem | undefined {
  return ADMIN_NAV_ITEMS.find((item) => item.href === href);
}
