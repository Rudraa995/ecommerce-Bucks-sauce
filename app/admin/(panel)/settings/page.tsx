"use client";


import { faGear, faStore } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import { useEffect, useState } from "react";
import { getStoreSettings, getAdminUsers, getRoles } from "@/lib/admin/settings/settings-service";
import type { AdminUser, RolePermission, StoreSettings } from "@/lib/admin/settings/types";
import { StoreShippingForm } from "@/components/admin/settings/store-shipping-form";
import { AdminUsersTable } from "@/components/admin/settings/admin-users-table";
import { RolesTable } from "@/components/admin/settings/roles-table";
import { useToast } from "@/components/admin/orders/toast-provider";

type Tab = "store" | "users" | "roles";

export default function SettingsPage() {
  const { toast } = useToast();
  const [tab, setTab] = useState<Tab>("store");
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [roles, setRoles] = useState<RolePermission[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    Promise.all([getStoreSettings(), getAdminUsers(), getRoles()])
      .then(([store, adminUsers, rolePermissions]) => {
        if (!active) return;
        setSettings(store);
        setUsers(adminUsers);
        setRoles(rolePermissions);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Could not load settings.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  async function reload() {
    setReloadKey((value) => value + 1);
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-48 animate-pulse rounded bg-[var(--admin-row-hover)]" />
        <div className="h-64 animate-pulse rounded-2xl bg-[var(--admin-row-hover)]" />
      </div>
    );
  }

  if (error || !settings) {
    return (
      <div className="flex min-h-[260px] flex-col items-center justify-center rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-card)] px-6 py-12 text-center">
        <p className="text-[14px] font-medium text-[var(--admin-text)]">Could not load settings</p>
        <p className="mt-1 text-[12.5px] text-[var(--admin-muted)]">{error ?? "Unknown error"}</p>
        <button
          type="button"
          onClick={reload}
          className="mt-4 inline-flex h-9 items-center rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-card)] px-3.5 text-[12.5px] font-medium text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[24px] font-semibold tracking-[-0.025em] text-[var(--admin-text)] sm:text-[27px]">
          Settings
        </h1>
        <p className="mt-1.5 text-[13.5px] leading-[1.55] text-[var(--admin-muted)]">
          Store, shipping, users and permissions.
        </p>
      </div>

      <div className="flex gap-2 border-b border-[var(--admin-border)]">
        {[
          { key: "store", label: "Store & shipping" },
          { key: "users", label: "Admin users" },
          { key: "roles", label: "Roles" },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key as Tab)}
            className={`px-4 py-2 text-[13px] font-medium transition-colors ${
              tab === item.key ? "border-b-2 border-[var(--admin-green)] text-[var(--admin-green)]" : "text-[var(--admin-muted)] hover:text-[var(--admin-text)]"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "store" && <StoreShippingForm initial={settings} />}
      {tab === "users" && <AdminUsersTable users={users} onChanged={reload} />}
      {tab === "roles" && <RolesTable roles={roles} />}
    </div>
  );
}
