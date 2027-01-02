"use client";


import { faPlus, faTrash, faUser, faUserXmark } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import { useState } from "react";
import { inviteAdminUser, updateAdminUserRole, deactivateAdminUser, removeAdminUser } from "@/lib/admin/settings/settings-service";
import type { AdminRole, AdminUser } from "@/lib/admin/settings/types";
import { useToast } from "@/components/admin/orders/toast-provider";
import { cn } from "@/lib/utils";

const ROLES: AdminRole[] = ["Owner", "Manager", "Staff"];

function formatLogin(value: string | null) {
  if (!value) return "Never";
  return new Date(value).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
}

export function AdminUsersTable({
  users,
  onChanged,
}: {
  users: AdminUser[];
  onChanged: () => void;
}) {
  const { toast } = useToast();
  const [inviteOpen, setInviteOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<AdminRole>("Staff");
  const [saving, setSaving] = useState(false);

  async function handleInvite(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    try {
      await inviteAdminUser({ name, email, role });
      toast("User invited");
      setInviteOpen(false);
      setName("");
      setEmail("");
      setRole("Staff");
      onChanged();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not invite user", "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleRoleChange(user: AdminUser, nextRole: AdminRole) {
    try {
      await updateAdminUserRole(user.id, nextRole);
      toast("Role updated");
      onChanged();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not update role", "error");
    }
  }

  async function handleToggleStatus(user: AdminUser) {
    try {
      await deactivateAdminUser(user.id);
      toast(user.status === "Active" ? "User deactivated" : "User activated");
      onChanged();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not update status", "error");
    }
  }

  async function handleRemove(user: AdminUser) {
    if (!window.confirm(`Remove ${user.name}? This cannot be undone.`)) return;
    try {
      await removeAdminUser(user.id);
      toast("User removed");
      onChanged();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not remove user", "error");
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setInviteOpen(true)}
          className="inline-flex h-9 items-center gap-1.5 rounded-[10px] bg-[var(--admin-green)] px-3.5 text-[12.5px] font-medium text-white transition-colors hover:bg-[#24552D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-green)]"
        >
          <FontAwesomeIcon icon={faPlus} aria-hidden="true" className="h-3.5 w-3.5" />
          Invite user
        </button>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[var(--admin-border)]">
        <table className="w-full min-w-[760px] border-collapse text-left">
          <thead className="bg-[var(--admin-table-header)]">
            <tr className="text-[10.5px] font-semibold uppercase tracking-[0.09em] text-[var(--admin-muted)]">
              <th scope="col" className="px-4 py-3">Name</th>
              <th scope="col" className="px-4 py-3">Email</th>
              <th scope="col" className="px-4 py-3">Role</th>
              <th scope="col" className="px-4 py-3">Status</th>
              <th scope="col" className="px-4 py-3">Last login</th>
              <th scope="col" className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F2EEE6]">
            {users.map((user) => (
              <tr key={user.id} className="text-[13px] text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)]">
                <td className="px-4 py-3.5">
                  <span className="font-medium text-[var(--admin-text)]">{user.name}</span>
                  {user.isCurrentUser && (
                    <span className="ml-2 rounded-full bg-[#EAF2F8] px-2 py-[2px] text-[10px] font-semibold text-[#27557A]">You</span>
                  )}
                </td>
                <td className="whitespace-nowrap px-4 py-3.5 text-[12.5px] text-[var(--admin-text)]">{user.email}</td>
                <td className="whitespace-nowrap px-4 py-3.5">
                  <select
                    value={user.role}
                    disabled={user.isCurrentUser}
                    onChange={(event) => handleRoleChange(user, event.target.value as AdminRole)}
                    className="admin-control h-8 text-[12px] disabled:opacity-60"
                    aria-label={`Role for ${user.name}`}
                  >
                    {ROLES.map((role) => (
                      <option key={role} value={role}>
                        {role}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="whitespace-nowrap px-4 py-3.5">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-2.5 py-[3px] text-[11.5px] font-medium",
                      user.status === "Active" ? "bg-[#E9F3EA] text-[#23572D]" : "bg-[var(--admin-row-hover)] text-[#564E43]",
                    )}
                  >
                    <span aria-hidden="true" className={cn("h-1.5 w-1.5 rounded-full", user.status === "Active" ? "bg-[var(--admin-green)]" : "bg-[var(--admin-muted)]")} />
                    {user.status}
                  </span>
                </td>
                <td className="whitespace-nowrap px-4 py-3.5 text-[12.5px] text-[var(--admin-text)]">{formatLogin(user.lastLogin)}</td>
                <td className="whitespace-nowrap px-4 py-3.5 text-right">
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(user)}
                      disabled={user.isCurrentUser}
                      aria-label={user.status === "Active" ? "Deactivate user" : "Activate user"}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[var(--admin-border)] bg-[var(--admin-card)] text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <FontAwesomeIcon icon={faUserXmark} aria-hidden="true" className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemove(user)}
                      disabled={user.isCurrentUser}
                      aria-label="Remove user"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[var(--admin-border)] bg-[var(--admin-card)] text-[#8A1E17] transition-colors hover:bg-[#FBEAE8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B3261E] disabled:cursor-not-allowed disabled:opacity-40"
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

      {inviteOpen && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-card)] p-6 shadow-[0_24px_64px_rgba(35,27,15,0.22)]">
            <h2 className="text-[16px] font-semibold text-[var(--admin-text)]">Invite admin user</h2>
            <form onSubmit={handleInvite} className="mt-4 space-y-3">
              <label className="block">
                <span className="mb-1.5 block text-[12.5px] font-medium text-[var(--admin-text)]">Name</span>
                <input value={name} onChange={(event) => setName(event.target.value)} required className="admin-control h-10 w-full px-3 text-[13px]" />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-[12.5px] font-medium text-[var(--admin-text)]">Email</span>
                <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required className="admin-control h-10 w-full px-3 text-[13px]" />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-[12.5px] font-medium text-[var(--admin-text)]">Role</span>
                <select value={role} onChange={(event) => setRole(event.target.value as AdminRole)} className="admin-control h-10 w-full text-[13px]">
                  {ROLES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>
              <div className="mt-5 flex justify-end gap-2">
                <button type="button" onClick={() => setInviteOpen(false)} className="inline-flex h-9 items-center rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-card)] px-3.5 text-[12.5px] font-medium text-[var(--admin-text)] transition-colors hover:bg-[var(--admin-row-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A018]">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="inline-flex h-9 items-center rounded-[10px] bg-[var(--admin-green)] px-3.5 text-[12.5px] font-medium text-white transition-colors hover:bg-[#24552D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-green)] disabled:opacity-60">
                  {saving ? "Inviting…" : "Invite"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
