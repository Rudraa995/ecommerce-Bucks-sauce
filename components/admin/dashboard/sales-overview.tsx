import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import { faCalculator, faCalendarDays, faIndianRupeeSign, faBox, faBagShopping, faArrowTrendUp } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { formatINR, formatNumber, formatPercent } from "@/lib/admin/format";
import type { SalesOverview as SalesOverviewData } from "@/lib/admin/types";

type Metric = {
  label: string;
  value: string;
  supporting: string;
  icon: IconDefinition;
  accent?: "green" | "default";
};

export function SalesOverview({
  overview,
  hasComparison,
}: {
  overview: SalesOverviewData;
  hasComparison: boolean;
}) {
  const metrics: Metric[] = [
    {
      label: "Total Sales",
      value: formatINR(overview.totalSales),
      supporting: overview.totalOrders > 0 ? "Gross sales" : "No orders yet",
      icon: faIndianRupeeSign,
    },
    {
      label: "Total Orders",
      value: formatNumber(overview.totalOrders),
      supporting: overview.totalOrders > 0 ? "Across all channels" : "No orders yet",
      icon: faBagShopping,
    },
    {
      label: "Avg. Order Value",
      value: formatINR(overview.averageOrderValue),
      supporting: overview.totalOrders > 0 ? "Per order" : "No orders yet",
      icon: faCalculator,
    },
    {
      label: "Products Sold",
      value: formatNumber(overview.productsSold),
      supporting: overview.totalOrders > 0 ? "Units sold" : "No orders yet",
      icon: faBox,
    },
    {
      label: "Revenue Growth",
      value: hasComparison
        ? `${overview.revenueGrowth >= 0 ? "+" : ""}${formatPercent(overview.revenueGrowth)}`
        : "—",
      supporting: hasComparison ? "vs previous period" : "No comparison yet",
      icon: faArrowTrendUp,
      accent: hasComparison && overview.revenueGrowth >= 0 ? "green" : "default",
    },
  ];

  return (
    <section
      aria-label="Sales overview"
      className="min-w-0 rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-card)] p-5 shadow-[0_1px_2px_rgba(23,18,10,0.04)] sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[var(--admin-text)]">
            Sales Overview
          </h2>
          <p className="mt-1 text-[12.5px] leading-[1.5] text-[var(--admin-muted)]">
            A quick summary of sales performance for the last 30 days.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--admin-border)] bg-[var(--admin-table-header)] px-3 py-1.5 text-[11.5px] font-medium text-[#6E6558]">
          <FontAwesomeIcon icon={faCalendarDays}
            aria-hidden="true"
            className="h-3.5 w-3.5 text-[var(--admin-muted)]"
          />
          Last 30 days
        </span>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-5 border-t border-[var(--admin-border)] pt-5 sm:grid-cols-3 lg:grid-cols-5 lg:gap-x-0 lg:divide-x lg:divide-[#EFEBE2]">
        {metrics.map((metric, index) => {
          const Icon = metric.icon;
          const isGreen = metric.accent === "green";
          return (
            <div
              key={metric.label}
              className={
                index === 0
                  ? "min-w-0 lg:pr-5"
                  : "min-w-0 lg:px-5 lg:last:pr-0"
              }
            >
              <p className="flex items-center gap-1.5 text-[11.5px] font-medium text-[var(--admin-muted)]">
                <FontAwesomeIcon icon={Icon}
                  aria-hidden="true"
                  className="h-3.5 w-3.5 shrink-0 text-[var(--admin-muted)]"
                />
                {metric.label}
              </p>
              <p
                className={
                  isGreen
                    ? "mt-2 text-[24px] font-semibold leading-none tracking-[-0.025em] text-[var(--admin-green)]"
                    : "mt-2 text-[24px] font-semibold leading-none tracking-[-0.025em] text-[var(--admin-text)]"
                }
              >
                {metric.value}
              </p>
              <p className="mt-1.5 text-[11.5px] text-[var(--admin-muted)]">
                {metric.supporting}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
