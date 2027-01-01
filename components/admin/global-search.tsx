"use client";

import { useMemo, useRef, useState, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronRight,
  Package,
  Search,
  ShoppingBag,
  UserRound,
  X,
} from "lucide-react";
import {
  BEST_SELLING_PRODUCTS,
  CUSTOMERS,
  RECENT_ORDERS,
} from "@/lib/admin/mock-data";
import { formatINR } from "@/lib/admin/format";
import { useDismiss } from "@/lib/admin/use-dismiss";

type SearchResult = {
  key: string;
  group: "Orders" | "Products" | "Customers";
  title: string;
  subtitle: string;
  href: string;
};

const GROUP_ICON = {
  Orders: ShoppingBag,
  Products: Package,
  Customers: UserRound,
} as const;

export function GlobalSearch() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [desktopOpen, setDesktopOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const desktopInputRef = useRef<HTMLInputElement>(null);
  const mobileInputRef = useRef<HTMLInputElement>(null);

  const open = desktopOpen || mobileOpen;
  const containerRef = useDismiss<HTMLDivElement>(open, () => {
    setDesktopOpen(false);
    setMobileOpen(false);
  });

  const trimmedQuery = query.trim().toLowerCase();

  const { groups, flatResults } = useMemo(() => {
    if (!trimmedQuery) {
      return { groups: [] as Array<{ name: SearchResult["group"]; items: SearchResult[] }>, flatResults: [] as SearchResult[] };
    }

    const orderItems: SearchResult[] = RECENT_ORDERS.filter(
      (order) =>
        order.id.toLowerCase().includes(trimmedQuery) ||
        order.customerName.toLowerCase().includes(trimmedQuery),
    )
      .slice(0, 4)
      .map((order) => ({
        key: `order-${order.id}`,
        group: "Orders",
        title: order.id,
        subtitle: `${order.customerName} · ${formatINR(order.total)} · ${order.orderStatus}`,
        href: "/admin/orders",
      }));

    const productItems: SearchResult[] = BEST_SELLING_PRODUCTS.filter(
      (product) =>
        product.name.toLowerCase().includes(trimmedQuery) ||
        product.sku.toLowerCase().includes(trimmedQuery) ||
        product.category.toLowerCase().includes(trimmedQuery),
    )
      .slice(0, 4)
      .map((product) => ({
        key: `product-${product.id}`,
        group: "Products",
        title: product.name,
        subtitle: `${product.sku} · ${product.category}`,
        href: "/admin/products",
      }));

    const customerItems: SearchResult[] = CUSTOMERS.filter(
      (customer) =>
        customer.name.toLowerCase().includes(trimmedQuery) ||
        customer.email.toLowerCase().includes(trimmedQuery) ||
        customer.phone.toLowerCase().includes(trimmedQuery),
    )
      .slice(0, 4)
      .map((customer) => ({
        key: `customer-${customer.id}`,
        group: "Customers",
        title: customer.name,
        subtitle: customer.email,
        href: "/admin/customers",
      }));

    const nextGroups: Array<{
      name: SearchResult["group"];
      items: SearchResult[];
    }> = [];
    if (orderItems.length) nextGroups.push({ name: "Orders", items: orderItems });
    if (productItems.length) {
      nextGroups.push({ name: "Products", items: productItems });
    }
    if (customerItems.length) {
      nextGroups.push({ name: "Customers", items: customerItems });
    }

    return {
      groups: nextGroups,
      flatResults: [
        ...orderItems,
        ...productItems,
        ...customerItems,
      ],
    };
  }, [trimmedQuery]);

  const hasResults = flatResults.length > 0;

  const closeSearch = () => {
    setDesktopOpen(false);
    setMobileOpen(false);
  };

  const goToResult = (result: SearchResult) => {
    closeSearch();
    setQuery("");
    router.push(result.href);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter" && flatResults.length > 0) {
      event.preventDefault();
      goToResult(flatResults[0]);
    }
    if (event.key === "Escape") {
      closeSearch();
      desktopInputRef.current?.blur();
    }
  };

  const resultsContent = (
    <div className="max-h-[min(420px,60vh)] overflow-y-auto overscroll-contain">
      {!trimmedQuery && (
        <p className="px-3 py-4 text-[12.5px] leading-[1.55] text-[#8A8378]">
          Search orders, products and customers by name, ID, SKU, email or
          phone number.
        </p>
      )}

      {trimmedQuery && !hasResults && (
        <div className="px-3 py-5 text-center">
          <p className="text-[13px] font-medium text-[#2A251E]">
            No results found
          </p>
          <p className="mt-1 text-[12px] leading-[1.5] text-[#8A8378]">
            Nothing matched “{query.trim()}”. Try an order ID, product name or
            customer.
          </p>
        </div>
      )}

      {groups.map((group) => {
        const Icon = GROUP_ICON[group.name];
        return (
          <div key={group.name} className="pb-1">
            <p className="px-3 pb-1 pt-3 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#9A9286]">
              {group.name}
            </p>
            <ul>
              {group.items.map((item) => (
                <li key={item.key}>
                  <button
                    type="button"
                    onClick={() => goToResult(item)}
                    className="flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-[#FAF7F1] focus-visible:bg-[#FAF7F1] focus-visible:outline-none"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] bg-[#F4F0E8] text-[#6F6659]">
                      <Icon
                        aria-hidden="true"
                        strokeWidth={1.8}
                        className="h-[15px] w-[15px]"
                      />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-medium text-[#2A251E]">
                        {item.title}
                      </span>
                      <span className="mt-0.5 block truncate text-[11.5px] text-[#8A8378]">
                        {item.subtitle}
                      </span>
                    </span>
                    <ChevronRight
                      aria-hidden="true"
                      className="h-3.5 w-3.5 shrink-0 text-[#B8B1A6]"
                    />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );

  return (
    <div ref={containerRef} className="relative">
      {/* Desktop search */}
      <div className="relative hidden md:block">
        <Search
          aria-hidden="true"
          strokeWidth={1.9}
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A8378]"
        />
        <input
          ref={desktopInputRef}
          type="search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setDesktopOpen(true);
          }}
          onFocus={() => setDesktopOpen(true)}
          onKeyDown={handleKeyDown}
          aria-label="Global search"
          aria-expanded={desktopOpen}
          placeholder="Search orders, products…"
          className="admin-control w-[210px] pl-9 pr-8 text-[13.5px] lg:w-[280px]"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              desktopInputRef.current?.focus();
            }}
            aria-label="Clear search"
            className="absolute right-2 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-[#8A8378] transition-colors hover:bg-[#F1EDE5] hover:text-[#2A251E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
          >
            <X aria-hidden="true" className="h-3.5 w-3.5" />
          </button>
        )}

        {desktopOpen && (
          <div className="absolute right-0 top-[calc(100%+10px)] z-50 w-[380px] max-w-[calc(100vw-32px)] overflow-hidden rounded-2xl border border-[#E7E2D8] bg-white shadow-[0_18px_48px_rgba(35,27,15,0.13)]">
            {resultsContent}
          </div>
        )}
      </div>

      {/* Mobile trigger */}
      <button
        type="button"
        onClick={() => {
          setMobileOpen(true);
          setDesktopOpen(false);
          window.setTimeout(() => mobileInputRef.current?.focus(), 0);
        }}
        aria-label="Open global search"
        aria-expanded={mobileOpen}
        className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-[#E5DFD5] bg-white text-[#4A4339] transition-colors hover:bg-[#F6F3EE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018] md:hidden"
      >
        <Search aria-hidden="true" strokeWidth={1.9} className="h-[17px] w-[17px]" />
      </button>

      {/* Mobile search panel */}
      {mobileOpen && (
        <div className="fixed inset-x-3 top-[76px] z-[60] overflow-hidden rounded-2xl border border-[#E7E2D8] bg-white shadow-[0_18px_48px_rgba(35,27,15,0.18)] md:hidden">
          <div className="flex items-center gap-2 border-b border-[#EFEBE2] px-3">
            <Search
              aria-hidden="true"
              className="h-4 w-4 shrink-0 text-[#8A8378]"
            />
            <input
              ref={mobileInputRef}
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={handleKeyDown}
              aria-label="Global search"
              placeholder="Search orders, products, customers…"
              className="h-12 min-w-0 flex-1 bg-transparent text-[15px] text-[#2A251E] placeholder:text-[#9A9286] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  mobileInputRef.current?.focus();
                }}
                aria-label="Clear search"
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[#8A8378] hover:bg-[#F1EDE5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={closeSearch}
              className="shrink-0 rounded-md px-1 py-1 text-[12.5px] font-medium text-[#7A6440] hover:text-[#2A251E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
            >
              Cancel
            </button>
          </div>
          {resultsContent}
        </div>
      )}
    </div>
  );
}
