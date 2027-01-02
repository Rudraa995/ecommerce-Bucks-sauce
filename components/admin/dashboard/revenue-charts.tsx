"use client";


import { faArrowTrendDown, faArrowTrendUp } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from "recharts";
import {
  formatCountCompact,
  formatINR,
  formatINRCompact,
  formatNumber,
  formatPercent,
} from "@/lib/admin/format";
import { REVENUE_RANGES } from "@/lib/admin/dashboard/dashboard-service";
import type { RevenuePoint, RevenueRangeKey } from "@/lib/admin/types";
import { cn } from "@/lib/utils";

function RevenueTooltip({
  active,
  payload,
  label,
}: TooltipContentProps) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload as RevenuePoint | undefined;
  if (!point) return null;

  return (
    <div className="rounded-xl border border-[var(--admin-border)] bg-[var(--admin-card)] px-3.5 py-3 shadow-[0_12px_32px_rgba(35,27,15,0.14)]">
      <p className="text-[11.5px] font-medium text-[var(--admin-muted)]">{String(label)}</p>
      <div className="mt-2 space-y-1.5 text-[12.5px]">
        <div className="flex items-center justify-between gap-7">
          <span className="flex items-center gap-1.5 text-[#6E6558]">
            <span
              aria-hidden="true"
              className="h-2 w-2 rounded-full bg-[var(--admin-accent-fill)]"
            />
            Revenue
          </span>
          <span className="font-semibold text-[var(--admin-text)]">
            {formatINR(point.revenue)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-7">
          <span className="flex items-center gap-1.5 text-[#6E6558]">
            <span
              aria-hidden="true"
              className="h-2 w-2 rounded-full bg-[#C9C2B6]"
            />
            Previous period
          </span>
          <span className="font-medium text-[var(--admin-text)]">
            {formatINR(point.previousRevenue)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-7 border-t border-[var(--admin-border)] pt-1.5">
          <span className="text-[#6E6558]">Orders</span>
          <span className="font-medium text-[var(--admin-text)]">
            {formatNumber(point.orders)}
          </span>
        </div>
      </div>
    </div>
  );
}

function OrdersTooltip({
  active,
  payload,
  label,
}: TooltipContentProps) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload as RevenuePoint | undefined;
  if (!point) return null;

  return (
    <div className="rounded-xl border border-[var(--admin-border)] bg-[var(--admin-card)] px-3.5 py-3 shadow-[0_12px_32px_rgba(35,27,15,0.14)]">
      <p className="text-[11.5px] font-medium text-[var(--admin-muted)]">{String(label)}</p>
      <div className="mt-2 flex items-center justify-between gap-7 text-[12.5px]">
        <span className="flex items-center gap-1.5 text-[#6E6558]">
          <span
            aria-hidden="true"
            className="h-2 w-2 rounded-full bg-[var(--admin-green)]"
          />
          Orders
        </span>
        <span className="font-semibold text-[var(--admin-text)]">
          {formatNumber(point.orders)}
        </span>
      </div>
    </div>
  );
}

const AXIS_TICK = { fontSize: 11.5, fill: "var(--admin-muted)" };

