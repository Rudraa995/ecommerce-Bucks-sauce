"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Copy, Mail, Phone, User } from "lucide-react";
import { getCustomer, getCustomerOrders } from "@/lib/admin/customers/customers-service";
import type { Customer } from "@/lib/admin/customers/types";
import { PaymentStatusBadge } from "@/components/admin/status-badge";
import { OrderStatusBadge } from "@/components/admin/orders/order-status-badge";
import { formatINR, formatDateTime } from "@/lib/admin/format";
import { cn } from "@/lib/utils";

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("");
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-[#E8E3DA] bg-white p-4 shadow-[0_1px_2px_rgba(23,18,10,0.04)]">
      <p className="text-[11.5px] font-medium text-[#8A8378]">{label}</p>
      <p className="mt-2 text-[22px] font-semibold leading-none tracking-[-0.02em] text-[#1F1A14]">{value}</p>
    </div>
  );
}

export function CustomerDetailView({ id }: { id: string }) {
  const router = useRouter();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [summary, setSummary] = useState<Awaited<ReturnType<typeof getCustomer>> | null>(null);
  const [orders, setOrders] = useState<Awaited<ReturnType<typeof getCustomerOrders>>>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);
    setError(null);
    getCustomer(id)
      .then(async (result) => {
        if (!active) return;
        if (!result) {
          setNotFound(true);
          return;
        }
        setCustomer(result.customer);
        setSummary(result);
        const customerOrders = await getCustomerOrders(result.customer);
        if (active) setOrders(customerOrders);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Could not load customer.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  async function copyValue(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(label);
      window.setTimeout(() => setCopied(null), 1600);
    } catch {
      // ignore
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-48 animate-pulse rounded bg-[#F1EDE5]" />
        <div className="grid gap-4 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="h-24 animate-pulse rounded-2xl bg-[#F1EDE5]" />
          ))}
        </div>
        <div className="h-64 animate-pulse rounded-2xl bg-[#F1EDE5]" />
      </div>
    );
  }

  if (notFound || !customer || !summary) {
    return (
      <div className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-dashed border-[#DCD5C8] bg-white px-6 py-14 text-center">
        <p className="text-[18px] font-semibold text-[#2A251E]">Customer not found</p>
        <p className="mt-2 text-[13px] text-[#8A8378]">We couldn&apos;t find a customer with that ID.</p>
        <button
          type="button"
          onClick={() => router.push("/admin/customers")}
          className="mt-5 inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-[#E5DFD5] bg-white px-3.5 text-[12.5px] font-medium text-[#3E382F] transition-colors hover:bg-[#F6F3EE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
        >
          <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
          Back to customers
        </button>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-[260px] flex-col items-center justify-center rounded-2xl border border-[#ECE7DE] bg-white px-6 py-12 text-center">
        <p className="text-[14px] font-medium text-[#2A251E]">Could not load customer</p>
        <p className="mt-1 text-[12.5px] text-[#8A8378]">{error}</p>
      </div>
    );
  }

  const { summary: customerSummary } = summary;

  return (
    <div className="space-y-6">
      <div>
        <button
          type="button"
          onClick={() => router.push("/admin/customers")}
          className="mb-2 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#8A5A00] transition-colors hover:text-[#5A3A00] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
        >
          <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
          Back to customers
        </button>
        <h1 className="text-[24px] font-semibold tracking-[-0.025em] text-[#1F1A14] sm:text-[27px]">
          {customer.name}
        </h1>
        <p className="mt-1.5 text-[13.5px] text-[#7A7368]">
          Customer since{" "}
          {new Date(customer.joinDate).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "long",
            year: "numeric",
            timeZone: "Asia/Kolkata",
          })}
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[0.9fr_1.1fr]">
        <section className="rounded-2xl border border-[#E8E3DA] bg-white p-5 shadow-[0_1px_2px_rgba(23,18,10,0.04)]">
          <div className="flex items-center gap-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#1D1811] text-[16px] font-semibold text-[#F5E4C7] ring-2 ring-[#E3A018]/50">
              {initials(customer.name)}
            </span>
            <div className="min-w-0">
              <p className="text-[16px] font-semibold text-[#1F1A14]">{customer.name}</p>
              <p className="mt-0.5 text-[12.5px] text-[#7A7368]">Customer profile</p>
            </div>
          </div>

          <dl className="mt-5 space-y-3 text-[13px]">
            <div className="flex items-center justify-between gap-3 rounded-lg border border-[#ECE7DE] bg-[#FAF8F4] px-3 py-2">
              <div className="min-w-0">
                <dt className="text-[11px] font-medium text-[#8A8378]">Email</dt>
                <dd className="mt-0.5 truncate font-medium text-[#2A251E]">{customer.email}</dd>
              </div>
              <button
                type="button"
                onClick={() => copyValue(customer.email, "Email")}
                aria-label="Copy email"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] border border-[#E5DFD5] bg-white text-[#4A4339] transition-colors hover:bg-[#F6F3EE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
              >
                <Mail aria-hidden="true" className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="flex items-center justify-between gap-3 rounded-lg border border-[#ECE7DE] bg-[#FAF8F4] px-3 py-2">
              <div className="min-w-0">
                <dt className="text-[11px] font-medium text-[#8A8378]">Phone</dt>
                <dd className="mt-0.5 truncate font-medium text-[#2A251E]">{customer.phone}</dd>
              </div>
              <button
                type="button"
                onClick={() => copyValue(customer.phone, "Phone")}
                aria-label="Copy phone"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] border border-[#E5DFD5] bg-white text-[#4A4339] transition-colors hover:bg-[#F6F3EE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
              >
                <Phone aria-hidden="true" className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="rounded-lg border border-[#ECE7DE] bg-[#FAF8F4] px-3 py-2">
              <dt className="text-[11px] font-medium text-[#8A8378]">Join date</dt>
              <dd className="mt-0.5 font-medium text-[#2A251E]">
                {new Date(customer.joinDate).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                  timeZone: "Asia/Kolkata",
                })}
              </dd>
            </div>
          </dl>
          {copied && <p className="mt-3 text-[11px] text-[#2F6B3A]">{copied} copied</p>}
        </section>

        <section className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <StatCard label="Total orders" value={String(customerSummary.orderCount)} />
            <StatCard label="Total spent" value={formatINR(customerSummary.totalSpent)} />
            <StatCard label="Avg. order value" value={formatINR(customerSummary.averageOrderValue)} />
            <StatCard
              label="Last order"
              value={
                customerSummary.lastOrderDate
                  ? new Date(customerSummary.lastOrderDate).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                      timeZone: "Asia/Kolkata",
                    })
                  : "—"
              }
            />
          </div>

          <div className="rounded-2xl border border-[#E8E3DA] bg-white p-5 shadow-[0_1px_2px_rgba(23,18,10,0.04)]">
            <h2 className="text-[15px] font-semibold text-[#1F1A14]">Saved addresses</h2>
            <div className="mt-4 space-y-3">
              {customer.addresses.map((address) => (
                <div
                  key={address.id}
                  className="rounded-xl border border-[#ECE7DE] bg-[#FAF8F4] p-4 text-[13px]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-medium text-[#2A251E]">
                      {address.line1}
                      {address.line2 ? `, ${address.line2}` : ""}
                    </p>
                    {address.isDefault && (
                      <span className="rounded-full bg-[#E9F3EA] px-2.5 py-[3px] text-[10.5px] font-semibold text-[#23572D]">
                        Default
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-[12.5px] text-[#5B5348]">
                    {address.city}, {address.state} {address.pincode}
                  </p>
                  <p className="text-[12.5px] text-[#5B5348]">{address.country}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      <section className="rounded-2xl border border-[#E8E3DA] bg-white p-5 shadow-[0_1px_2px_rgba(23,18,10,0.04)]">
        <h2 className="text-[15px] font-semibold text-[#1F1A14]">Order history</h2>
        {orders.length === 0 ? (
          <p className="mt-4 text-[13px] text-[#8A8378]">This customer has no orders yet.</p>
        ) : (
          <div className="mt-4 overflow-x-auto rounded-xl border border-[#ECE7DE]">
            <table className="w-full min-w-[620px] border-collapse text-left">
              <thead className="bg-[#FAF8F4]">
                <tr className="text-[10.5px] font-semibold uppercase tracking-[0.09em] text-[#8A8378]">
                  <th scope="col" className="px-4 py-3">Order number</th>
                  <th scope="col" className="px-4 py-3">Date</th>
                  <th scope="col" className="px-4 py-3 text-right">Total</th>
                  <th scope="col" className="px-4 py-3">Payment</th>
                  <th scope="col" className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2EEE6]">
                {orders.map((order) => (
                  <tr key={order.id} className="text-[13px] text-[#3E382F] transition-colors hover:bg-[#FCFBF8]">
                    <td className="px-4 py-3">
                      <a
                        href={`/admin/orders/${order.id}`}
                        className="font-semibold text-[#2A251E] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
                      >
                        {order.orderNumber}
                      </a>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-[12.5px] text-[#5B5348]">
                      {formatDateTime(order.createdAt)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums text-[#2A251E]">
                      {formatINR(order.total)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <PaymentStatusBadge status={order.paymentStatus} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <OrderStatusBadge status={order.orderStatus} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
