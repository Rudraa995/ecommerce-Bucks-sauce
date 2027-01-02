import { NextResponse } from "next/server";

type AdminSessionHeader = {
  adminId?: unknown;
  role?: unknown;
  expiresAt?: unknown;
};

/**
 * Validates the demo admin session forwarded by the admin client.
 * This matches the existing frontend-only mock admin auth; it is not a
 * production-grade authentication boundary.
 */
export function hasAdminSession(request: Request): boolean {
  const raw = request.headers.get("x-bucks-admin-session");
  if (!raw) return false;
  try {
    const parsed = JSON.parse(raw) as AdminSessionHeader;
    if (parsed.role !== "admin") return false;
    if (typeof parsed.adminId !== "string" || !parsed.adminId.trim()) return false;
    if (typeof parsed.expiresAt === "string") {
      const expiresAt = new Date(parsed.expiresAt).getTime();
      if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function requireAdminSession(request: Request) {
  if (hasAdminSession(request)) return null;
  return NextResponse.json(
    { error: "Admin session required. Please sign in again." },
    { status: 401 },
  );
}
