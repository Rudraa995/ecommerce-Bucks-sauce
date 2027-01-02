"use client";

import { faSpinner } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { getAdminSession } from "@/lib/admin-auth";
import { cn } from "@/lib/utils";

type AdminRouteGuardProps = {
  /**
   * "protected" sends signed-out visitors to /admin/login.
   * "guest" sends already signed-in admins to /admin/dashboard.
   */
  mode?: "protected" | "guest";
  /** Loading screen theme. Login keeps the default dark surface. */
  surface?: "dark" | "light";
  children: ReactNode;
};

export function AdminRouteGuard({
  mode = "protected",
  surface = "dark",
  children,
}: AdminRouteGuardProps) {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const session = getAdminSession();

    if (mode === "protected" && !session) {
      router.replace("/admin/login");
      return;
    }

    if (mode === "guest" && session) {
      router.replace("/admin/dashboard");
      return;
    }

    setReady(true);
  }, [mode, router]);

  if (!ready) {
    const isLight = surface === "light";
    return (
      <main
        id="main-content"
        className={cn(
          "flex min-h-svh items-center justify-center px-6",
          isLight
            ? "admin-shell bg-[#F5F4F0] text-[#2A251E]"
            : "admin-page bg-[#0B0805] text-[#F5E4C7]",
        )}
      >
        <div
          role="status"
          aria-live="polite"
          className="flex flex-col items-center gap-4 text-center"
        >
          <FontAwesomeIcon icon={faSpinner}
            aria-hidden="true"
            className="h-7 w-7 animate-spin text-[#E3A018]"
          />
          <p
            className={cn(
              "text-[14px]",
              isLight ? "text-[#7A7368]" : "text-[#adacaa]",
            )}
          >
            Checking your admin session…
          </p>
        </div>
      </main>
    );
  }

  return <>{children}</>;
}
