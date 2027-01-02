import { cn } from "@/lib/utils";
import type { OrderStatus } from "@/lib/admin/orders/types";

const STYLES: Record<OrderStatus, { badge: string; dot: string }> = {
  Placed: { badge: "bg-[#FDF3DC] text-[#7A5000]", dot: "bg-[var(--admin-accent-fill)]" },
  Packed: { badge: "bg-[#F1EDFA] text-[#563A9B]", dot: "bg-[#7C5CBF]" },
  Shipped: { badge: "bg-[#E8F4F5] text-[#1E5A64]", dot: "bg-[#2F7D8C]" },
  Delivered: { badge: "bg-[#E9F3EA] text-[#23572D]", dot: "bg-[var(--admin-green)]" },
  Cancelled: { badge: "bg-[#FBEAE8] text-[#8A1E17]", dot: "bg-[#B3261E]" },
};

const BASE =
  "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-[3px] text-[11.5px] font-medium leading-[1.35]";

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const style = STYLES[status];
  return (
    <span className={cn(BASE, style.badge)}>
      <span aria-hidden="true" className={cn("h-1.5 w-1.5 rounded-full", style.dot)} />
      {status}
    </span>
  );
}
