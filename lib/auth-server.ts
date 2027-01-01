import { auth } from "@/lib/auth";

export type AuthUser = {
  id: number;
  email: string;
  name: string;
  username: string | null;
  displayUsername: string | null;
  phoneNumber?: string | null;
};

type AuthUserShape = {
  id: number;
  email: string;
  name: string;
  username?: string | null;
  displayUsername?: string | null;
  phoneNumber?: string | null;
};

function toAuthUser(user: AuthUserShape): AuthUser {
  return {
    id: Number(user.id),
    email: user.email,
    name: user.name,
    username: user.username ?? null,
    displayUsername: user.displayUsername ?? null,
    phoneNumber: user.phoneNumber ?? null,
  };
}

/**
 * Resolve the signed-in user from either the Better Auth session cookie or a
 * short-lived Better Auth-issued JWT in `Authorization: Bearer <token>`.
 * Returns null for missing, expired, or tampered credentials.
 */
export async function requireUser(request: Request): Promise<AuthUser | null> {
  const session = await auth.api
    .getSession({ headers: request.headers })
    .catch(() => null);

  if (session?.user) {
    return toAuthUser(session.user as unknown as AuthUserShape);
  }

  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) return null;

  const token = authorization.slice("Bearer ".length).trim();
  if (!token || token.split(".").length !== 3) return null;

  try {
    const verified = await auth.api.verifyJWT({ body: { token } });
    const payload = verified?.payload;
    if (!payload?.sub || typeof payload.email !== "string") return null;

    const numericId = Number(payload.sub);
    if (!Number.isFinite(numericId)) return null;

    return {
      id: numericId,
      email: payload.email,
      name: typeof payload.name === "string" ? payload.name : "",
      username: typeof payload.username === "string" ? payload.username : null,
      displayUsername:
        typeof payload.displayUsername === "string" ? payload.displayUsername : null,
    };
  } catch {
    return null;
  }
}
