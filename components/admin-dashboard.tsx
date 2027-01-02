"use client";

import { faCalendarDays, faRotateRight, faSpinner } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useCallback, useEffect, useState } from "react";
import { ActivityTimeline } from "@/components/admin/dashboard/activity-timeline";
import { BestSellingProducts } from "@/components/admin/dashboard/best-selling-products";
import { OrderStatusChart } from "@/components/admin/dashboard/order-status-chart";
import { RecentOrders } from "@/components/admin/dashboard/recent-orders";
import { RevenueCharts } from "@/components/admin/dashboard/revenue-charts";
import { SalesOverview } from "@/components/admin/dashboard/sales-overview";
import { StatsCards } from "@/components/admin/dashboard/stats-cards";
import { TopCategories } from "@/components/admin/dashboard/top-categories";
import {
  getDashboardData,
  type DashboardData,
} from "@/lib/admin/dashboard/dashboard-service";

export function AdminDashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await getDashboardData();
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load dashboard data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading && !data) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-[var(--admin-muted)]">
        <FontAwesomeIcon
          icon={faSpinner}
          spin
          aria-hidden="true"
          className="h-6 w-6 text-[var(--admin-accent)]"
        />
        <p className="text-[13px]">Loading dashboard…</p>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-center">
        <p className="text-[14px] font-medium text-[var(--admin-text)]">
          Could not load dashboard
        </p>
        <p className="max-w-[420px] text-[12.5px] text-[var(--admin-muted)]">{error}</p>
        <button
          type="button"
          onClick={() => void load()}
          className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-card)] px-3.5 text-[12.5px] font-medium text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
        >
          <FontAwesomeIcon icon={faRotateRight} aria-hidden="true" className="h-3.5 w-3.5" />
          Retry
        </button>
      </div>
    );
  }

  if (!data) return null;

  const todayLabel = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date());

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.025em] text-[var(--admin-text)] sm:text-[27px]">
            Dashboard
          </h1>
          <p className="mt-1.5 max-w-[640px] text-[13.5px] leading-[1.55] text-[var(--admin-muted)]">
            Welcome back, Bucks Sauce Admin. Here&apos;s what&apos;s happening
            with your store today.
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--admin-border)] bg-[var(--admin-card)] px-3 py-1.5 text-[11.5px] font-medium text-[#6E6558]">
          <FontAwesomeIcon
            icon={faCalendarDays}
            aria-hidden="true"
            className="h-3.5 w-3.5 text-[var(--admin-muted)]"
          />
          {todayLabel}
        </span>
      </div>

      <StatsCards stats={data.stats} />

      <RevenueCharts dataByRange={data.revenue} />

      <SalesOverview overview={data.overview} hasComparison={data.hasComparison} />

      <RecentOrders orders={data.recentOrders} />

      <div className="grid min-w-0 gap-5 xl:grid-cols-[1.35fr_1fr]">
        <BestSellingProducts products={data.bestSellingProducts} />
        <TopCategories categories={data.topCategories} />
      </div>

      <div className="grid min-w-0 gap-5 xl:grid-cols-[1fr_1.15fr]">
        <OrderStatusChart slices={data.orderStatusSlices} />
        <ActivityTimeline activities={data.recentActivities} />
      </div>
    </div>
  );
}
