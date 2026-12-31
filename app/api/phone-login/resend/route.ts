import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import {
  PHONE_MAX_SENDS,
  PHONE_OTP_TTL_SECONDS,
  PHONE_RESEND_COOLDOWN_SECONDS,
  deleteLoginChallenge,
  findUserById,
  getLoginChallenge,
  markLoginChallengeResent,
  restoreLoginChallengeAfterFailedSend,
} from "@/lib/phone-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ResendBody = {
  challengeToken?: unknown;
};

function noStoreJson(body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

function expiredResponse() {
  return noStoreJson(
    {
      error: "Verification session expired. Please log in again.",
      code: "CHALLENGE_EXPIRED",
    },
    400,
  );
}

function safeError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  return message.replace(/\b\d{6}\b/g, "[redacted]");
}

export async function POST(request: Request) {
  let body: ResendBody;
  try {
    body = (await request.json()) as ResendBody;
  } catch {
    return noStoreJson({ error: "Invalid request body.", code: "INVALID_REQUEST" }, 400);
  }

  const token = typeof body.challengeToken === "string" ? body.challengeToken : "";
  if (!token) return expiredResponse();

  const challenge = await getLoginChallenge(token);
  if (!challenge || challenge.expiresAt.getTime() <= Date.now()) {
    if (challenge) await deleteLoginChallenge(challenge.id).catch(() => undefined);
    return expiredResponse();
  }

  if (challenge.sendCount >= PHONE_MAX_SENDS) {
    return noStoreJson(
      {
        error: "Too many verification codes requested. Please log in again.",
        code: "RESEND_LIMIT",
      },
      429,
    );
  }

  const updated = await markLoginChallengeResent(challenge.id);
  if (!updated) {
    const latest = await getLoginChallenge(token);
    if (!latest || latest.expiresAt.getTime() <= Date.now()) return expiredResponse();
    if (latest.sendCount >= PHONE_MAX_SENDS) {
      return noStoreJson(
        {
          error: "Too many verification codes requested. Please log in again.",
          code: "RESEND_LIMIT",
        },
        429,
      );
    }
    const waitMs =
      latest.lastSentAt.getTime() +
      PHONE_RESEND_COOLDOWN_SECONDS * 1000 -
      Date.now();
    if (waitMs > 0) {
      const retryAfterSeconds = Math.max(1, Math.ceil(waitMs / 1000));
      return noStoreJson(
        {
          error: `Please wait ${retryAfterSeconds} seconds before requesting another code.`,
          code: "RESEND_COOLDOWN",
          retryAfterSeconds,
        },
        429,
      );
    }
    return noStoreJson(
      {
        error: "Could not resend a verification code right now. Please try again.",
        code: "RESEND_FAILED",
      },
      429,
    );
  }

  const resendUser = await findUserById(challenge.userId);
  const smsRecipient = resendUser?.phoneNumber;
  if (!smsRecipient) {
    await restoreLoginChallengeAfterFailedSend(
      challenge.id,
      challenge.sendCount,
      challenge.lastSentAt,
      challenge.attemptCount,
    ).catch(() => undefined);
    return noStoreJson(
      {
        error: "Could not resend verification code. Please try again.",
        code: "RESEND_FAILED",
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
    await restoreLoginChallengeAfterFailedSend(
      challenge.id,
      challenge.sendCount,
      challenge.lastSentAt,
      challenge.attemptCount,
    ).catch(() => undefined);
    console.error("Failed to resend phone login code:", safeError(error));
    return noStoreJson(
      {
        error: "Could not resend verification code. Please try again.",
        code: "RESEND_FAILED",
      },
      502,
    );
  }

  return noStoreJson({
    expiresInSeconds: PHONE_OTP_TTL_SECONDS,
    resendAfterSeconds: PHONE_RESEND_COOLDOWN_SECONDS,
    resendRemaining: Math.max(0, PHONE_MAX_SENDS - updated.sendCount),
  });
}
