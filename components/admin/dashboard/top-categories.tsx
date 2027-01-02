import { formatINR, formatNumber } from "@/lib/admin/format";
import type { AdminCategory } from "@/lib/admin/types";

export function TopCategories({ categories }: { categories: AdminCategory[] }) {
  return (
    <section
      aria-label="Top-selling categories"
      className="min-w-0 rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-card)] p-5 shadow-[0_1px_2px_rgba(23,18,10,0.04)] sm:p-6"
    >
      <div>
        <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[var(--admin-text)]">
          Top-Selling Categories
        </h2>
        <p className="mt-1 text-[12.5px] leading-[1.5] text-[var(--admin-muted)]">
          Revenue share by product category.
        </p>
      </div>

      {categories.length === 0 ? (
        <div className="mt-6 flex min-h-[160px] items-center justify-center rounded-xl border border-dashed border-[var(--admin-border)] bg-[var(--admin-table-header)] text-[13px] text-[var(--admin-muted)]">
          No category data yet.
        </div>
      ) : (
      <ul className="mt-6 space-y-5">
        {categories.map((category) => (
          <li key={category.id}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[13px] font-medium text-[var(--admin-text)]">
                  {category.name}
                </p>
                <p className="mt-0.5 text-[11.5px] leading-[1.5] text-[var(--admin-muted)]">
                  {category.products} products · {formatNumber(category.unitsSold)}{" "}
                  units sold
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-[13px] font-semibold tabular-nums text-[var(--admin-text)]">
                  {formatINR(category.revenue)}
                </p>
                <p className="mt-0.5 text-[11px] text-[var(--admin-muted)]">
                  {category.contribution}% contribution
                </p>
              </div>
            </div>
            <div
              className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[var(--admin-row-hover)]"
              role="presentation"
            >
              <div
                className="h-full rounded-full"
                style={{
                  width: `${category.contribution}%`,
                  backgroundColor: category.color,
                }}
              />
            </div>
          </li>
        ))}
      </ul>
      )}
    </section>
  );
}
