import { CheckCircle2, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Order, OrderStatus } from "@/lib/admin/orders/types";

const STEPS: OrderStatus[] = ["Placed", "Packed", "Shipped", "Delivered"];

export function OrderTimeline({ order }: { order: Order }) {
  const cancelled = order.orderStatus === "Cancelled";
  const currentIndex = cancelled
    ? -1
    : STEPS.indexOf(order.orderStatus);

  return (
    <ol className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-0">
      {STEPS.map((step, index) => {
        const entry = order.statusHistory.find((h) => h.status === step);
        const done = !cancelled && index <= currentIndex;
        const current = !cancelled && index === currentIndex;
        return (
          <li key={step} className="relative flex flex-1 items-start gap-3 sm:flex-col sm:items-center sm:text-center">
            {index < STEPS.length - 1 && (
              <span
                aria-hidden="true"
                className={cn(
                  "absolute left-[15px] top-8 h-[calc(100%-1rem)] w-px sm:left-[calc(50%+16px)] sm:top-[15px] sm:h-px sm:w-[calc(100%-2rem)]",
                  done && index < currentIndex ? "bg-[#2F6B3A]" : "bg-[#E7E2D8]",
                )}
              />
            )}
            <span
              className={cn(
                "relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-[12px] font-semibold",
                done
                  ? "border-[#2F6B3A] bg-[#2F6B3A] text-white"
                  : "border-[#D9D2C5] bg-white text-[#9A9286]",
                current && "ring-4 ring-[#2F6B3A]/15",
              )}
            >
              {done ? <CheckCircle2 aria-hidden="true" className="h-4 w-4" /> : index + 1}
            </span>
            <span className="min-w-0">
              <span className={cn("block text-[13px] font-medium", done ? "text-[#2A251E]" : "text-[#8A8378]")}>
                {step}
              </span>
              {entry && (
                <span className="mt-0.5 block text-[11px] text-[#9A9286]">
                  {new Date(entry.at).toLocaleString("en-IN", {
                    day: "numeric",
                    month: "short",
                    hour: "numeric",
                    minute: "2-digit",
                    timeZone: "Asia/Kolkata",
                  })}
                </span>
              )}
            </span>
          </li>
        );
      })}
      {cancelled && (
        <li className="flex items-center gap-3 sm:mt-6">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-[#B3261E] bg-[#B3261E] text-white">
            <XCircle aria-hidden="true" className="h-4 w-4" />
          </span>
          <span>
            <span className="block text-[13px] font-medium text-[#8A1E17]">Cancelled</span>
            {order.statusHistory.find((h) => h.status === "Cancelled") && (
              <span className="mt-0.5 block text-[11px] text-[#9A9286]">
                {new Date(order.statusHistory.find((h) => h.status === "Cancelled")!.at).toLocaleString("en-IN", {
                  day: "numeric",
                  month: "short",
                  hour: "numeric",
                  minute: "2-digit",
                  timeZone: "Asia/Kolkata",
                })}
              </span>
            )}
          </span>
        </li>
      )}
    </ol>
  );
}
