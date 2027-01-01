"use client";

import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  type TooltipContentProps,
} from "recharts";
import { formatNumber, formatPercent } from "@/lib/admin/format";
import { ORDER_STATUS_SLICES } from "@/lib/admin/mock-data";
import type { OrderStatusSlice } from "@/lib/admin/types";

const TOTAL_ORDERS = ORDER_STATUS_SLICES.reduce(
  (total, slice) => total + slice.count,
  0,
);

function StatusTooltip({ active, payload }: TooltipContentProps) {
  if (!active || !payload || payload.length === 0) return null;
  const slice = payload[0]?.payload as OrderStatusSlice | undefined;
  if (!slice) return null;

  const percentage = (slice.count / TOTAL_ORDERS) * 100;

  return (
    <div className="rounded-xl border border-[#E7E2D8] bg-white px-3.5 py-2.5 shadow-[0_12px_32px_rgba(35,27,15,0.14)]">
      <p className="flex items-center gap-2 text-[12px] font-medium text-[#4A4339]">
        <span
          aria-hidden="true"
          className="h-2 w-2 rounded-full"
          style={{ backgroundColor: slice.color }}
        />
        {slice.status}
      </p>
      <p className="mt-1.5 text-[12.5px] text-[#7A7368]">
        {formatNumber(slice.count)} orders · {formatPercent(percentage)}
      </p>
    </div>
  );
}

export function OrderStatusChart() {
  return (
    <section
      aria-label="Order status distribution"
      className="flex h-full min-w-0 flex-col rounded-2xl border border-[#E8E3DA] bg-white p-5 shadow-[0_1px_2px_rgba(23,18,10,0.04)] sm:p-6"
    >
      <div>
        <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[#1F1A14]">
          Order Status Distribution
        </h2>
        <p className="mt-1 text-[12.5px] leading-[1.5] text-[#8A8378]">
          Breakdown of all orders by current status.
        </p>
      </div>

      <div className="relative mt-4 h-[226px] w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Tooltip content={StatusTooltip} />
            <Pie
              data={ORDER_STATUS_SLICES}
              dataKey="count"
              nameKey="status"
              cx="50%"
              cy="50%"
              innerRadius={64}
              outerRadius={94}
              paddingAngle={2}
              stroke="none"
              isAnimationActive={false}
            >
              {ORDER_STATUS_SLICES.map((slice) => (
                <Cell key={slice.status} fill={slice.color} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[10.5px] font-medium uppercase tracking-[0.12em] text-[#9A9286]">
            Total
          </span>
          <span className="mt-0.5 text-[24px] font-semibold leading-none tracking-[-0.02em] text-[#1F1A14]">
            {formatNumber(TOTAL_ORDERS)}
          </span>
          <span className="mt-1 text-[11px] text-[#9A9286]">orders</span>
        </div>
      </div>

      <ul className="mt-4 grid grid-cols-1 gap-x-5 gap-y-2 border-t border-[#F0ECE4] pt-4 sm:grid-cols-2">
        {ORDER_STATUS_SLICES.map((slice) => {
          const percentage = (slice.count / TOTAL_ORDERS) * 100;
          return (
            <li
              key={slice.status}
              className="flex items-center justify-between gap-3 text-[12px]"
            >
              <span className="flex min-w-0 items-center gap-2 text-[#4A4339]">
                <span
                  aria-hidden="true"
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: slice.color }}
                />
                <span className="truncate">{slice.status}</span>
              </span>
              <span className="shrink-0 tabular-nums text-[#7A7368]">
                {formatNumber(slice.count)}
                <span className="ml-1.5 font-medium text-[#2A251E]">
                  {formatPercent(percentage)}
                </span>
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
