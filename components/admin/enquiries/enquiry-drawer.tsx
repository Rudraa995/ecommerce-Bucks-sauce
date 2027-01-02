"use client";


import { faCopy, faEnvelope, faComment, faPhone, faTrash, faXmark } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import { useEffect, useState } from "react";
import { addNote, deleteEnquiry, updateStatus } from "@/lib/admin/enquiries/enquiries-service";
import type { Enquiry, EnquiryStatus } from "@/lib/admin/enquiries/types";
import { useToast } from "@/components/admin/orders/toast-provider";
import { formatDateTime } from "@/lib/admin/format";
import { cn } from "@/lib/utils";

const ADMIN_NAME = "Bucks Sauce Admin";

function StatusBadge({ status }: { status: EnquiryStatus }) {
  const styles: Record<EnquiryStatus, string> = {
    New: "bg-[#FDF3DC] text-[#7A5000]",
    Replied: "bg-[#EAF2F8] text-[#27557A]",
    Closed: "bg-[var(--admin-row-hover)] text-[#564E43]",
  };
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-[3px] text-[11.5px] font-medium", styles[status])}>
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}

export function EnquiryDrawer({
  enquiry,
  onClose,
  onChanged,
  onDeleted,
}: {
  enquiry: Enquiry;
  onClose: () => void;
  onChanged: (enquiry: Enquiry) => void;
  onDeleted: (id: string) => void;
}) {
  const { toast } = useToast();
  const [noteText, setNoteText] = useState("");
  const [noteSaving, setNoteSaving] = useState(false);
  const [statusSaving, setStatusSaving] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  async function copyValue(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(label);
      window.setTimeout(() => setCopied(null), 1600);
      toast(`${label} copied`, "info");
    } catch {
      toast("Could not copy", "error");
    }
  }

  async function handleStatus(status: EnquiryStatus) {
    setStatusSaving(true);
    try {
      const updated = await updateStatus(enquiry.id, status);
      onChanged(updated);
      toast(`Status updated to ${status}`);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not update status", "error");
    } finally {
      setStatusSaving(false);
    }
  }

  async function handleAddNote(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNoteSaving(true);
    try {
      const updated = await addNote(enquiry.id, noteText, ADMIN_NAME);
      onChanged(updated);
      setNoteText("");
      toast("Note added");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not add note", "error");
    } finally {
      setNoteSaving(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm("Delete this enquiry? This cannot be undone.")) return;
    try {
      await deleteEnquiry(enquiry.id);
      onDeleted(enquiry.id);
      toast("Enquiry deleted");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not delete enquiry", "error");
    }
  }

  const email = enquiry.type === "wholesale" ? enquiry.email : enquiry.email;
  const phone = enquiry.type === "wholesale" ? enquiry.phone : enquiry.phone;
  const subject = enquiry.type === "contact" ? enquiry.subject : `Wholesale enquiry from ${enquiry.businessName}`;
  const mailto = `mailto:${email}?subject=${encodeURIComponent(subject)}`;

  return (
    <div className="fixed inset-0 z-[90]">
      <button type="button" aria-label="Close enquiry details" onClick={onClose} className="absolute inset-0 bg-black/45" />
      <aside className="absolute right-0 top-0 h-full w-full max-w-[520px] overflow-y-auto border-l border-[var(--admin-border)] bg-[var(--admin-card)] shadow-[0_24px_64px_rgba(35,27,15,0.22)]">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[var(--admin-border)] bg-[var(--admin-card)] px-5 py-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--admin-muted)]">Enquiry details</p>
            <p className="mt-0.5 text-[13px] font-semibold text-[var(--admin-text)]">
              {enquiry.type === "wholesale" ? enquiry.businessName : enquiry.name}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[var(--admin-border)] bg-[var(--admin-card)] text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
          >
            <FontAwesomeIcon icon={faXmark} aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-6 p-5">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={enquiry.status} />
            <span className="text-[12px] text-[var(--admin-muted)]">{enquiry.type === "wholesale" ? "Wholesale" : "Contact"}</span>
          </div>

          <section>
            <h3 className="text-[12.5px] font-semibold text-[var(--admin-text)]">Details</h3>
            <dl className="mt-3 space-y-2 text-[13px]">
              {enquiry.type === "wholesale" ? (
                <>
                  <DetailRow label="Business name" value={enquiry.businessName} />
                  <DetailRow label="Contact person" value={enquiry.contactPerson} />
                  <DetailRow label="Phone" value={enquiry.phone} copyable onCopy={() => copyValue(enquiry.phone, "Phone")} />
                  <DetailRow label="Email" value={enquiry.email} copyable onCopy={() => copyValue(enquiry.email, "Email")} />
                  <DetailRow label="City" value={enquiry.city} />
                  <DetailRow label="Expected quantity" value={enquiry.expectedQuantity} />
                </>
              ) : (
                <>
                  <DetailRow label="Name" value={enquiry.name} />
                  <DetailRow label="Email" value={enquiry.email} copyable onCopy={() => copyValue(enquiry.email, "Email")} />
                  {enquiry.phone && <DetailRow label="Phone" value={enquiry.phone} copyable onCopy={() => copyValue(enquiry.phone!, "Phone")} />}
                  <DetailRow label="Subject" value={enquiry.subject} />
                </>
              )}
              <DetailRow label="Received" value={formatDateTime(enquiry.createdAt)} />
            </dl>
            {copied && <p className="mt-2 text-[11px] text-[var(--admin-green)]">{copied} copied</p>}
          </section>

          <section>
            <h3 className="text-[12.5px] font-semibold text-[var(--admin-text)]">Message</h3>
            <p className="mt-2 whitespace-pre-wrap rounded-xl border border-[var(--admin-border)] bg-[var(--admin-table-header)] p-4 text-[13px] leading-[1.6] text-[var(--admin-text)]">
              {enquiry.message}
            </p>
          </section>

          <section>
            <h3 className="text-[12.5px] font-semibold text-[var(--admin-text)]">Actions</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              <a
                href={mailto}
                className="inline-flex h-9 items-center gap-1.5 rounded-[10px] bg-[var(--admin-green)] px-3.5 text-[12.5px] font-medium text-white transition-colors hover:bg-[#24552D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-green)]"
              >
                <FontAwesomeIcon icon={faEnvelope} aria-hidden="true" className="h-3.5 w-3.5" />
                Reply by email
              </a>
              {phone && (
                <a
                  href={`tel:${phone}`}
                  className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-card)] px-3.5 text-[12.5px] font-medium text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
                >
                  <FontAwesomeIcon icon={faPhone} aria-hidden="true" className="h-3.5 w-3.5" />
                  Call
                </a>
              )}
              {phone && (
                <a
                  href={`https://wa.me/${phone.replace(/\D/g, "")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-card)] px-3.5 text-[12.5px] font-medium text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
                >
                  <FontAwesomeIcon icon={faComment} aria-hidden="true" className="h-3.5 w-3.5" />
                  WhatsApp
                </a>
              )}
              <button
                type="button"
                onClick={() => copyValue(email, "Email")}
                className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-card)] px-3.5 text-[12.5px] font-medium text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
              >
                <FontAwesomeIcon icon={faCopy} aria-hidden="true" className="h-3.5 w-3.5" />
                Copy email
              </button>
              {phone && (
                <button
                  type="button"
                  onClick={() => copyValue(phone, "Phone")}
                  className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-card)] px-3.5 text-[12.5px] font-medium text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
                >
                  <FontAwesomeIcon icon={faCopy} aria-hidden="true" className="h-3.5 w-3.5" />
                  Copy phone
                </button>
              )}
            </div>
          </section>

          <section>
            <h3 className="text-[12.5px] font-semibold text-[var(--admin-text)]">Status</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {enquiry.status !== "Replied" && (
                <button
                  type="button"
                  disabled={statusSaving}
                  onClick={() => handleStatus("Replied")}
                  className="inline-flex h-9 items-center rounded-[10px] bg-[var(--admin-green)] px-3.5 text-[12.5px] font-medium text-white transition-colors hover:bg-[#24552D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-green)] disabled:opacity-60"
                >
                  Mark replied
                </button>
              )}
              {enquiry.status !== "Closed" && (
                <button
                  type="button"
                  disabled={statusSaving}
                  onClick={() => handleStatus("Closed")}
                  className="inline-flex h-9 items-center rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-card)] px-3.5 text-[12.5px] font-medium text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018] disabled:opacity-60"
                >
                  Close
                </button>
              )}
              {enquiry.status === "Closed" && (
                <button
                  type="button"
                  disabled={statusSaving}
                  onClick={() => handleStatus("New")}
                  className="inline-flex h-9 items-center rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-card)] px-3.5 text-[12.5px] font-medium text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018] disabled:opacity-60"
                >
                  Reopen
                </button>
              )}
            </div>
          </section>

          <section>
            <h3 className="text-[12.5px] font-semibold text-[var(--admin-text)]">Internal notes</h3>
            <p className="mt-1 text-[11.5px] text-[var(--admin-muted)]">Never shown to the customer.</p>
            <form onSubmit={handleAddNote} className="mt-3 space-y-2">
              <textarea
                value={noteText}
                onChange={(event) => setNoteText(event.target.value)}
                rows={3}
                className="admin-control w-full resize-none px-3 py-2 text-[13px]"
                placeholder="Add an internal note…"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={noteSaving || !noteText.trim()}
                  className="inline-flex h-9 items-center rounded-[10px] bg-[var(--admin-green)] px-3.5 text-[12.5px] font-medium text-white transition-colors hover:bg-[#24552D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-green)] disabled:opacity-60"
                >
                  {noteSaving ? "Saving…" : "Add note"}
                </button>
              </div>
            </form>
            <ul className="mt-4 space-y-2">
              {enquiry.notes.length === 0 && (
                <li className="text-[12.5px] text-[var(--admin-muted)]">No internal notes yet.</li>
              )}
              {enquiry.notes.map((note) => (
                <li key={note.id} className="rounded-lg border border-[var(--admin-border)] bg-[var(--admin-table-header)] p-3 text-[12.5px]">
                  <p className="text-[var(--admin-text)]">{note.text}</p>
                  <p className="mt-1 text-[11px] text-[var(--admin-muted)]">
                    {note.adminName} · {formatDateTime(note.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <button
              type="button"
              onClick={handleDelete}
              className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-card)] px-3.5 text-[12.5px] font-medium text-[#8A1E17] transition-colors hover:bg-[#FBEAE8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B3261E]"
            >
              <FontAwesomeIcon icon={faTrash} aria-hidden="true" className="h-3.5 w-3.5" />
              Delete enquiry
            </button>
          </section>
        </div>
      </aside>
    </div>
  );
}

function DetailRow({
  label,
  value,
  copyable,
  onCopy,
}: {
  label: string;
  value: string;
  copyable?: boolean;
  onCopy?: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-table-header)] px-3 py-2">
      <div className="min-w-0">
        <dt className="text-[11px] font-medium text-[var(--admin-muted)]">{label}</dt>
        <dd className="mt-0.5 truncate text-[var(--admin-text)]">{value}</dd>
      </div>
      {copyable && onCopy && (
        <button
          type="button"
          onClick={onCopy}
          aria-label={`Copy ${label}`}
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] border border-[var(--admin-border)] bg-[var(--admin-card)] text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
        >
          <FontAwesomeIcon icon={faCopy} aria-hidden="true" className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}
