import { formatINR, formatNumber } from "@/lib/admin/format";
import { TOP_CATEGORIES } from "@/lib/admin/mock-data";

export function TopCategories() {
  return (
    <section
      aria-label="Top-selling categories"
      className="min-w-0 rounded-2xl border border-[#E8E3DA] bg-white p-5 shadow-[0_1px_2px_rgba(23,18,10,0.04)] sm:p-6"
    >
      <div>
        <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[#1F1A14]">
          Top-Selling Categories
        </h2>
        <p className="mt-1 text-[12.5px] leading-[1.5] text-[#8A8378]">
          Revenue share by product category.
        </p>
      </div>

      <ul className="mt-6 space-y-5">
        {TOP_CATEGORIES.map((category) => (
          <li key={category.id}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[13px] font-medium text-[#2A251E]">
                  {category.name}
                </p>
                <p className="mt-0.5 text-[11.5px] leading-[1.5] text-[#8A8378]">
                  {category.products} products · {formatNumber(category.unitsSold)}{" "}
                  units sold
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-[13px] font-semibold tabular-nums text-[#2A251E]">
                  {formatINR(category.revenue)}
                </p>
                <p className="mt-0.5 text-[11px] text-[#8A8378]">
                  {category.contribution}% contribution
                </p>
              </div>
            </div>
            <div
              className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#F1EDE5]"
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
    </section>
  );
}
