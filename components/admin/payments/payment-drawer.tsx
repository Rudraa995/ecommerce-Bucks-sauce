"use client";

import { useEffect, useState } from "react";
import { Copy, X } from "lucide-react";
import { refundPayment } from "@/lib/admin/payments/payments-service";
import type { Payment } from "@/lib/admin/payments/types";
import { useToast } from "@/components/admin/orders/toast-provider";
import { formatINR, formatDateTime } from "@/lib/admin/format";
import { cn } from "@/lib/utils";

export function PaymentStatusBadge({ status }: { status: Payment["status"] }) {
  const styles: Record<Payment["status"], string> = {
    Captured: "bg-[#E9F3EA] text-[#23572D]",
    Pending: "bg-[#FDF3DC] text-[#7A5000]",
    Failed: "bg-[#FBEAE8] text-[#8A1E17]",
    Refunded: "bg-[#EFEDE8] text-[#564E43]",
    PartiallyRefunded: "bg-[#FDF3DC] text-[#7A5000]",
  };
  const label = status === "Captured" ? "Successful" : status === "PartiallyRefunded" ? "Partially refunded" : status;
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-[3px] text-[11.5px] font-medium", styles[status])}>
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />
      {label}
    </span>
  );
}

export function PaymentDrawer({
  payment,
  onClose,
  onRefunded,
}: {
  payment: Payment;
  onClose: () => void;
  onRefunded: (payment: Payment) => void;
}) {
  const { toast } = useToast();
  const [copied, setCopied] = useState<string | null>(null);
  const [refundOpen, setRefundOpen] = useState(false);
  const [refundAmount, setRefundAmount] = useState("");
  const [refundReason, setRefundReason] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  const alreadyRefunded = payment.refunds.reduce((sum, refund) => sum + refund.amount, 0);
  const remaining = Math.round((payment.amount - alreadyRefunded) * 100) / 100;
  const canRefund = payment.status === "Captured" || payment.status === "PartiallyRefunded";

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

  async function handleRefund(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    try {
      const updated = await refundPayment(payment.id, Number(refundAmount), refundReason);
      onRefunded(updated);
      setRefundOpen(false);
      setRefundAmount("");
      setRefundReason("");
      toast("Refund recorded");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not refund payment", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[90]">
      <button
        type="button"
        aria-label="Close payment details"
        onClick={onClose}
        className="absolute inset-0 bg-black/45"
      />
      <aside className="absolute right-0 top-0 h-full w-full max-w-[480px] overflow-y-auto border-l border-[#E7E2D8] bg-white shadow-[0_24px_64px_rgba(35,27,15,0.22)]">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#EFEBE2] bg-white px-5 py-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8A8378]">Payment details</p>
            <p className="mt-0.5 font-mono text-[13px] font-semibold text-[#2A251E]">{payment.paymentId}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[#E5DFD5] bg-white text-[#4A4339] transition-colors hover:bg-[#F6F3EE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-6 p-5">
          <div className="flex flex-wrap items-center gap-2">
            <PaymentStatusBadge status={payment.status} />
            <span className="text-[12px] text-[#7A7368]">{payment.method}</span>
          </div>

          <section>
            <h3 className="text-[12.5px] font-semibold text-[#2A251E]">Payment IDs</h3>
            <div className="mt-3 space-y-2">
              {[
                { label: "Payment ID", value: payment.paymentId },
                { label: "Razorpay order ID", value: payment.razorpayOrderId },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between gap-3 rounded-lg border border-[#ECE7DE] bg-[#FAF8F4] px-3 py-2">
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-[#8A8378]">{row.label}</p>
                    <p className="mt-0.5 truncate font-mono text-[12px] text-[#2A251E]">{row.value ?? "—"}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => row.value && copyValue(row.value, row.label)}
                    disabled={!row.value}
                    aria-label={`Copy ${row.label}`}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] border border-[#E5DFD5] bg-white text-[#4A4339] transition-colors hover:bg-[#F6F3EE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Copy aria-hidden="true" className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
              {copied && <p className="text-[11px] text-[#2F6B3A]">{copied} copied</p>}
            </div>
          </section>

          <section>
            <h3 className="text-[12.5px] font-semibold text-[#2A251E]">Amount breakdown</h3>
            <dl className="mt-3 space-y-2 text-[13px]">
              <div className="flex justify-between text-[#5B5348]"><span>Amount</span><span className="tabular-nums font-medium text-[#2A251E]">{formatINR(payment.amount)}</span></div>
              <div className="flex justify-between text-[#5B5348]"><span>Gateway fee</span><span className="tabular-nums">−{formatINR(payment.gatewayFee)}</span></div>
              <div className="flex justify-between text-[#5B5348]"><span>GST on fee</span><span className="tabular-nums">−{formatINR(payment.gstOnFee)}</span></div>
              <div className="flex justify-between border-t border-[#E7E2D8] pt-2 text-[14px] font-semibold text-[#1F1A14]"><span>Net amount</span><span className="tabular-nums">{formatINR(payment.netAmount)}</span></div>
            </dl>
          </section>

          <section>
            <h3 className="text-[12.5px] font-semibold text-[#2A251E]">Method details</h3>
            <div className="mt-3 rounded-xl border border-[#ECE7DE] bg-[#FAF8F4] p-4 text-[13px]">
              {payment.method === "UPI" && <p className="text-[#2A251E]">UPI ID: <span className="font-medium">{payment.upiId}</span></p>}
              {payment.method === "Card" && <p className="text-[#2A251E]">{payment.cardNetwork} ending in <span className="font-mono font-medium">{payment.cardLast4}</span></p>}
              {payment.method === "Netbanking" && <p className="text-[#2A251E]">Bank: <span className="font-medium">{payment.bankName}</span></p>}
              {payment.method === "Wallet" && <p className="text-[#2A251E]">Wallet: <span className="font-medium">{payment.walletName}</span></p>}
            </div>
          </section>

          <section>
            <h3 className="text-[12.5px] font-semibold text-[#2A251E]">Customer</h3>
            <div className="mt-3 space-y-1 text-[13px] text-[#5B5348]">
              <p className="font-medium text-[#2A251E]">{payment.customerName}</p>
              <p>{payment.customerEmail}</p>
              <p>{payment.customerPhone}</p>
              <a href={`/admin/orders/${payment.orderId}`} className="mt-2 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#8A5A00] hover:text-[#5A3A00]">
                View order {payment.orderNumber}
              </a>
            </div>
          </section>

          {payment.failureReason && (
            <section>
              <h3 className="text-[12.5px] font-semibold text-[#B3261E]">Failure reason</h3>
              <p className="mt-2 rounded-xl border border-[#F1C9C5] bg-[#FBEAE8] p-3 text-[12.5px] text-[#8A1E17]">{payment.failureReason}</p>
            </section>
          )}

          {payment.refunds.length > 0 && (
            <section>
              <h3 className="text-[12.5px] font-semibold text-[#2A251E]">Refund history</h3>
              <ul className="mt-3 space-y-2 text-[12.5px] text-[#5B5348]">
                {payment.refunds.map((refund) => (
                  <li key={refund.id} className="rounded-lg border border-[#ECE7DE] bg-[#FAF8F4] p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-[#2A251E]">{formatINR(refund.amount)}</span>
                      <span className="text-[11px] text-[#9A9286]">{formatDateTime(refund.createdAt)}</span>
                    </div>
                    <p className="mt-1 text-[#7A7368]">{refund.reason}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section>
            <h3 className="text-[12.5px] font-semibold text-[#2A251E]">Timeline</h3>
            <ol className="mt-3 space-y-3">
              {payment.timeline.map((entry, index) => (
                <li key={`${entry.status}-${index}`} className="flex items-start gap-3">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#2F6B3A]" />
                  <div>
                    <p className="text-[13px] font-medium text-[#2A251E]">{entry.status}</p>
                    <p className="text-[11px] text-[#9A9286]">{formatDateTime(entry.at)}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          {canRefund && (
            <section className="rounded-2xl border border-[#E8E3DA] bg-[#FAF8F4] p-4">
              {!refundOpen ? (
                <button
                  type="button"
                  onClick={() => {
                    setRefundAmount(String(remaining));
                    setRefundOpen(true);
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-[10px] bg-[#B3261E] px-3.5 text-[12.5px] font-medium text-white transition-colors hover:bg-[#8A1E17] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B3261E]"
                >
                  Refund payment
                </button>
              ) : (
                <form onSubmit={handleRefund} className="space-y-3">
                  <p className="text-[12.5px] text-[#7A7368]">
                    Remaining balance: {formatINR(remaining)}
                  </p>
                  <label className="block">
                    <span className="mb-1.5 block text-[12.5px] font-medium text-[#5B5348]">Amount (₹)</span>
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      max={remaining}
                      value={refundAmount}
                      onChange={(event) => setRefundAmount(event.target.value)}
                      required
                      className="admin-control h-10 w-full px-3 text-[13px]"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-[12.5px] font-medium text-[#5B5348]">Reason</span>
                    <textarea
                      value={refundReason}
                      onChange={(event) => setRefundReason(event.target.value)}
                      required
                      rows={3}
                      className="admin-control w-full resize-none px-3 py-2 text-[13px]"
                      placeholder="Why is this payment being refunded?"
                    />
                  </label>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setRefundOpen(false)}
                      className="inline-flex h-9 items-center rounded-[10px] border border-[#E5DFD5] bg-white px-3.5 text-[12.5px] font-medium text-[#3E382F] transition-colors hover:bg-[#F6F3EE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={saving}
                      className="inline-flex h-9 items-center rounded-[10px] bg-[#B3261E] px-3.5 text-[12.5px] font-medium text-white transition-colors hover:bg-[#8A1E17] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B3261E] disabled:opacity-60"
                    >
                      {saving ? "Processing…" : "Confirm refund"}
                    </button>
                  </div>
                </form>
              )}
            </section>
          )}
        </div>
      </aside>
    </div>
  );
}
