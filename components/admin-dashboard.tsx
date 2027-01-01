import { CalendarDays } from "lucide-react";
import { ActivityTimeline } from "@/components/admin/dashboard/activity-timeline";
import { BestSellingProducts } from "@/components/admin/dashboard/best-selling-products";
import { OrderStatusChart } from "@/components/admin/dashboard/order-status-chart";
import { RecentOrders } from "@/components/admin/dashboard/recent-orders";
import { RevenueCharts } from "@/components/admin/dashboard/revenue-charts";
import { SalesOverview } from "@/components/admin/dashboard/sales-overview";
import { StatsCards } from "@/components/admin/dashboard/stats-cards";
import { TopCategories } from "@/components/admin/dashboard/top-categories";

export function AdminDashboard() {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.025em] text-[#1F1A14] sm:text-[27px]">
            Dashboard
          </h1>
          <p className="mt-1.5 max-w-[640px] text-[13.5px] leading-[1.55] text-[#7A7368]">
            Welcome back, Bucks Sauce Admin. Here&apos;s what&apos;s happening
            with your store today.
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#E8E3DA] bg-white px-3 py-1.5 text-[11.5px] font-medium text-[#6E6558]">
          <CalendarDays
            aria-hidden="true"
            strokeWidth={1.8}
            className="h-3.5 w-3.5 text-[#8A8378]"
          />
          Jan 1, 2027
        </span>
      </div>

      <StatsCards />

      <RevenueCharts />

      <SalesOverview />

      <RecentOrders />

      <div className="grid min-w-0 gap-5 xl:grid-cols-[1.35fr_1fr]">
        <BestSellingProducts />
        <TopCategories />
      </div>

      <div className="grid min-w-0 gap-5 xl:grid-cols-[1fr_1.15fr]">
        <OrderStatusChart />
        <ActivityTimeline />
      </div>
    </div>
  );
}
