"use client";


import { faGear } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import { useEffect, useState } from "react";
import { updateStoreSettings } from "@/lib/admin/settings/settings-service";
import type { StoreSettings, StoreSettingsInput } from "@/lib/admin/settings/types";
import { useToast } from "@/components/admin/orders/toast-provider";
import { cn } from "@/lib/utils";

function toInput(settings: StoreSettings): StoreSettingsInput {
  return {
    shippingCharge: String(settings.shippingCharge),
    freeShippingLimit: String(settings.freeShippingLimit),
    gstRate: String(settings.gstRate),
    pricesIncludeGst: settings.pricesIncludeGst,
    supportEmail: settings.supportEmail,
    supportPhone: settings.supportPhone,
  };
}

export function StoreShippingForm({ initial }: { initial: StoreSettings }) {
  const { toast } = useToast();
  const [input, setInput] = useState<StoreSettingsInput>(toInput(initial));
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const handler = (event: BeforeUnloadEvent) => {
      if (dirty) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  function update<K extends keyof StoreSettingsInput>(key: K, value: StoreSettingsInput[K]) {
    setInput((current) => ({ ...current, [key]: value }));
    setDirty(true);
    setErrors((current) => {
      if (!current[key as string]) return current;
      const next = { ...current };
      delete next[key as string];
      return next;
    });
  }

  function validate() {
    const nextErrors: Record<string, string> = {};
    const shipping = Number(input.shippingCharge);
    const freeLimit = Number(input.freeShippingLimit);
    const gst = Number(input.gstRate);
    if (!Number.isFinite(shipping) || shipping < 0) nextErrors.shippingCharge = "Must be 0 or more.";
    if (!Number.isFinite(freeLimit) || freeLimit < 0) nextErrors.freeShippingLimit = "Must be 0 or more.";
    if (!Number.isFinite(gst) || gst < 0 || gst > 100) nextErrors.gstRate = "Must be between 0 and 100.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.supportEmail.trim())) nextErrors.supportEmail = "Enter a valid email.";
    if (!/^\+91[0-9]{10}$/.test(input.supportPhone.trim())) nextErrors.supportPhone = "Enter a valid Indian phone number.";
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      await updateStoreSettings(input);
      setDirty(false);
      toast("Settings saved");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not save settings", "error");
    } finally {
      setSaving(false);
    }
  }

  const shipping = Number(input.shippingCharge) || 0;
  const freeLimit = Number(input.freeShippingLimit) || 0;
  const gst = Number(input.gstRate) || 0;
  const sampleSubtotal = 1000;
  const sampleShipping = sampleSubtotal >= freeLimit ? 0 : shipping;
  const sampleGst = input.pricesIncludeGst ? 0 : Math.round(sampleSubtotal * (gst / 100) * 100) / 100;
  const sampleTotal = sampleSubtotal + sampleShipping + sampleGst;

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <section className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-card)] p-5 shadow-[0_1px_2px_rgba(23,18,10,0.04)]">
        <h2 className="text-[15px] font-semibold text-[var(--admin-text)]">Shipping and tax</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <label className="block">
            <span className="mb-1.5 block text-[12.5px] font-medium text-[var(--admin-text)]">Shipping charge (₹)</span>
            <input
              type="number"
              min="0"
              step="0.01"
              value={input.shippingCharge}
              onChange={(event) => update("shippingCharge", event.target.value)}
              className={cn("admin-control h-10 w-full px-3 text-[13px]", errors.shippingCharge && "border-[#B3261E]")}
            />
            {errors.shippingCharge && <p className="mt-1 text-[12px] text-[#B3261E]">{errors.shippingCharge}</p>}
          </label>

          <label className="block">
            <span className="mb-1.5 block text-[12.5px] font-medium text-[var(--admin-text)]">Free-shipping limit (₹)</span>
            <input
              type="number"
              min="0"
              step="0.01"
              value={input.freeShippingLimit}
              onChange={(event) => update("freeShippingLimit", event.target.value)}
              className={cn("admin-control h-10 w-full px-3 text-[13px]", errors.freeShippingLimit && "border-[#B3261E]")}
            />
            {errors.freeShippingLimit && <p className="mt-1 text-[12px] text-[#B3261E]">{errors.freeShippingLimit}</p>}
          </label>

          <label className="block">
            <span className="mb-1.5 block text-[12.5px] font-medium text-[var(--admin-text)]">GST rate (%)</span>
            <input
              type="number"
              min="0"
              max="100"
              step="0.01"
              value={input.gstRate}
              onChange={(event) => update("gstRate", event.target.value)}
              className={cn("admin-control h-10 w-full px-3 text-[13px]", errors.gstRate && "border-[#B3261E]")}
            />
            {errors.gstRate && <p className="mt-1 text-[12px] text-[#B3261E]">{errors.gstRate}</p>}
          </label>
        </div>

        <label className="mt-4 inline-flex cursor-pointer select-none items-center gap-2.5 text-[13px] text-[var(--admin-text)]">
          <input
            type="checkbox"
            checked={input.pricesIncludeGst}
            onChange={(event) => update("pricesIncludeGst", event.target.checked)}
            className="admin-checkbox"
          />
          Prices include GST
        </label>
      </section>

      <section className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-card)] p-5 shadow-[0_1px_2px_rgba(23,18,10,0.04)]">
        <h2 className="text-[15px] font-semibold text-[var(--admin-text)]">Support contact</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-[12.5px] font-medium text-[var(--admin-text)]">Support email</span>
            <input
              type="email"
              value={input.supportEmail}
              onChange={(event) => update("supportEmail", event.target.value)}
              className={cn("admin-control h-10 w-full px-3 text-[13px]", errors.supportEmail && "border-[#B3261E]")}
            />
            {errors.supportEmail && <p className="mt-1 text-[12px] text-[#B3261E]">{errors.supportEmail}</p>}
          </label>
          <label className="block">
            <span className="mb-1.5 block text-[12.5px] font-medium text-[var(--admin-text)]">Support phone</span>
            <input
              value={input.supportPhone}
              onChange={(event) => update("supportPhone", event.target.value)}
              className={cn("admin-control h-10 w-full px-3 text-[13px]", errors.supportPhone && "border-[#B3261E]")}
              placeholder="+919876543210"
            />
            {errors.supportPhone && <p className="mt-1 text-[12px] text-[#B3261E]">{errors.supportPhone}</p>}
          </label>
        </div>
      </section>

      <section className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-card)] p-5 shadow-[0_1px_2px_rgba(23,18,10,0.04)]">
        <h2 className="text-[15px] font-semibold text-[var(--admin-text)]">Sample cart preview</h2>
        <p className="mt-1 text-[12.5px] text-[var(--admin-muted)]">Subtotal ₹1,000.00 with the current settings.</p>
        <div className="mt-4 max-w-sm space-y-2 text-[13px]">
          <div className="flex justify-between text-[var(--admin-text)]"><span>Subtotal</span><span>₹1,000.00</span></div>
          <div className="flex justify-between text-[var(--admin-text)]"><span>Shipping</span><span>{sampleShipping === 0 ? "Free" : `₹${sampleShipping.toFixed(2)}`}</span></div>
          <div className="flex justify-between text-[var(--admin-text)]"><span>GST</span><span>{input.pricesIncludeGst ? "Included in prices" : `₹${sampleGst.toFixed(2)}`}</span></div>
          <div className="flex justify-between border-t border-[var(--admin-border)] pt-2 text-[15px] font-semibold text-[var(--admin-text)]"><span>Total</span><span>₹{sampleTotal.toFixed(2)}</span></div>
        </div>
      </section>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={!dirty || saving}
          className="inline-flex h-10 items-center rounded-[10px] bg-[var(--admin-green)] px-5 text-[13px] font-medium text-white transition-colors hover:bg-[#24552D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-green)] disabled:opacity-60"
        >
          {saving ? "Saving…" : "Save changes"}
        </button>
      </div>
    </form>
  );
}
