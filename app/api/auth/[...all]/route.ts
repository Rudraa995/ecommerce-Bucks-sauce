import { NextResponse } from "next/server";
import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/lib/auth";

const { GET: authGET, POST: authPOST } = toNextJsHandler(auth);

/**
 * The phone-number plugin's built-in endpoints can create a session with only
 * a phone+password or with only an OTP. This app uses a two-step server flow
 * (/api/phone-login/*) that requires the password-verified challenge before
 * creating a session, so block the public plugin endpoints entirely. Email and
 * username login use Better Auth's normal password-only sign-in.
 */
function isBlockedPluginRoute(request: Request): boolean {
  const { pathname } = new URL(request.url);
  return (
    pathname === "/api/auth/sign-in/phone-number" ||
    pathname.startsWith("/api/auth/sign-in/phone-number/") ||
    pathname === "/api/auth/phone-number" ||
    pathname.startsWith("/api/auth/phone-number/")
  );
}

function hiddenRouteResponse() {
  return NextResponse.json(
    { message: "Not found" },
    { status: 404, headers: { "Cache-Control": "no-store" } },
  );
}

export function GET(request: Request) {
  if (isBlockedPluginRoute(request)) return hiddenRouteResponse();
  return authGET(request);
}

export function POST(request: Request) {
  if (isBlockedPluginRoute(request)) return hiddenRouteResponse();
  return authPOST(request);
}
