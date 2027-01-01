/**
 * Frontend-only mock admin authentication for the Bucks Sauce admin portal.
 *
 * Demo credentials are intentionally hard-coded for this phase — this is NOT
 * production authentication and must be replaced by a real backend session /
 * Better Auth admin flow later. Passwords are never written to storage.
 */

export const ADMIN_DEMO_CREDENTIALS = {
  username: "admin",
  password: "BucksAdmin@123",
} as const;

export const ADMIN_SESSION_KEY = "bucks-admin-session";
export const ADMIN_REMEMBER_DAYS = 7;
export const ADMIN_LOGIN_DELAY_MS = 700;

export type AdminSession = {
  adminId: string;
  username: string;
  displayName: string;
  role: "admin";
  issuedAt: string;
  /** ISO expiry for remembered sessions; null for browser-session-only logins. */
  expiresAt: string | null;
  remember: boolean;
};

export type AdminLoginInput = {
  username: string;
  password: string;
  remember?: boolean;
};

export type AdminLoginResult =
  | { ok: true; session: AdminSession }
  | { ok: false; error: string };

function getBrowserStorage(kind: "local" | "session"): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return kind === "local" ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

function clearAdminSessionStorage() {
  for (const kind of ["local", "session"] as const) {
    try {
      getBrowserStorage(kind)?.removeItem(ADMIN_SESSION_KEY);
    } catch {
      // Storage can be blocked in restricted browser contexts.
    }
  }
}

function isAdminSession(value: unknown): value is AdminSession {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.adminId === "string" &&
    typeof candidate.username === "string" &&
    typeof candidate.displayName === "string" &&
    candidate.role === "admin" &&
    typeof candidate.issuedAt === "string" &&
    (candidate.expiresAt === null || typeof candidate.expiresAt === "string") &&
    typeof candidate.remember === "boolean"
  );
}

function readSessionFromStorage(storage: Storage | null): AdminSession | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(ADMIN_SESSION_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isAdminSession(parsed)) {
      storage.removeItem(ADMIN_SESSION_KEY);
      return null;
    }
    if (parsed.expiresAt) {
      const expiresAt = new Date(parsed.expiresAt).getTime();
      if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) {
        storage.removeItem(ADMIN_SESSION_KEY);
        return null;
      }
    }
    return parsed;
  } catch {
    try {
      storage.removeItem(ADMIN_SESSION_KEY);
    } catch {
      // Ignore storage errors.
    }
    return null;
  }
}

function persistAdminSession(session: AdminSession): boolean {
  clearAdminSessionStorage();
  const storage = getBrowserStorage(session.remember ? "local" : "session");
  if (!storage) return false;
  try {
    storage.setItem(ADMIN_SESSION_KEY, JSON.stringify(session));
    return true;
  } catch {
    return false;
  }
}

/** Read the active mock session, clearing anything malformed or expired. */
export function getAdminSession(): AdminSession | null {
  // Remembered sessions live in localStorage; browser-session logins use
  // sessionStorage. Check remembered first, then clear stale duplicates.
  const remembered = readSessionFromStorage(getBrowserStorage("local"));
  if (remembered) {
    getBrowserStorage("session")?.removeItem(ADMIN_SESSION_KEY);
    return remembered;
  }
  const browserSession = readSessionFromStorage(getBrowserStorage("session"));
  if (browserSession) return browserSession;
  return null;
}

export function isAdminAuthenticated(): boolean {
  return getAdminSession() !== null;
}

/** Validate demo credentials and create the mock admin session. */
export async function loginAdmin({
  username,
  password,
  remember = false,
}: AdminLoginInput): Promise<AdminLoginResult> {
  // Simulate a short network round-trip so the loading state is observable.
  await new Promise((resolve) => setTimeout(resolve, ADMIN_LOGIN_DELAY_MS));

  const normalizedUsername = username.trim();
  const usernameMatches =
    normalizedUsername === ADMIN_DEMO_CREDENTIALS.username;
  const passwordMatches = password === ADMIN_DEMO_CREDENTIALS.password;

  if (!usernameMatches || !passwordMatches) {
    return {
      ok: false,
      error:
        "Incorrect username or password. Please check your credentials and try again.",
    };
  }

  const issuedAt = new Date();
  const expiresAt = remember
    ? new Date(
        issuedAt.getTime() + ADMIN_REMEMBER_DAYS * 24 * 60 * 60 * 1000,
      ).toISOString()
    : null;

  const session: AdminSession = {
    adminId: "admin",
    username: ADMIN_DEMO_CREDENTIALS.username,
    displayName: "Bucks Sauce Admin",
    role: "admin",
    issuedAt: issuedAt.toISOString(),
    expiresAt,
    remember,
  };

  if (!persistAdminSession(session)) {
    return {
      ok: false,
      error:
        "Your browser blocked session storage. Enable storage and try again.",
    };
  }

  return { ok: true, session };
}

/** Clear the mock admin session from both storages. */
export function logoutAdmin(): void {
  clearAdminSessionStorage();
}
