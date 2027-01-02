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
import type { OrderStatusSlice } from "@/lib/admin/types";

function StatusTooltip({
  active,
  payload,
  total,
}: TooltipContentProps & { total: number }) {
  if (!active || !payload || payload.length === 0) return null;
  const slice = payload[0]?.payload as OrderStatusSlice | undefined;
  if (!slice) return null;

  const percentage = total > 0 ? (slice.count / total) * 100 : 0;

  return (
    <div className="rounded-xl border border-[var(--admin-border)] bg-[var(--admin-card)] px-3.5 py-2.5 shadow-[0_12px_32px_rgba(35,27,15,0.14)]">
      <p className="flex items-center gap-2 text-[12px] font-medium text-[var(--admin-text)]">
        <span
          aria-hidden="true"
          className="h-2 w-2 rounded-full"
          style={{ backgroundColor: slice.color }}
        />
        {slice.status}
      </p>
      <p className="mt-1.5 text-[12.5px] text-[var(--admin-muted)]">
        {formatNumber(slice.count)} orders · {formatPercent(percentage)}
      </p>
    </div>
  );
}

export function OrderStatusChart({ slices }: { slices: OrderStatusSlice[] }) {
  const totalOrders = slices.reduce((total, slice) => total + slice.count, 0);
  return (
    <section
      aria-label="Order status distribution"
      className="flex h-full min-w-0 flex-col rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-card)] p-5 shadow-[0_1px_2px_rgba(23,18,10,0.04)] sm:p-6"
    >
      <div>
        <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[var(--admin-text)]">
          Order Status Distribution
        </h2>
        <p className="mt-1 text-[12.5px] leading-[1.5] text-[var(--admin-muted)]">
          Breakdown of all orders by current status.
        </p>
      </div>

      {slices.length === 0 ? (
        <div className="mt-4 flex h-[226px] items-center justify-center rounded-xl border border-dashed border-[var(--admin-border)] bg-[var(--admin-table-header)] text-[13px] text-[var(--admin-muted)]">
          No orders yet.
        </div>
      ) : (
      <div className="relative mt-4 h-[226px] w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Tooltip
              content={(props: TooltipContentProps) => (
                <StatusTooltip {...props} total={totalOrders} />
              )}
            />
            <Pie
              data={slices}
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
              {slices.map((slice) => (
                <Cell key={slice.status} fill={slice.color} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[10.5px] font-medium uppercase tracking-[0.12em] text-[var(--admin-muted)]">
            Total
          </span>
          <span className="mt-0.5 text-[24px] font-semibold leading-none tracking-[-0.02em] text-[var(--admin-text)]">
            {formatNumber(totalOrders)}
          </span>
          <span className="mt-1 text-[11px] text-[var(--admin-muted)]">orders</span>
        </div>
      </div>

      )}

      {slices.length > 0 && (
      <ul className="mt-4 grid grid-cols-1 gap-x-5 gap-y-2 border-t border-[var(--admin-border)] pt-4 sm:grid-cols-2">
        {slices.map((slice) => {
          const percentage = totalOrders > 0 ? (slice.count / totalOrders) * 100 : 0;
          return (
            <li
              key={slice.status}
              className="flex items-center justify-between gap-3 text-[12px]"
            >
              <span className="flex min-w-0 items-center gap-2 text-[var(--admin-text)]">
                <span
                  aria-hidden="true"
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: slice.color }}
                />
                <span className="truncate">{slice.status}</span>
              </span>
              <span className="shrink-0 tabular-nums text-[var(--admin-muted)]">
                {formatNumber(slice.count)}
                <span className="ml-1.5 font-medium text-[var(--admin-text)]">
                  {formatPercent(percentage)}
                </span>
              </span>
            </li>
          );
        })}
      </ul>
      )}
    </section>
  );
}
