"use client";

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
import { TrendingDown, TrendingUp } from "lucide-react";
import {
  formatCountCompact,
  formatINR,
  formatINRCompact,
  formatNumber,
  formatPercent,
} from "@/lib/admin/format";
import { REVENUE_DATA, REVENUE_RANGES } from "@/lib/admin/mock-data";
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
    <div className="rounded-xl border border-[#E7E2D8] bg-white px-3.5 py-3 shadow-[0_12px_32px_rgba(35,27,15,0.14)]">
      <p className="text-[11.5px] font-medium text-[#8A8378]">{String(label)}</p>
      <div className="mt-2 space-y-1.5 text-[12.5px]">
        <div className="flex items-center justify-between gap-7">
          <span className="flex items-center gap-1.5 text-[#6E6558]">
            <span
              aria-hidden="true"
              className="h-2 w-2 rounded-full bg-[#D98E0D]"
            />
            Revenue
          </span>
          <span className="font-semibold text-[#2A251E]">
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
          <span className="font-medium text-[#4A4339]">
            {formatINR(point.previousRevenue)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-7 border-t border-[#EFEBE2] pt-1.5">
          <span className="text-[#6E6558]">Orders</span>
          <span className="font-medium text-[#4A4339]">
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
    <div className="rounded-xl border border-[#E7E2D8] bg-white px-3.5 py-3 shadow-[0_12px_32px_rgba(35,27,15,0.14)]">
      <p className="text-[11.5px] font-medium text-[#8A8378]">{String(label)}</p>
      <div className="mt-2 flex items-center justify-between gap-7 text-[12.5px]">
        <span className="flex items-center gap-1.5 text-[#6E6558]">
          <span
            aria-hidden="true"
            className="h-2 w-2 rounded-full bg-[#2F6B3A]"
          />
          Orders
        </span>
        <span className="font-semibold text-[#2A251E]">
          {formatNumber(point.orders)}
        </span>
      </div>
    </div>
  );
}

const AXIS_TICK = { fontSize: 11.5, fill: "#8A8378" };

export function RevenueCharts() {
  const [range, setRange] = useState<RevenueRangeKey>("30d");
  const activeRange =
    REVENUE_RANGES.find((item) => item.key === range) ?? REVENUE_RANGES[2];

  const data = REVENUE_DATA[range];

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
      className="min-w-0 rounded-2xl border border-[#E8E3DA] bg-white p-5 shadow-[0_1px_2px_rgba(23,18,10,0.04)] sm:p-6"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[#1F1A14]">
            Revenue Analytics
          </h2>
          <p className="mt-1 text-[12.5px] leading-[1.5] text-[#8A8378]">
            Compare revenue and order volume across the selected period.
          </p>
        </div>

        <div
          role="group"
          aria-label="Revenue date range"
          className="inline-flex w-fit max-w-full flex-wrap items-center gap-0.5 rounded-[10px] border border-[#E8E3DA] bg-[#F8F6F2] p-1"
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
                    ? "bg-white text-[#2A251E] shadow-[0_1px_3px_rgba(23,18,10,0.10)]"
                    : "text-[#7A7368] hover:text-[#2A251E]",
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-x-8 gap-y-4 border-t border-[#F0ECE4] pt-5">
        <div>
          <p className="text-[11.5px] font-medium text-[#8A8378]">
            Revenue · {activeRange.label}
          </p>
          <p className="mt-1 text-[21px] font-semibold leading-none tracking-[-0.02em] text-[#1F1A14]">
            {formatINR(summary.revenue)}
          </p>
        </div>
        <div>
          <p className="text-[11.5px] font-medium text-[#8A8378]">
            Previous period
          </p>
          <p className="mt-1 text-[21px] font-semibold leading-none tracking-[-0.02em] text-[#6E6558]">
            {formatINR(summary.previousRevenue)}
          </p>
        </div>
        <div>
          <p className="text-[11.5px] font-medium text-[#8A8378]">Growth</p>
          <p
            className={cn(
              "mt-1 inline-flex items-center gap-1.5 text-[21px] font-semibold leading-none tracking-[-0.02em]",
              growthPositive ? "text-[#2F6B3A]" : "text-[#B3261E]",
            )}
          >
            {growthPositive ? (
              <TrendingUp
                aria-hidden="true"
                strokeWidth={2}
                className="h-[18px] w-[18px]"
              />
            ) : (
              <TrendingDown
                aria-hidden="true"
                strokeWidth={2}
                className="h-[18px] w-[18px]"
              />
            )}
            {growthPositive ? "+" : ""}
            {formatPercent(summary.growth)}
          </p>
        </div>
        <div>
          <p className="text-[11.5px] font-medium text-[#8A8378]">Orders</p>
          <p className="mt-1 text-[21px] font-semibold leading-none tracking-[-0.02em] text-[#1F1A14]">
            {formatNumber(summary.orders)}
          </p>
        </div>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.45fr_1fr]">
        {/* Revenue line chart */}
        <div className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-[13px] font-semibold text-[#2A251E]">
                Revenue trend
              </h3>
              <p className="mt-0.5 text-[11.5px] text-[#8A8378]">
                {activeRange.description} · current vs previous period
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11.5px] text-[#6E6558]">
              <span className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="h-[2px] w-4 rounded-full bg-[#D98E0D]"
                />
                Revenue
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="h-[2px] w-4 rounded-full border-t-2 border-dashed border-[#B8B1A6]"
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
                  stroke="#EFEBE3"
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
                  stroke="#D98E0D"
                  strokeWidth={2.4}
                  dot={false}
                  activeDot={{
                    r: 4.5,
                    fill: "#D98E0D",
                    stroke: "#FFFFFF",
                    strokeWidth: 2,
                  }}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="previousRevenue"
                  name="Previous period"
                  stroke="#B8B1A6"
                  strokeWidth={1.8}
                  strokeDasharray="5 5"
                  dot={false}
                  activeDot={{
                    r: 3.5,
                    fill: "#B8B1A6",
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
              <h3 className="text-[13px] font-semibold text-[#2A251E]">
                Orders volume
              </h3>
              <p className="mt-0.5 text-[11.5px] text-[#8A8378]">
                {activeRange.description}
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-[11.5px] text-[#6E6558]">
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-sm bg-[#2F6B3A]"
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
                  stroke="#EFEBE3"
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
                  fill="#2F6B3A"
                  radius={[5, 5, 0, 0]}
                  maxBarSize={26}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </section>
  );
}
