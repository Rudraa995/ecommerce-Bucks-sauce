import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import {
  PHONE_OTP_TTL_SECONDS,
  deleteLoginChallenge,
  findUserById,
  getLoginChallenge,
  readApiError,
  releaseLoginAttempt,
  reserveLoginAttempt,
  verifyUserPassword,
  type LoginUser,
} from "@/lib/phone-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type VerifyBody = {
  challengeToken?: unknown;
  password?: unknown;
  code?: unknown;
};

function noStoreJson(body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

function expiredChallengeResponse() {
  return noStoreJson(
    {
      error: "Verification expired. Please log in again.",
      code: "CHALLENGE_EXPIRED",
    },
    400,
  );
}

function userResponseBody(user: {
  id: number | string;
  email: string;
  name: string;
  username?: unknown;
  displayUsername?: unknown;
}) {
  return {
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      username: typeof user.username === "string" ? user.username : null,
      displayUsername:
        typeof user.displayUsername === "string" ? user.displayUsername : null,
    },
  };
}

function safeError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  return message.replace(/\b\d{6}\b/g, "[redacted]");
}

export async function POST(request: Request) {
  let body: VerifyBody;
  try {
    body = (await request.json()) as VerifyBody;
  } catch {
    return noStoreJson({ error: "Invalid request body.", code: "INVALID_REQUEST" }, 400);
  }

  const token = typeof body.challengeToken === "string" ? body.challengeToken : "";
  const password = typeof body.password === "string" ? body.password : "";
  const code = typeof body.code === "string" ? body.code.trim() : "";

  if (!token) return expiredChallengeResponse();
  if (!/^\d{6}$/.test(code)) {
    return noStoreJson(
      { error: "Enter the 6-digit verification code.", code: "INVALID_CODE_FORMAT" },
      400,
    );
  }

  const challenge = await getLoginChallenge(token);
  if (!challenge || challenge.expiresAt.getTime() <= Date.now()) {
    if (challenge) await deleteLoginChallenge(challenge.id).catch(() => undefined);
    return expiredChallengeResponse();
  }

  const invalidCredentials = () =>
    noStoreJson(
      {
        error:
          challenge.channel === "email"
            ? "Invalid email or password"
            : "Invalid phone number or password",
        code: "INVALID_CREDENTIALS",
      },
      401,
    );

  if (!password) return invalidCredentials();

  const user: LoginUser | null = await findUserById(challenge.userId);
  const identifierMatches =
    user !== null &&
    (challenge.channel === "phone"
      ? user.phoneNumber === challenge.identifier
      : user.email.trim().toLowerCase() === challenge.identifier.toLowerCase());
  const smsRecipient = user?.phoneNumber ?? null;

  if (!user || !identifierMatches) {
    await deleteLoginChallenge(challenge.id).catch(() => undefined);
    return expiredChallengeResponse();
  }

  if (!smsRecipient) {
    await deleteLoginChallenge(challenge.id).catch(() => undefined);
    return noStoreJson(
      {
        error: "Could not verify that code. Please try again.",
        code: "VERIFY_FAILED",
      },
      500,
    );
  }

  const passwordMatches = await verifyUserPassword(user.id, password);
  if (!passwordMatches) return invalidCredentials();

  if (challenge.lastSentAt.getTime() + PHONE_OTP_TTL_SECONDS * 1000 <= Date.now()) {
    return noStoreJson(
      {
        error: "Verification code expired. Request a new code.",
        code: "OTP_EXPIRED",
      },
      400,
    );
  }

  const attemptCount = await reserveLoginAttempt(challenge.id);
  if (attemptCount === null) {
    return noStoreJson(
      {
        error: "Too many incorrect attempts. Request a new code.",
        code: "TOO_MANY_ATTEMPTS",
      },
      403,
    );
  }

  try {
    if (challenge.channel === "phone") {
      await auth.api.verifyPhoneNumber({
        body: {
          phoneNumber: smsRecipient,
          code,
          disableSession: true,
        },
        headers: request.headers,
      });
    } else {
      await auth.api.verifyPhoneNumber({
        body: {
          phoneNumber: smsRecipient,
          code,
          disableSession: true,
        },
        headers: request.headers,
      });
    }
  } catch (error) {
    const apiError = readApiError(error);
    const codeValue = apiError.code ?? "";

    if (codeValue === "INVALID_OTP") {
      return noStoreJson(
        { error: "Incorrect verification code.", code: "INVALID_OTP" },
        400,
      );
    }
    if (codeValue === "OTP_EXPIRED" || codeValue === "OTP_NOT_FOUND") {
      return noStoreJson(
        {
          error: "Verification code expired. Request a new code.",
          code: "OTP_EXPIRED",
        },
        400,
      );
    }
    if (codeValue === "TOO_MANY_ATTEMPTS") {
      return noStoreJson(
        {
          error: "Too many incorrect attempts. Request a new code.",
          code: "TOO_MANY_ATTEMPTS",
        },
        403,
      );
    }

    await releaseLoginAttempt(challenge.id, attemptCount).catch(() => undefined);
    console.error("Phone verification failed:", safeError(apiError.message ?? codeValue));
    return noStoreJson(
      { error: "Could not verify that code. Please try again.", code: "VERIFY_FAILED" },
      500,
    );
  }

  await deleteLoginChallenge(challenge.id).catch(() => undefined);

  try {
    if (challenge.channel === "phone") {
      const signIn = await auth.api.signInPhoneNumber({
        body: {
          phoneNumber: challenge.identifier,
          password,
          rememberMe: true,
        },
        headers: request.headers,
        returnHeaders: true,
      });

      const response = NextResponse.json(userResponseBody(signIn.response.user), {
        headers: { "Cache-Control": "no-store" },
      });
      const setCookies =
        typeof signIn.headers.getSetCookie === "function"
          ? signIn.headers.getSetCookie()
          : [];
      for (const cookie of setCookies) {
        response.headers.append("set-cookie", cookie);
      }
      return response;
    }

    const signIn = await auth.api.signInEmail({
      body: {
        email: challenge.identifier,
        password,
        rememberMe: true,
      },
      headers: request.headers,
      returnHeaders: true,
    });

    const response = NextResponse.json(userResponseBody(signIn.response.user), {
      headers: { "Cache-Control": "no-store" },
    });
    const setCookies =
      typeof signIn.headers.getSetCookie === "function"
        ? signIn.headers.getSetCookie()
        : [];
    for (const cookie of setCookies) {
      response.headers.append("set-cookie", cookie);
    }
    return response;
  } catch (error) {
    const apiError = readApiError(error);
    console.error("Failed to create phone login session:", safeError(apiError.message ?? apiError.code));
    return noStoreJson(
      { error: "Could not sign you in right now. Please try again.", code: "SESSION_FAILED" },
      500,
    );
  }
}
