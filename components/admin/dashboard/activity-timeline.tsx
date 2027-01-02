import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import { faTriangleExclamation, faCreditCard, faBoxOpen, faArrowsRotate, faBagShopping, faUserPlus, faCircleXmark } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import type { ActivityTone, ActivityType, AdminActivity } from "@/lib/admin/types";
import { cn } from "@/lib/utils";

const ACTIVITY_ICONS: Record<ActivityType, IconDefinition> = {
  order: faBagShopping,
  stock: faTriangleExclamation,
  customer: faUserPlus,
  status: faArrowsRotate,
  product: faBoxOpen,
  payment: faCreditCard,
  cancel: faCircleXmark,
};

const TONE_STYLES: Record<ActivityTone, { iconWrap: string; pill: string }> = {
  success: {
    iconWrap: "bg-[#EEF5EF] text-[var(--admin-green)]",
    pill: "bg-[#EEF5EF] text-[#23572D]",
  },
  warning: {
    iconWrap: "bg-[#FDF3DC] text-[#A66B00]",
    pill: "bg-[#FDF3DC] text-[#7A5000]",
  },
  info: {
    iconWrap: "bg-[#EAF2F8] text-[#356F97]",
    pill: "bg-[#EAF2F8] text-[#27557A]",
  },
  danger: {
    iconWrap: "bg-[#FBEAE8] text-[#B3261E]",
    pill: "bg-[#FBEAE8] text-[#8A1E17]",
  },
  neutral: {
    iconWrap: "bg-[#F1EDE6] text-[#6E6558]",
    pill: "bg-[#F1EDE6] text-[#564E43]",
  },
};

export function ActivityTimeline({ activities }: { activities: AdminActivity[] }) {
  return (
    <section
      aria-label="Recent activity"
      className="min-w-0 rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-card)] p-5 shadow-[0_1px_2px_rgba(23,18,10,0.04)] sm:p-6"
    >
      <div>
        <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[var(--admin-text)]">
          Recent Activity
        </h2>
        <p className="mt-1 text-[12.5px] leading-[1.5] text-[var(--admin-muted)]">
          Latest events across orders, stock, payments and customers.
        </p>
      </div>

      {activities.length === 0 ? (
        <div className="mt-5 flex min-h-[160px] items-center justify-center rounded-xl border border-dashed border-[var(--admin-border)] bg-[var(--admin-table-header)] text-[13px] text-[var(--admin-muted)]">
          No recent activity yet.
        </div>
      ) : (
      <ol className="mt-5">
        {activities.map((activity, index) => {
          const Icon = ACTIVITY_ICONS[activity.type];
          const tone = TONE_STYLES[activity.tone];
          const isLast = index === activities.length - 1;

          return (
            <li key={activity.id} className="flex gap-3.5">
              <div className="flex shrink-0 flex-col items-center">
                <span
                  className={cn(
                    "flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
                    tone.iconWrap,
                  )}
                >
                  <FontAwesomeIcon icon={Icon}
                    aria-hidden="true"
                    className="h-[15px] w-[15px]"
                  />
                </span>
                {!isLast && (
                  <span
                    aria-hidden="true"
                    className="mt-2 w-px flex-1 bg-[#EFEBE2]"
                  />
                )}
              </div>

              <div className={cn("min-w-0 flex-1", !isLast && "pb-5")}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <p className="text-[13px] font-medium leading-[1.4] text-[var(--admin-text)]">
                    {activity.title}
                  </p>
                  <span
                    className={cn(
                      "shrink-0 rounded-full px-2 py-[3px] text-[10.5px] font-medium leading-[1.35]",
                      tone.pill,
                    )}
                  >
                    {activity.indicator}
                  </span>
                </div>
                <p className="mt-1 text-[12.5px] leading-[1.55] text-[var(--admin-muted)]">
                  {activity.description}
                </p>
                <p className="mt-1.5 text-[11px] text-[var(--admin-muted)]">
                  {activity.date} · {activity.time}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
      )}
    </section>
  );
}
