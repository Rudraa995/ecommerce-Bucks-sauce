"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Copy,
  Printer,
  RotateCcw,
  Truck,
} from "lucide-react";
import { getOrder, refundOrder, updateOrderStatus } from "@/lib/admin/orders/orders-service";
import type { Order, OrderStatus } from "@/lib/admin/orders/types";
import { STORE_DETAILS } from "@/lib/admin/orders/mock-orders";
import { PaymentStatusBadge } from "@/components/admin/status-badge";
import { OrderStatusBadge } from "@/components/admin/orders/order-status-badge";
import { OrderTimeline } from "@/components/admin/orders/order-timeline";
import { useToast } from "@/components/admin/orders/toast-provider";
import { formatINR, formatDateTime } from "@/lib/admin/format";
import { cn } from "@/lib/utils";

const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  Placed: "Packed",
  Packed: "Shipped",
  Shipped: "Delivered",
};

function Skeleton() {
  return (
    <div className="space-y-6">
      <div className="h-8 w-48 animate-pulse rounded bg-[#F1EDE5]" />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="h-40 animate-pulse rounded-2xl bg-[#F1EDE5]" />
        <div className="h-40 animate-pulse rounded-2xl bg-[#F1EDE5]" />
      </div>
      <div className="h-64 animate-pulse rounded-2xl bg-[#F1EDE5]" />
    </div>
  );
}

