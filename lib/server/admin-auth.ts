import { NextResponse } from "next/server";

export type ParsedAdminSession = {
  adminId: string;
  username?: string;
  displayName?: string;
  role: "admin";
  expiresAt?: string | null;
};

type AdminSessionHeader = {
  adminId?: unknown;
  username?: unknown;
  displayName?: unknown;
  role?: unknown;
  expiresAt?: unknown;
};

/**
 * Parses and validates the demo admin session forwarded by the admin client.
 * Returns the session payload when valid, otherwise null.
 */
export function getAdminRequestSession(request: Request): ParsedAdminSession | null {
  const raw = request.headers.get("x-bucks-admin-session");
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as AdminSessionHeader;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    if (parsed.role !== "admin") return null;
    if (typeof parsed.adminId !== "string" || !parsed.adminId.trim()) return null;
    if (typeof parsed.expiresAt === "string") {
      const expiresAt = new Date(parsed.expiresAt).getTime();
      if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) return null;
    }

    const session: ParsedAdminSession = {
      adminId: parsed.adminId,
      role: "admin",
    };
    if (typeof parsed.username === "string") session.username = parsed.username;
    if (typeof parsed.displayName === "string") {
      session.displayName = parsed.displayName;
    }
    if (typeof parsed.expiresAt === "string" || parsed.expiresAt === null) {
      session.expiresAt = parsed.expiresAt;
    }
    return session;
  } catch {
    return null;
  }
}

/**
 * Validates the demo admin session forwarded by the admin client.
 * This matches the existing frontend-only mock admin auth; it is not a
 * production-grade authentication boundary.
 */
export function hasAdminSession(request: Request): boolean {
  return getAdminRequestSession(request) !== null;
}

export function requireAdminSession(request: Request) {
  if (hasAdminSession(request)) return null;
  return NextResponse.json(
    { error: "Admin session required. Please sign in again." },
    { status: 401 },
  );
}
