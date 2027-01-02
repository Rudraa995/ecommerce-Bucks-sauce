"use client";


import { faCopy, faTrash } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import { formatNumber } from "@/lib/admin/format";
import type { Subscriber } from "@/lib/admin/subscribers/types";
import { cn } from "@/lib/utils";

export function SubscribersTable({
  subscribers,
  onUnsubscribe,
  onDelete,
  onCopy,
}: {
  subscribers: Subscriber[];
  onUnsubscribe: (subscriber: Subscriber) => void;
  onDelete: (subscriber: Subscriber) => void;
  onCopy: (email: string) => void;
}) {
  return (
    <div className="overflow-x-auto rounded-xl border border-[var(--admin-border)]">
      <table className="w-full min-w-[720px] border-collapse text-left">
        <thead className="bg-[var(--admin-table-header)]">
          <tr className="text-[10.5px] font-semibold uppercase tracking-[0.09em] text-[var(--admin-muted)]">
            <th scope="col" className="px-4 py-3">Email</th>
            <th scope="col" className="px-4 py-3">Signup date</th>
            <th scope="col" className="px-4 py-3">Source</th>
            <th scope="col" className="px-4 py-3">Status</th>
            <th scope="col" className="px-4 py-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#F2EEE6]">
          {subscribers.map((subscriber) => (
            <tr key={subscriber.id} className="text-[13px] text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)]">
              <td className="px-4 py-3.5">
                <span className="font-medium text-[var(--admin-text)]">{subscriber.email}</span>
              </td>
              <td className="whitespace-nowrap px-4 py-3.5 text-[12.5px] text-[var(--admin-text)]">
                {new Date(subscriber.signupDate).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" })}
              </td>
              <td className="whitespace-nowrap px-4 py-3.5 text-[12.5px] text-[var(--admin-text)]">{subscriber.source}</td>
              <td className="whitespace-nowrap px-4 py-3.5">
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-2.5 py-[3px] text-[11.5px] font-medium",
                    subscriber.status === "Active" ? "bg-[#E9F3EA] text-[#23572D]" : "bg-[var(--admin-row-hover)] text-[#564E43]",
                  )}
                >
                  <span aria-hidden="true" className={cn("h-1.5 w-1.5 rounded-full", subscriber.status === "Active" ? "bg-[var(--admin-green)]" : "bg-[var(--admin-muted)]")} />
                  {subscriber.status}
                </span>
              </td>
              <td className="whitespace-nowrap px-4 py-3.5 text-right">
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onCopy(subscriber.email)}
                    aria-label="Copy email"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[var(--admin-border)] bg-[var(--admin-card)] text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
                  >
                    <FontAwesomeIcon icon={faCopy} aria-hidden="true" className="h-3.5 w-3.5" />
                  </button>
                  {subscriber.status === "Active" && (
                    <button
                      type="button"
                      onClick={() => onUnsubscribe(subscriber)}
                      className="inline-flex h-8 items-center rounded-[8px] border border-[var(--admin-border)] bg-[var(--admin-card)] px-2.5 text-[11.5px] font-medium text-[#8A5A00] transition-colors hover:bg-[#FBF6EA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
                    >
                      Unsubscribe
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onDelete(subscriber)}
                    aria-label="Delete subscriber"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[var(--admin-border)] bg-[var(--admin-card)] text-[#8A1E17] transition-colors hover:bg-[#FBEAE8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B3261E]"
                  >
                    <FontAwesomeIcon icon={faTrash} aria-hidden="true" className="h-3.5 w-3.5" />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}


