import type { OrderStatus, PaymentStatus } from "@/lib/admin/types";
import { cn } from "@/lib/utils";

const ORDER_STATUS_STYLES: Record<OrderStatus, { badge: string; dot: string }> =
  {
    Pending: {
      badge: "bg-[#FDF3DC] text-[#7A5000]",
      dot: "bg-[var(--admin-accent-fill)]",
    },
    Confirmed: {
      badge: "bg-[#EAF2F8] text-[#27557A]",
      dot: "bg-[#4C7EA8]",
    },
    Processing: {
      badge: "bg-[#F1EDFA] text-[#563A9B]",
      dot: "bg-[#7C5CBF]",
    },
    Shipped: {
      badge: "bg-[#E8F4F5] text-[#1E5A64]",
      dot: "bg-[#2F7D8C]",
    },
    Delivered: {
      badge: "bg-[#E9F3EA] text-[#23572D]",
      dot: "bg-[var(--admin-green)]",
    },
    Cancelled: {
      badge: "bg-[#FBEAE8] text-[#8A1E17]",
      dot: "bg-[#B3261E]",
    },
  };

const PAYMENT_STATUS_STYLES: Record<
  PaymentStatus,
  { badge: string; dot: string }
> = {
  Pending: {
    badge: "bg-[#FDF3DC] text-[#7A5000]",
    dot: "bg-[var(--admin-accent-fill)]",
  },
  Paid: {
    badge: "bg-[#E9F3EA] text-[#23572D]",
    dot: "bg-[var(--admin-green)]",
  },
  Failed: {
    badge: "bg-[#FBEAE8] text-[#8A1E17]",
    dot: "bg-[#B3261E]",
  },
  Refunded: {
    badge: "bg-[#EFEDE8] text-[#564E43]",
    dot: "bg-[var(--admin-muted)]",
  },
};

const BADGE_BASE =
  "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-[3px] text-[11.5px] font-medium leading-[1.35]";

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const styles = ORDER_STATUS_STYLES[status];
  return (
    <span className={cn(BADGE_BASE, styles.badge)}>
      <span
        aria-hidden="true"
        className={cn("h-1.5 w-1.5 rounded-full", styles.dot)}
      />
      {status}
    </span>
  );
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const styles = PAYMENT_STATUS_STYLES[status];
  return (
    <span className={cn(BADGE_BASE, styles.badge)}>
      <span
        aria-hidden="true"
        className={cn("h-1.5 w-1.5 rounded-full", styles.dot)}
      />
      {status}
    </span>
  );
}
