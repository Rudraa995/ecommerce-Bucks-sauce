import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { normalizePhoneNumber, parseEmailLoginIdentifier } from "@/lib/phone-utils";
import {
  PHONE_MAX_RESENDS,
  PHONE_OTP_TTL_SECONDS,
  PHONE_RESEND_COOLDOWN_SECONDS,
  createLoginChallenge,
  deleteLoginChallenge,
  verifyEmailCredentials,
  verifyPhoneCredentials,
  verifyUsernameCredentials,
  type LoginChannel,
} from "@/lib/phone-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RequestCodeBody = {
  phoneNumber?: unknown;
  email?: unknown;
  username?: unknown;
  password?: unknown;
};

function noStoreJson(body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

function invalidCredentials(channel: LoginChannel | null) {
  return noStoreJson(
    {
      error:
        channel === "email"
          ? "Invalid email or password"
          : channel === "phone"
            ? "Invalid phone number or password"
            : "Invalid login or password",
      code: "INVALID_CREDENTIALS",
    },
    401,
  );
}

function safeError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  return message.replace(/\b\d{6}\b/g, "[redacted]");
}

export async function POST(request: Request) {
  let body: RequestCodeBody;
  try {
    body = (await request.json()) as RequestCodeBody;
  } catch {
    return invalidCredentials(null);
  }

  const rawPhone =
    typeof body.phoneNumber === "string" ? body.phoneNumber.trim() : "";
  const rawEmail = typeof body.email === "string" ? body.email.trim() : "";
  const rawUsername =
    typeof body.username === "string" ? body.username.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const channel: LoginChannel | null = rawPhone
    ? "phone"
    : rawEmail
      ? "email"
      : null;

  if (!password || (!rawPhone && !rawEmail && !rawUsername)) {
    return invalidCredentials(channel);
  }

  const phone = rawPhone ? normalizePhoneNumber(rawPhone) : null;
  const email = !rawPhone && rawEmail ? parseEmailLoginIdentifier(rawEmail) : null;

  if (rawPhone && !phone) return invalidCredentials(channel);
  if (rawEmail && !email) return invalidCredentials(channel);

  let user;
  try {
    if (rawPhone) {
      user = await verifyPhoneCredentials(phone as string, password);
    } else if (rawEmail) {
      user = await verifyEmailCredentials(email as string, password);
    } else {
      user = await verifyUsernameCredentials(rawUsername, password);
    }
  } catch {
    return noStoreJson(
      {
        error: "Could not send a verification code right now. Please try again.",
        code: "SEND_FAILED",
      },
      500,
    );
  }

  if (!user) return invalidCredentials(channel);

  const smsRecipient = user.phoneNumber;
  if (!smsRecipient) {
    return noStoreJson(
      {
        error: "This account has no phone number for verification.",
        code: "SEND_FAILED",
      },
      400,
    );
  }

  let challengeToken: string;
  let challengeId: number;
  try {
    const created = await createLoginChallenge(user.id, "phone", smsRecipient);
    challengeToken = created.token;
    challengeId = created.challenge.id;
  } catch {
    return noStoreJson(
      {
        error: "Could not start verification right now. Please try again.",
        code: "SEND_FAILED",
      },
      500,
    );
  }

  try {
    await auth.api.sendPhoneNumberOTP({
      body: { phoneNumber: smsRecipient },
      headers: request.headers,
    });
  } catch (error) {
    await deleteLoginChallenge(challengeId).catch(() => undefined);
    console.error("Failed to send login code:", safeError(error));
    return noStoreJson(
      {
        error: "Could not send verification code. Please try again.",
        code: "SEND_FAILED",
      },
      502,
    );
  }

  return noStoreJson({
    challengeToken,
    expiresInSeconds: PHONE_OTP_TTL_SECONDS,
    resendAfterSeconds: PHONE_RESEND_COOLDOWN_SECONDS,
    resendRemaining: PHONE_MAX_RESENDS,
  });
}