export function OrderDetailView({ id }: { id: string }) {
  const router = useRouter();
  const { toast } = useToast();

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  const [shipOpen, setShipOpen] = useState(false);
  const [courier, setCourier] = useState("");
  const [tracking, setTracking] = useState("");
  const [shipSaving, setShipSaving] = useState(false);

  const [refundOpen, setRefundOpen] = useState(false);
  const [refundAmount, setRefundAmount] = useState("");
  const [refundReason, setRefundReason] = useState("");
  const [refundSaving, setRefundSaving] = useState(false);

  const [copied, setCopied] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    setNotFound(false);
    try {
      const result = await getOrder(id);
      if (!result) setNotFound(true);
      else setOrder(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load order.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function copyValue(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(label);
      window.setTimeout(() => setCopied(null), 1600);
      toast(`${label} copied`, "info");
    } catch {
      toast("Could not copy to clipboard", "error");
    }
  }

  async function handleAdvance() {
    if (!order) return;
    const next = NEXT_STATUS[order.orderStatus];
    if (!next) return;
    if (next === "Shipped") {
      setShipOpen(true);
      return;
    }
    try {
      const updated = await updateOrderStatus(order.id, next);
      setOrder(updated);
      toast(`Order moved to ${next}`);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not update status", "error");
    }
  }

  async function handleShipSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!order) return;
    setShipSaving(true);
    try {
      const updated = await updateOrderStatus(order.id, "Shipped", {
        courier,
        trackingNumber: tracking,
      });
      setOrder(updated);
      setShipOpen(false);
      setCourier("");
      setTracking("");
      toast("Order marked as shipped");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not ship order", "error");
    } finally {
      setShipSaving(false);
    }
  }

  async function handleCancel() {
    if (!order) return;
    if (!window.confirm(`Cancel order ${order.orderNumber}? This cannot be undone.`)) return;
    try {
      const updated = await updateOrderStatus(order.id, "Cancelled");
      setOrder(updated);
      toast("Order cancelled");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not cancel order", "error");
    }
  }

  async function handleRefund(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!order) return;
    const amount = Number(refundAmount);
    setRefundSaving(true);
    try {
      const updated = await refundOrder(order.id, amount, refundReason);
      setOrder(updated);
      setRefundOpen(false);
      setRefundAmount("");
      setRefundReason("");
      toast("Refund recorded");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not refund order", "error");
    } finally {
      setRefundSaving(false);
    }
  }

  if (loading) return <Skeleton />;

  if (notFound) {
    return (
      <div className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-dashed border-[#DCD5C8] bg-white px-6 py-14 text-center">
        <p className="text-[18px] font-semibold text-[#2A251E]">Order not found</p>
        <p className="mt-2 text-[13px] text-[#8A8378]">
          We couldn&apos;t find an order with that number.
        </p>
        <button
          type="button"
          onClick={() => router.push("/admin/orders")}
          className="mt-5 inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-[#E5DFD5] bg-white px-3.5 text-[12.5px] font-medium text-[#3E382F] transition-colors hover:bg-[#F6F3EE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
        >
          <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
          Back to orders
        </button>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="flex min-h-[260px] flex-col items-center justify-center rounded-2xl border border-[#ECE7DE] bg-white px-6 py-12 text-center">
        <p className="text-[14px] font-medium text-[#2A251E]">Could not load order</p>
        <p className="mt-1 text-[12.5px] text-[#8A8378]">{error ?? "Unknown error"}</p>
        <button
          type="button"
          onClick={load}
          className="mt-4 inline-flex h-9 items-center rounded-[10px] border border-[#E5DFD5] bg-white px-3.5 text-[12.5px] font-medium text-[#3E382F] transition-colors hover:bg-[#F6F3EE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
        >
          Retry
        </button>
      </div>
    );
  }

  const nextStatus = NEXT_STATUS[order.orderStatus];
  const canCancel = order.orderStatus === "Placed" || order.orderStatus === "Packed";
  const canRefund = order.paymentStatus === "Paid";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <button
            type="button"
            onClick={() => router.push("/admin/orders")}
            className="mb-2 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#8A5A00] transition-colors hover:text-[#5A3A00] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
          >
            <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
            Back to orders
          </button>
          <h1 className="text-[24px] font-semibold tracking-[-0.025em] text-[#1F1A14] sm:text-[27px]">
            {order.orderNumber}
          </h1>
          <p className="mt-1.5 text-[13.5px] text-[#7A7368]">
            Placed on {formatDateTime(order.createdAt)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 no-print">
          {nextStatus && (
            <button
              type="button"
              onClick={handleAdvance}
              className="inline-flex h-9 items-center gap-1.5 rounded-[10px] bg-[#2F6B3A] px-3.5 text-[12.5px] font-medium text-white transition-colors hover:bg-[#24552D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2F6B3A]"
            >
              <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5" />
              Move to {nextStatus}
            </button>
          )}
          {canCancel && (
            <button
              type="button"
              onClick={handleCancel}
              className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-[#E5DFD5] bg-white px-3.5 text-[12.5px] font-medium text-[#8A1E17] transition-colors hover:bg-[#FBEAE8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B3261E]"
            >
              Cancel order
            </button>
          )}
          {canRefund && (
            <button
              type="button"
              onClick={() => {
                setRefundAmount(String(order.total));
                setRefundOpen(true);
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-[#E5DFD5] bg-white px-3.5 text-[12.5px] font-medium text-[#3E382F] transition-colors hover:bg-[#F6F3EE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
            >
              <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
              Refund
            </button>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-[#E5DFD5] bg-white px-3.5 text-[12.5px] font-medium text-[#3E382F] transition-colors hover:bg-[#F6F3EE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
          >
            <Printer aria-hidden="true" className="h-3.5 w-3.5" />
            Print invoice
          </button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-[#E8E3DA] bg-white p-5 shadow-[0_1px_2px_rgba(23,18,10,0.04)]">
          <h2 className="text-[15px] font-semibold text-[#1F1A14]">Order status</h2>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <OrderStatusBadge status={order.orderStatus} />
            <PaymentStatusBadge status={order.paymentStatus} />
          </div>
          <div className="mt-5">
            <OrderTimeline order={order} />
          </div>
          {order.shipment && (
            <div className="mt-5 rounded-xl border border-[#ECE7DE] bg-[#FAF8F4] p-4 text-[13px]">
              <p className="flex items-center gap-2 font-medium text-[#2A251E]">
                <Truck aria-hidden="true" className="h-4 w-4 text-[#2F7D8C]" />
                Shipment details
              </p>
              <dl className="mt-2 grid grid-cols-1 gap-1.5 text-[12.5px] text-[#5B5348] sm:grid-cols-2">
                <div>
                  <dt className="text-[#8A8378]">Courier</dt>
                  <dd className="font-medium text-[#2A251E]">{order.shipment.courier}</dd>
                </div>
                <div>
                  <dt className="text-[#8A8378]">Tracking</dt>
                  <dd className="font-medium text-[#2A251E]">{order.shipment.trackingNumber}</dd>
                </div>
              </dl>
            </div>
          )}
          {order.refunds.length > 0 && (
            <div className="mt-5 rounded-xl border border-[#ECE7DE] bg-[#FAF8F4] p-4 text-[13px]">
              <p className="font-medium text-[#2A251E]">Refunds</p>
              <ul className="mt-2 space-y-2 text-[12.5px] text-[#5B5348]">
                {order.refunds.map((refund) => (
                  <li key={refund.id} className="flex items-start justify-between gap-3">
                    <span>
                      <span className="font-medium text-[#2A251E]">{formatINR(refund.amount)}</span>
                      <span className="ml-2 text-[#8A8378]">· {refund.reason}</span>
                    </span>
                    <span className="text-[11px] text-[#9A9286]">
                      {formatDateTime(refund.createdAt)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-[#E8E3DA] bg-white p-5 shadow-[0_1px_2px_rgba(23,18,10,0.04)]">
          <h2 className="text-[15px] font-semibold text-[#1F1A14]">Customer & delivery</h2>
          <dl className="mt-4 grid grid-cols-1 gap-3 text-[13px] sm:grid-cols-2">
            <div>
              <dt className="text-[11.5px] font-medium text-[#8A8378]">Name</dt>
              <dd className="mt-0.5 font-medium text-[#2A251E]">{order.customerName}</dd>
            </div>
            <div>
              <dt className="text-[11.5px] font-medium text-[#8A8378]">Phone</dt>
              <dd className="mt-0.5 font-medium text-[#2A251E]">{order.customerPhone}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-[11.5px] font-medium text-[#8A8378]">Email</dt>
              <dd className="mt-0.5 font-medium text-[#2A251E]">{order.customerEmail}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-[11.5px] font-medium text-[#8A8378]">Delivery address</dt>
              <dd className="mt-0.5 leading-[1.5] text-[#2A251E]">
                {order.address.line1}
                {order.address.line2 ? `, ${order.address.line2}` : ""}
                <br />
                {order.address.city}, {order.address.state} {order.address.pincode}
                <br />
                {order.address.country}
              </dd>
            </div>
          </dl>

          <div className="mt-5 border-t border-[#F0ECE4] pt-4">
            <h3 className="text-[12.5px] font-semibold text-[#2A251E]">Razorpay details</h3>
            <div className="mt-3 space-y-2">
              {[
                { label: "Razorpay order ID", value: order.razorpayOrderId },
                { label: "Razorpay payment ID", value: order.razorpayPaymentId },
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between gap-3 rounded-lg border border-[#ECE7DE] bg-[#FAF8F4] px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-[#8A8378]">{row.label}</p>
                    <p className="mt-0.5 truncate font-mono text-[12px] text-[#2A251E]">
                      {row.value ?? "—"}
                    </p>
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
              {copied && (
                <p className="text-[11px] text-[#2F6B3A]">{copied} copied</p>
              )}
            </div>
          </div>
        </section>
      </div>

      <section className="rounded-2xl border border-[#E8E3DA] bg-white p-5 shadow-[0_1px_2px_rgba(23,18,10,0.04)]">
        <h2 className="text-[15px] font-semibold text-[#1F1A14]">Items</h2>
        <div className="mt-4 overflow-x-auto rounded-xl border border-[#ECE7DE]">
          <table className="w-full min-w-[620px] border-collapse text-left">
            <thead className="bg-[#FAF8F4]">
              <tr className="text-[10.5px] font-semibold uppercase tracking-[0.09em] text-[#8A8378]">
                <th scope="col" className="px-4 py-3">Product</th>
                <th scope="col" className="px-4 py-3 text-center">Qty</th>
                <th scope="col" className="px-4 py-3 text-right">Price</th>
                <th scope="col" className="px-4 py-3 text-right">Discount</th>
                <th scope="col" className="px-4 py-3 text-right">Line total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2EEE6]">
              {order.items.map((item) => (
                <tr key={item.id} className="text-[13px] text-[#3E382F]">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-[8px] border border-[#EFEAE1] bg-[#F7F2E8] p-1">
                        <img
                          src={item.image}
                          alt={item.name}
                          className="h-full w-full object-contain"
                        />
                      </span>
                      <span className="font-medium text-[#2A251E]">{item.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-center tabular-nums">{item.quantity}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatINR(item.unitPrice)}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-[#8A8378]">
                    {item.discount > 0 ? `−${formatINR(item.discount)}` : "—"}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums text-[#2A251E]">
                    {formatINR(item.lineTotal)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-4 ml-auto w-full max-w-[320px] space-y-2 text-[13px]">
          <div className="flex justify-between text-[#5B5348]">
            <span>Subtotal</span>
            <span className="tabular-nums">{formatINR(order.subtotal)}</span>
          </div>
          <div className="flex justify-between text-[#5B5348]">
            <span>Discount</span>
            <span className="tabular-nums">−{formatINR(order.discount)}</span>
          </div>
          <div className="flex justify-between text-[#5B5348]">
            <span>Shipping</span>
            <span className="tabular-nums">{formatINR(order.shipping)}</span>
          </div>
          <div className="flex justify-between border-t border-[#E7E2D8] pt-2 text-[15px] font-semibold text-[#1F1A14]">
            <span>Total</span>
            <span className="tabular-nums">{formatINR(order.total)}</span>
          </div>
        </div>
      </section>

      {/* Printable invoice */}
      <section className="print-invoice rounded-2xl border border-[#E8E3DA] bg-white p-6 shadow-[0_1px_2px_rgba(23,18,10,0.04)]">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E7E2D8] pb-4">
          <div>
            <p className="text-[18px] font-semibold text-[#1F1A14]">{STORE_DETAILS.name}</p>
            <p className="mt-1 text-[12px] text-[#7A7368]">{STORE_DETAILS.tagline}</p>
            <p className="mt-1 text-[12px] leading-[1.5] text-[#5B5348]">{STORE_DETAILS.address}</p>
            <p className="text-[12px] text-[#5B5348]">
              {STORE_DETAILS.phone} · {STORE_DETAILS.email}
            </p>
            <p className="text-[11px] text-[#8A8378]">GSTIN: {STORE_DETAILS.gstin}</p>
          </div>
          <div className="text-right">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8A8378]">
              Tax invoice
            </p>
            <p className="mt-1 text-[15px] font-semibold text-[#1F1A14]">{order.orderNumber}</p>
            <p className="mt-1 text-[12px] text-[#5B5348]">{formatDateTime(order.createdAt)}</p>
          </div>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8A8378]">
              Bill to
            </p>
            <p className="mt-1 text-[13px] font-medium text-[#2A251E]">{order.customerName}</p>
            <p className="text-[12px] leading-[1.5] text-[#5B5348]">
              {order.address.line1}
              {order.address.line2 ? `, ${order.address.line2}` : ""}
              <br />
              {order.address.city}, {order.address.state} {order.address.pincode}
              <br />
              {order.address.country}
              <br />
              {order.customerPhone} · {order.customerEmail}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8A8378]">
              Payment
            </p>
            <p className="mt-1 text-[13px] text-[#2A251E]">{order.paymentStatus}</p>
            <p className="text-[12px] text-[#5B5348]">{order.paymentStatus === "Paid" ? "Paid online" : order.paymentStatus}</p>
            {order.razorpayPaymentId && (
              <p className="mt-1 font-mono text-[11px] text-[#8A8378]">{order.razorpayPaymentId}</p>
            )}
          </div>
        </div>

        <table className="mt-5 w-full border-collapse text-left text-[12.5px]">
          <thead>
            <tr className="border-b border-[#E7E2D8] text-[10.5px] font-semibold uppercase tracking-[0.09em] text-[#8A8378]">
              <th scope="col" className="py-2">Item</th>
              <th scope="col" className="py-2 text-center">Qty</th>
              <th scope="col" className="py-2 text-right">Price</th>
              <th scope="col" className="py-2 text-right">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F2EEE6]">
            {order.items.map((item) => (
              <tr key={item.id}>
                <td className="py-2 text-[#2A251E]">{item.name}</td>
                <td className="py-2 text-center tabular-nums">{item.quantity}</td>
                <td className="py-2 text-right tabular-nums">{formatINR(item.unitPrice)}</td>
                <td className="py-2 text-right tabular-nums font-medium">{formatINR(item.lineTotal)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-4 ml-auto w-full max-w-[260px] space-y-1.5 text-[12.5px]">
          <div className="flex justify-between text-[#5B5348]">
            <span>Subtotal</span>
            <span className="tabular-nums">{formatINR(order.subtotal)}</span>
          </div>
          <div className="flex justify-between text-[#5B5348]">
            <span>Discount</span>
            <span className="tabular-nums">−{formatINR(order.discount)}</span>
          </div>
          <div className="flex justify-between text-[#5B5348]">
            <span>Shipping</span>
            <span className="tabular-nums">{formatINR(order.shipping)}</span>
          </div>
          <div className="flex justify-between border-t border-[#E7E2D8] pt-2 text-[14px] font-semibold text-[#1F1A14]">
            <span>Total</span>
            <span className="tabular-nums">{formatINR(order.total)}</span>
          </div>
        </div>

        <p className="mt-6 text-center text-[11px] text-[#9A9286]">
          Thank you for shopping with {STORE_DETAILS.name}. This is a computer-generated invoice.
        </p>
      </section>

      {/* Ship modal */}
      {shipOpen && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#E7E2D8] bg-white p-6 shadow-[0_24px_64px_rgba(35,27,15,0.22)]">
            <h2 className="text-[16px] font-semibold text-[#1F1A14]">Ship order</h2>
            <p className="mt-1 text-[12.5px] text-[#7A7368]">
              Enter courier and tracking details to move this order to Shipped.
            </p>
            <form onSubmit={handleShipSubmit} className="mt-4 space-y-3">
              <label className="block">
                <span className="mb-1.5 block text-[12.5px] font-medium text-[#5B5348]">Courier name</span>
                <input
                  value={courier}
                  onChange={(event) => setCourier(event.target.value)}
                  required
                  className="admin-control h-10 w-full px-3 text-[13px]"
                  placeholder="e.g. Delhivery"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-[12.5px] font-medium text-[#5B5348]">Tracking number</span>
                <input
                  value={tracking}
                  onChange={(event) => setTracking(event.target.value)}
                  required
                  className="admin-control h-10 w-full px-3 text-[13px]"
                  placeholder="e.g. DLV123456789"
                />
              </label>
              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShipOpen(false)}
                  className="inline-flex h-9 items-center rounded-[10px] border border-[#E5DFD5] bg-white px-3.5 text-[12.5px] font-medium text-[#3E382F] transition-colors hover:bg-[#F6F3EE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={shipSaving}
                  className="inline-flex h-9 items-center rounded-[10px] bg-[#2F6B3A] px-3.5 text-[12.5px] font-medium text-white transition-colors hover:bg-[#24552D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2F6B3A] disabled:opacity-60"
                >
                  {shipSaving ? "Saving…" : "Mark shipped"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Refund modal */}
      {refundOpen && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#E7E2D8] bg-white p-6 shadow-[0_24px_64px_rgba(35,27,15,0.22)]">
            <h2 className="text-[16px] font-semibold text-[#1F1A14]">Refund order</h2>
            <p className="mt-1 text-[12.5px] text-[#7A7368]">
              Refund amount cannot exceed {formatINR(order.total)}.
            </p>
            <form onSubmit={handleRefund} className="mt-4 space-y-3">
              <label className="block">
                <span className="mb-1.5 block text-[12.5px] font-medium text-[#5B5348]">Amount (₹)</span>
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  max={order.total}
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
                  placeholder="Why is this order being refunded?"
                />
              </label>
              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRefundOpen(false)}
                  className="inline-flex h-9 items-center rounded-[10px] border border-[#E5DFD5] bg-white px-3.5 text-[12.5px] font-medium text-[#3E382F] transition-colors hover:bg-[#F6F3EE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={refundSaving}
                  className="inline-flex h-9 items-center rounded-[10px] bg-[#B3261E] px-3.5 text-[12.5px] font-medium text-white transition-colors hover:bg-[#8A1E17] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B3261E] disabled:opacity-60"
                >
                  {refundSaving ? "Processing…" : "Confirm refund"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// Keep Next.js param handling simple for the route wrapper.
export function OrderDetailPageWrapper() {
  const params = useParams();
  const id = typeof params?.id === "string" ? params.id : Array.isArray(params?.id) ? params.id[0] : "";
  return <OrderDetailView id={id} />;
}
