import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { normalizePhoneNumber } from "@/lib/phone-utils";
import {
  PHONE_MAX_RESENDS,
  PHONE_OTP_TTL_SECONDS,
  PHONE_RESEND_COOLDOWN_SECONDS,
  createPhoneChallenge,
  deletePhoneChallenge,
  verifyPhoneCredentials,
} from "@/lib/phone-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RequestCodeBody = {
  phoneNumber?: unknown;
  password?: unknown;
};

function invalidCredentials() {
  return NextResponse.json(
    { error: "Invalid phone number or password", code: "INVALID_CREDENTIALS" },
    { status: 401, headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: Request) {
  let body: RequestCodeBody;
  try {
    body = (await request.json()) as RequestCodeBody;
  } catch {
    return invalidCredentials();
  }

  const phone =
    typeof body.phoneNumber === "string" ? normalizePhoneNumber(body.phoneNumber) : null;
  const password = typeof body.password === "string" ? body.password : "";

  if (!phone || !password) return invalidCredentials();

  let user;
  try {
    user = await verifyPhoneCredentials(phone, password);
  } catch {
    return NextResponse.json(
      { error: "Could not send a verification code right now. Please try again." },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (!user) return invalidCredentials();

  let challengeToken: string;
  let challengeId: string;
  try {
    const created = await createPhoneChallenge(user.id, phone);
    challengeToken = created.token;
    challengeId = created.challenge.id;
  } catch {
    return NextResponse.json(
      { error: "Could not start verification right now. Please try again." },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    await auth.api.sendPhoneNumberOTP({
      body: { phoneNumber: phone },
      headers: request.headers,
    });
  } catch (error) {
    await deletePhoneChallenge(challengeId).catch(() => undefined);
    const message = error instanceof Error ? error.message : String(error);
    console.error("Failed to send phone login code:", message);
    return NextResponse.json(
      { error: "Could not send a verification code right now. Please try again." },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }

  return NextResponse.json(
    {
      challengeToken,
      expiresInSeconds: PHONE_OTP_TTL_SECONDS,
      resendAfterSeconds: PHONE_RESEND_COOLDOWN_SECONDS,
      resendRemaining: PHONE_MAX_RESENDS,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
