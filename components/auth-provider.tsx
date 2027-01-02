"use client";


import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { authClient, useSession } from "@/lib/auth-client";
import { loginHref } from "@/lib/auth-utils";

export type AuthUser = {
  id: number;
  email: string;
  name: string;
  username?: string | null;
  displayUsername?: string | null;
  phoneNumber?: string | null;
};

type AuthContextValue = {
  user: AuthUser | null;
  isPending: boolean;
  isAuthenticated: boolean;
  signOut: () => Promise<void>;
  refreshSession: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { data, isPending, refetch } = useSession();

  const rawUser = data?.user as
    | (Partial<AuthUser> & { id: number; email: string; name?: string | null })
    | undefined;

  const user = useMemo<AuthUser | null>(() => {
    if (!rawUser) return null;
    return {
      id: Number(rawUser.id),
      email: rawUser.email,
      name: rawUser.name ?? "",
      username: rawUser.username ?? null,
      displayUsername: rawUser.displayUsername ?? null,
      phoneNumber: rawUser.phoneNumber ?? null,
    };
  }, [rawUser]);

  const signOut = useCallback(async () => {
    await authClient.signOut();
    await refetch?.();
  }, [refetch]);

  const refreshSession = useCallback(async () => {
    await refetch?.();
  }, [refetch]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isPending,
      isAuthenticated: Boolean(user),
      signOut,
      refreshSession,
    }),
    [user, isPending, signOut, refreshSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return context;
}

/**
 * Gate a client-side action behind login. Resolves to true when the visitor
 * has a live session and the action may continue; otherwise sends them to
 * /login with a `next` path so they come back after signing in.
 *
 * The session is confirmed with the auth server on each gate call so a
 * revoked or expired session cannot slip past stale client state.
 */
export function useRequireAuth(): (
  nextPath?: string | null,
) => Promise<boolean> {
  const router = useRouter();
  const pathname = usePathname();
  const { isAuthenticated, refreshSession } = useAuth();

  return useCallback(
    async (nextPath?: string | null) => {
      const current =
        nextPath ??
        (typeof window !== "undefined"
          ? `${window.location.pathname}${window.location.search}`
          : pathname);

      let authenticated = false;
      try {
        const session = await authClient.getSession();
        authenticated = Boolean(session?.data?.user);
      } catch {
        authenticated = false;
      }

      if (authenticated !== isAuthenticated) {
        try {
          await refreshSession();
        } catch {
          // The redirect below still protects the action.
        }
      }

      if (authenticated) return true;

      router.push(loginHref(current));
      return false;
    },
    [isAuthenticated, pathname, refreshSession, router],
  );
}
