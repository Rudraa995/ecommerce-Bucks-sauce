import {
  Calculator,
  CalendarDays,
  IndianRupee,
  Package,
  ShoppingBag,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import { formatINR, formatNumber } from "@/lib/admin/format";
import { SALES_OVERVIEW } from "@/lib/admin/mock-data";

type Metric = {
  label: string;
  value: string;
  supporting: string;
  icon: LucideIcon;
  accent?: "green" | "default";
};

export function SalesOverview() {
  const metrics: Metric[] = [
    {
      label: "Total Sales",
      value: formatINR(SALES_OVERVIEW.totalSales),
      supporting: "Gross sales",
      icon: IndianRupee,
    },
    {
      label: "Total Orders",
      value: formatNumber(SALES_OVERVIEW.totalOrders),
      supporting: "Across all channels",
      icon: ShoppingBag,
    },
    {
      label: "Avg. Order Value",
      value: formatINR(SALES_OVERVIEW.averageOrderValue),
      supporting: "Per order",
      icon: Calculator,
    },
    {
      label: "Products Sold",
      value: formatNumber(SALES_OVERVIEW.productsSold),
      supporting: "Units shipped",
      icon: Package,
    },
    {
      label: "Revenue Growth",
      value: `+${SALES_OVERVIEW.revenueGrowth}%`,
      supporting: "vs previous period",
      icon: TrendingUp,
      accent: "green",
    },
  ];

  return (
    <section
      aria-label="Sales overview"
      className="min-w-0 rounded-2xl border border-[#E8E3DA] bg-white p-5 shadow-[0_1px_2px_rgba(23,18,10,0.04)] sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[#1F1A14]">
            Sales Overview
          </h2>
          <p className="mt-1 text-[12.5px] leading-[1.5] text-[#8A8378]">
            A quick summary of sales performance for the last 30 days.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E3DA] bg-[#FAF8F4] px-3 py-1.5 text-[11.5px] font-medium text-[#6E6558]">
          <CalendarDays
            aria-hidden="true"
            strokeWidth={1.8}
            className="h-3.5 w-3.5 text-[#8A8378]"
          />
          Last 30 days
        </span>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-5 border-t border-[#F0ECE4] pt-5 sm:grid-cols-3 lg:grid-cols-5 lg:gap-x-0 lg:divide-x lg:divide-[#EFEBE2]">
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
              <p className="flex items-center gap-1.5 text-[11.5px] font-medium text-[#8A8378]">
                <Icon
                  aria-hidden="true"
                  strokeWidth={1.8}
                  className="h-3.5 w-3.5 shrink-0 text-[#9A9286]"
                />
                {metric.label}
              </p>
              <p
                className={
                  isGreen
                    ? "mt-2 text-[24px] font-semibold leading-none tracking-[-0.025em] text-[#2F6B3A]"
                    : "mt-2 text-[24px] font-semibold leading-none tracking-[-0.025em] text-[#1F1A14]"
                }
              >
                {metric.value}
              </p>
              <p className="mt-1.5 text-[11.5px] text-[#8A8378]">
                {metric.supporting}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
