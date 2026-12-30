/**
 * Sanitize a post-login redirect target so only same-origin relative paths are
 * allowed. Anything else falls back to the home page.
 */
export function sanitizeNextPath(value: string | null | undefined): string {
  if (!value) return "/";
  let decoded = value;
  try {
    decoded = decodeURIComponent(value);
  } catch {
    return "/";
  }
  if (!decoded.startsWith("/") || decoded.startsWith("//")) return "/";
  if (decoded.includes("\\") || decoded.startsWith("/login") || decoded.startsWith("/signup")) {
    return "/";
  }
  return decoded;
}

/** Build the login URL for a protected action, preserving where to return. */
export function loginHref(nextPath?: string | null): string {
  const safeNext = nextPath ? sanitizeNextPath(nextPath) : "/";
  if (safeNext === "/") return "/login";
  return `/login?next=${encodeURIComponent(safeNext)}`;
}
