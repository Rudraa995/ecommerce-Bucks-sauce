import { faGear, faUsers } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { getRoles } from "@/lib/admin/settings/settings-service";
import type { RolePermission } from "@/lib/admin/settings/types";

const PERMISSIONS = [
  "Products",
  "Inventory",
  "Orders",
  "Refunds",
  "Customers",
  "Enquiries",
  "Subscribers",
  "Users",
  "Settings",
];

export function RolesTable({ roles }: { roles: RolePermission[] }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-[var(--admin-border)]">
      <table className="w-full min-w-[720px] border-collapse text-left">
        <thead className="bg-[var(--admin-table-header)]">
          <tr className="text-[10.5px] font-semibold uppercase tracking-[0.09em] text-[var(--admin-muted)]">
            <th scope="col" className="px-4 py-3">Permission</th>
            {roles.map((role) => (
              <th key={role.role} scope="col" className="px-4 py-3 text-center">
                {role.role}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#F2EEE6]">
          {PERMISSIONS.map((permission) => (
            <tr key={permission} className="text-[13px] text-[var(--admin-text)]">
              <td className="px-4 py-3 font-medium text-[var(--admin-text)]">{permission}</td>
              {roles.map((role) => {
                const allowed = role.permissions.includes(permission) || role.permissions.includes(permission.toLowerCase());
                return (
                  <td key={role.role} className="px-4 py-3 text-center">
                    {allowed ? (
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#E9F3EA] text-[#23572D]">✓</span>
                    ) : (
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[var(--admin-row-hover)] text-[var(--admin-muted)]">—</span>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
          <tr className="text-[13px] text-[var(--admin-text)]">
            <td className="px-4 py-3 font-medium text-[var(--admin-text)]">Staff-only tasks</td>
            {roles.map((role) => (
              <td key={role.role} className="px-4 py-3 text-center text-[11.5px] text-[var(--admin-muted)]">
                {role.role === "Staff" ? "View/update orders, inventory, enquiries" : "—"}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
      <p className="border-t border-[var(--admin-border)] px-4 py-3 text-[11.5px] text-[var(--admin-muted)]">
        Read-only. Owner has full access, Manager cannot manage users or settings, Staff has limited update access.
      </p>
    </div>
  );
}

export { getRoles };
