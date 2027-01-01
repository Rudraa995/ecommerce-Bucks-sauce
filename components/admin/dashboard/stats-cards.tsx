import {
  Clock3,
  IndianRupee,
  Package,
  ShoppingBag,
  TrendingUp,
  TriangleAlert,
  Users,
  type LucideIcon,
} from "lucide-react";
import { DASHBOARD_STATS } from "@/lib/admin/mock-data";
import type { DashboardStat, DashboardStatId } from "@/lib/admin/types";
import { cn } from "@/lib/utils";

const STAT_ICONS: Record<DashboardStatId, LucideIcon> = {
  revenue: IndianRupee,
  orders: ShoppingBag,
  products: Package,
  customers: Users,
  pending: Clock3,
  lowStock: TriangleAlert,
};

const STAT_ICON_STYLES: Record<DashboardStatId, string> = {
  revenue: "bg-[#FDF3DC] text-[#A66B00]",
  orders: "bg-[#EEF5EF] text-[#2F6B3A]",
  products: "bg-[#F1EDFA] text-[#6B4EA8]",
  customers: "bg-[#EAF2F8] text-[#356F97]",
  pending: "bg-[#FDF3DC] text-[#A66B00]",
  lowStock: "bg-[#FBEAE8] text-[#B3261E]",
};

function StatCardBody({ stat }: { stat: DashboardStat }) {
  const Icon = STAT_ICONS[stat.id];
  return (
    <article className="rounded-2xl border border-[#E8E3DA] bg-white p-5 shadow-[0_1px_2px_rgba(23,18,10,0.04)] transition-shadow duration-150 hover:shadow-[0_8px_24px_rgba(23,18,10,0.06)]">
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-[12.5px] font-medium leading-[1.4] text-[#7A7368]">
          {stat.title}
        </h2>
        <span
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px]",
            STAT_ICON_STYLES[stat.id],
          )}
        >
          <Icon
            aria-hidden="true"
            strokeWidth={1.85}
            className="h-[17px] w-[17px]"
          />
        </span>
      </div>

      <p className="mt-3.5 text-[28px] font-semibold leading-none tracking-[-0.03em] text-[#1F1A14]">
        {stat.value}
      </p>

      <div className="mt-4 flex items-center gap-1.5 text-[12px] leading-[1.4]">
        {typeof stat.change === "number" ? (
          <>
            <span className="inline-flex items-center gap-1 font-semibold text-[#2F6B3A]">
              <TrendingUp
                aria-hidden="true"
                strokeWidth={2}
                className="h-3.5 w-3.5"
              />
              +{stat.change}%
            </span>
            <span className="text-[#8A8378]">{stat.supporting}</span>
          </>
        ) : stat.warning ? (
          <>
            <TriangleAlert
              aria-hidden="true"
              strokeWidth={1.9}
              className="h-3.5 w-3.5 text-[#B8790B]"
            />
            <span className="font-medium text-[#8A5A00]">{stat.supporting}</span>
          </>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-[#8A8378]">
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-[#2F6B3A]"
            />
            {stat.supporting}
          </span>
        )}
      </div>
    </article>
  );
}

export function StatsCards() {
  return (
    <section aria-label="Store statistics" className="min-w-0">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {DASHBOARD_STATS.map((stat) => (
          <StatCardBody key={stat.id} stat={stat} />
        ))}
      </div>
    </section>
  );
}