export function RevenueCharts({
  dataByRange,
}: {
  dataByRange: Record<RevenueRangeKey, RevenuePoint[]>;
}) {
  const [range, setRange] = useState<RevenueRangeKey>("30d");
  const activeRange =
    REVENUE_RANGES.find((item) => item.key === range) ?? REVENUE_RANGES[2];

  const data = dataByRange[range];

  const summary = useMemo(() => {
    const revenue = data.reduce((total, point) => total + point.revenue, 0);
    const previousRevenue = data.reduce(
      (total, point) => total + point.previousRevenue,
      0,
    );
    const orders = data.reduce((total, point) => total + point.orders, 0);
    const growth =
      previousRevenue > 0
        ? ((revenue - previousRevenue) / previousRevenue) * 100
        : 0;
    return { revenue, previousRevenue, orders, growth };
  }, [data]);

  const growthPositive = summary.growth >= 0;

  return (
    <section
      aria-label="Revenue analytics"
      className="min-w-0 rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-card)] p-5 shadow-[0_1px_2px_rgba(23,18,10,0.04)] sm:p-6"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[var(--admin-text)]">
            Revenue Analytics
          </h2>
          <p className="mt-1 text-[12.5px] leading-[1.5] text-[var(--admin-muted)]">
            Compare revenue and order volume across the selected period.
          </p>
        </div>

        <div
          role="group"
          aria-label="Revenue date range"
          className="inline-flex w-fit max-w-full flex-wrap items-center gap-0.5 rounded-[10px] border border-[var(--admin-border)] bg-[#F8F6F2] p-1"
        >
          {REVENUE_RANGES.map((item) => {
            const active = item.key === range;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setRange(item.key)}
                aria-pressed={active}
                className={cn(
                  "h-7 rounded-[7px] px-2.5 text-[11.5px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018] sm:h-8 sm:px-3 sm:text-[12px]",
                  active
                    ? "bg-[var(--admin-card)] text-[var(--admin-text)] shadow-[0_1px_3px_rgba(23,18,10,0.10)]"
                    : "text-[var(--admin-muted)] hover:text-[var(--admin-text)]",
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-x-8 gap-y-4 border-t border-[var(--admin-border)] pt-5">
        <div>
          <p className="text-[11.5px] font-medium text-[var(--admin-muted)]">
            Revenue · {activeRange.label}
          </p>
          <p className="mt-1 text-[21px] font-semibold leading-none tracking-[-0.02em] text-[var(--admin-text)]">
            {formatINR(summary.revenue)}
          </p>
        </div>
        <div>
          <p className="text-[11.5px] font-medium text-[var(--admin-muted)]">
            Previous period
          </p>
          <p className="mt-1 text-[21px] font-semibold leading-none tracking-[-0.02em] text-[#6E6558]">
            {formatINR(summary.previousRevenue)}
          </p>
        </div>
        <div>
          <p className="text-[11.5px] font-medium text-[var(--admin-muted)]">Growth</p>
          {summary.previousRevenue > 0 ? (
            <p
              className={cn(
                "mt-1 inline-flex items-center gap-1.5 text-[21px] font-semibold leading-none tracking-[-0.02em]",
                growthPositive ? "text-[var(--admin-green)]" : "text-[#B3261E]",
              )}
            >
              {growthPositive ? (
                <FontAwesomeIcon icon={faArrowTrendUp}
                  aria-hidden="true"
                  className="h-[18px] w-[18px]"
                />
              ) : (
                <FontAwesomeIcon icon={faArrowTrendDown}
                  aria-hidden="true"
                  className="h-[18px] w-[18px]"
                />
              )}
              {growthPositive ? "+" : ""}
              {formatPercent(summary.growth)}
            </p>
          ) : (
            <p className="mt-1 text-[21px] font-semibold leading-none tracking-[-0.02em] text-[var(--admin-muted)]">
              —
            </p>
          )}
        </div>
        <div>
          <p className="text-[11.5px] font-medium text-[var(--admin-muted)]">Orders</p>
          <p className="mt-1 text-[21px] font-semibold leading-none tracking-[-0.02em] text-[var(--admin-text)]">
            {formatNumber(summary.orders)}
          </p>
        </div>
      </div>

      {data.length === 0 ? (
        <div className="mt-6 flex min-h-[220px] items-center justify-center rounded-xl border border-dashed border-[var(--admin-border)] bg-[var(--admin-table-header)] text-[13px] text-[var(--admin-muted)]">
          No orders yet.
        </div>
      ) : (
      <div className="mt-6 grid gap-6 xl:grid-cols-[1.45fr_1fr]">
        {/* Revenue line chart */}
        <div className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-[13px] font-semibold text-[var(--admin-text)]">
                Revenue trend
              </h3>
              <p className="mt-0.5 text-[11.5px] text-[var(--admin-muted)]">
                {activeRange.description} · current vs previous period
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11.5px] text-[#6E6558]">
              <span className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="h-[2px] w-4 rounded-full bg-[var(--admin-accent-fill)]"
                />
                Revenue
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="h-[2px] w-4 rounded-full border-t-2 border-dashed border-[var(--admin-muted)]"
                />
                Previous period
              </span>
            </div>
          </div>

          <div className="mt-3 h-[270px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                key={`revenue-${range}`}
                data={data}
                margin={{ top: 8, right: 8, left: -4, bottom: 0 }}
              >
                <CartesianGrid
                  stroke="var(--admin-border)"
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  tick={AXIS_TICK}
                  tickLine={false}
                  axisLine={false}
                  tickMargin={10}
                  interval="preserveStartEnd"
                  minTickGap={22}
                />
                <YAxis
                  width={48}
                  tick={AXIS_TICK}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={formatINRCompact}
                />
                <Tooltip
                  content={RevenueTooltip}
                  cursor={{ stroke: "#D8CFC0", strokeWidth: 1 }}
                />
                <Line
                  type="monotone"
                  dataKey="revenue"
                  name="Revenue"
                  stroke="var(--admin-accent-fill)"
                  dot={false}
                  activeDot={{
                    r: 4.5,
                    fill: "var(--admin-accent-fill)",
                    stroke: "#FFFFFF",
                    strokeWidth: 2,
                  }}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="previousRevenue"
                  name="Previous period"
                  stroke="var(--admin-muted)"
                  strokeDasharray="5 5"
                  dot={false}
                  activeDot={{
                    r: 3.5,
                    fill: "var(--admin-muted)",
                    stroke: "#FFFFFF",
                    strokeWidth: 2,
                  }}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Orders bar chart */}
        <div className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-[13px] font-semibold text-[var(--admin-text)]">
                Orders volume
              </h3>
              <p className="mt-0.5 text-[11.5px] text-[var(--admin-muted)]">
                {activeRange.description}
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-[11.5px] text-[#6E6558]">
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-sm bg-[var(--admin-green)]"
              />
              Orders
            </span>
          </div>

          <div className="mt-3 h-[270px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                key={`orders-${range}`}
                data={data}
                margin={{ top: 8, right: 4, left: -12, bottom: 0 }}
              >
                <CartesianGrid
                  stroke="var(--admin-border)"
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  tick={AXIS_TICK}
                  tickLine={false}
                  axisLine={false}
                  tickMargin={10}
                  interval="preserveStartEnd"
                  minTickGap={22}
                />
                <YAxis
                  width={40}
                  tick={AXIS_TICK}
                  tickLine={false}
                  axisLine={false}
                  allowDecimals={false}
                  tickFormatter={formatCountCompact}
                />
                <Tooltip
                  content={OrdersTooltip}
                  cursor={{ fill: "rgba(47, 107, 58, 0.07)" }}
                />
                <Bar
                  dataKey="orders"
                  name="Orders"
                  fill="var(--admin-green)"
                  radius={[5, 5, 0, 0]}
                  maxBarSize={26}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
      )}
    </section>
  );
}
