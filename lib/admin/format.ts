const INR_FORMATTER = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const NUMBER_FORMATTER = new Intl.NumberFormat("en-IN");

/** Format a rupee amount with Indian digit grouping, e.g. ₹4,86,220. */
export function formatINR(value: number): string {
  return INR_FORMATTER.format(value);
}

/** Format a plain count with Indian digit grouping, e.g. 1,284. */
export function formatNumber(value: number): string {
  return NUMBER_FORMATTER.format(value);
}

/** Compact rupee axis label, e.g. ₹12k or ₹2.4L. */
export function formatINRCompact(value: number): string {
  if (Math.abs(value) >= 100000) {
    const lakhs = value / 100000;
    return `₹${lakhs >= 10 ? Math.round(lakhs) : lakhs.toFixed(1)}L`;
  }
  if (Math.abs(value) >= 1000) {
    return `₹${Math.round(value / 1000)}k`;
  }
  return `₹${Math.round(value)}`;
}

export function formatPercent(value: number, fractionDigits = 1): string {
  const formatted = value.toFixed(fractionDigits).replace(/\.0$/, "");
  return `${formatted}%`;
}

function parseDate(iso: string): Date | null {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** e.g. "Jan 1, 2027" in IST. */
export function formatOrderDate(iso: string): string {
  const date = parseDate(iso);
  if (!date) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

/** e.g. "10:42 AM" in IST. */
export function formatOrderTime(iso: string): string {
  const date = parseDate(iso);
  if (!date) return "—";
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  }).format(date);
}

/** e.g. "Jan 1, 2027 · 10:42 AM" in IST. */
export function formatDateTime(iso: string): string {
  const date = parseDate(iso);
  if (!date) return "—";
  return `${formatOrderDate(iso)} · ${formatOrderTime(iso)}`;
}

/** Deterministic compact count used in chart axes, e.g. 1.2k. */
export function formatCountCompact(value: number): string {
  if (Math.abs(value) >= 1000) {
    const thousands = value / 1000;
    return `${thousands >= 10 ? Math.round(thousands) : thousands.toFixed(1)}k`;
  }
  return String(value);
}
