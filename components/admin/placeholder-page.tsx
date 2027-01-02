import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import { faArrowLeft } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Link from "next/link";

type AdminPlaceholderPageProps = {
  title: string;
  description: string;
  icon: IconDefinition;
};

export function AdminPlaceholderPage({
  title,
  description,
  icon: Icon,
}: AdminPlaceholderPageProps) {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[24px] font-semibold tracking-[-0.025em] text-[var(--admin-text)] sm:text-[27px]">
          {title}
        </h1>
        <p className="mt-1.5 max-w-[640px] text-[13.5px] leading-[1.55] text-[var(--admin-muted)]">
          {description}
        </p>
      </div>

      <div className="flex min-h-[360px] flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--admin-border)] bg-[var(--admin-card)] px-6 py-14 text-center shadow-[0_1px_2px_rgba(23,18,10,0.03)]">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FDF3DC] text-[#A66B00]">
          <FontAwesomeIcon icon={Icon}
            aria-hidden="true"
            className="h-6 w-6"
          />
        </span>
        <p className="mt-5 inline-flex items-center rounded-full bg-[#F5F1E9] px-3 py-1 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#7A6440]">
          Coming soon
        </p>
        <h2 className="mt-3 text-[19px] font-semibold tracking-[-0.015em] text-[var(--admin-text)]">
          {title} module
        </h2>
        <p className="mt-2 max-w-[440px] text-[13.5px] leading-[1.6] text-[var(--admin-muted)]">
          This section is a placeholder for the upcoming{" "}
          {title.toLowerCase()} management module. Full functionality will be
          added in a later phase.
        </p>
        <Link
          href="/admin/dashboard"
          className="mt-6 inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-card)] px-3.5 text-[12.5px] font-medium text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
        >
          <FontAwesomeIcon icon={faArrowLeft}
            aria-hidden="true"
            className="h-3.5 w-3.5 text-[#8A8173]"
          />
          Back to Dashboard
        </Link>
      </div>
    </div>
  );
}
