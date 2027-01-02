import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import { faTriangleExclamation, faClock, faIndianRupeeSign, faBox, faBagShopping, faStore, faArrowTrendUp, faUsers } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import type { DashboardStat, DashboardStatId } from "@/lib/admin/types";
import { cn } from "@/lib/utils";

const STAT_ICONS: Record<DashboardStatId, IconDefinition> = {
  revenue: faIndianRupeeSign,
  orders: faBagShopping,
  products: faBox,
  customers: faUsers,
  pending: faClock,
  lowStock: faTriangleExclamation,
};

const STAT_ICON_STYLES: Record<DashboardStatId, string> = {
  revenue: "bg-[#FDF3DC] text-[#A66B00]",
  orders: "bg-[#EEF5EF] text-[var(--admin-green)]",
  products: "bg-[#F1EDFA] text-[#6B4EA8]",
  customers: "bg-[#EAF2F8] text-[#356F97]",
  pending: "bg-[#FDF3DC] text-[#A66B00]",
  lowStock: "bg-[#FBEAE8] text-[#B3261E]",
};

function StatCardBody({ stat }: { stat: DashboardStat }) {
  const Icon = STAT_ICONS[stat.id];
  return (
    <article className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-card)] p-5 shadow-[0_1px_2px_rgba(23,18,10,0.04)] transition-shadow duration-150 hover:shadow-[0_8px_24px_rgba(23,18,10,0.06)]">
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-[12.5px] font-medium leading-[1.4] text-[var(--admin-muted)]">
          {stat.title}
        </h2>
        <span
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px]",
            STAT_ICON_STYLES[stat.id],
          )}
        >
          <FontAwesomeIcon icon={Icon}
            aria-hidden="true"
            className="h-[17px] w-[17px]"
          />
        </span>
      </div>

      <p className="mt-3.5 text-[28px] font-semibold leading-none tracking-[-0.03em] text-[var(--admin-text)]">
        {stat.value}
      </p>

      <div className="mt-4 flex items-center gap-1.5 text-[12px] leading-[1.4]">
        {typeof stat.change === "number" ? (
          <>
            <span className="inline-flex items-center gap-1 font-semibold text-[var(--admin-green)]">
              <FontAwesomeIcon icon={faArrowTrendUp}
                aria-hidden="true"
                className="h-3.5 w-3.5"
              />
              +{stat.change}%
            </span>
            <span className="text-[var(--admin-muted)]">{stat.supporting}</span>
          </>
        ) : stat.warning && stat.value !== "0" ? (
          <>
            <FontAwesomeIcon icon={faTriangleExclamation}
              aria-hidden="true"
              className="h-3.5 w-3.5 text-[#B8790B]"
            />
            <span className="font-medium text-[#8A5A00]">{stat.supporting}</span>
          </>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-[var(--admin-muted)]">
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-[var(--admin-green)]"
            />
            {stat.supporting}
          </span>
        )}
      </div>
    </article>
  );
}

export function StatsCards({ stats }: { stats: DashboardStat[] }) {
  return (
    <section aria-label="Store statistics" className="min-w-0">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {stats.map((stat) => (
          <StatCardBody key={stat.id} stat={stat} />
        ))}
      </div>
    </section>
  );
}
