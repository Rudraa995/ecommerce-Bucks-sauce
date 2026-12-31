import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import {
  deletePhoneChallenge,
  findUserById,
  getPhoneChallenge,
  readApiError,
  verifyUserPassword,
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
  if (!password) {
    return noStoreJson(
      { error: "Invalid phone number or password", code: "INVALID_CREDENTIALS" },
      401,
    );
  }

  const challenge = await getPhoneChallenge(token);
  if (!challenge || challenge.expiresAt.getTime() <= Date.now()) {
    if (challenge) await deletePhoneChallenge(challenge.id).catch(() => undefined);
    return expiredChallengeResponse();
  }

  const user = await findUserById(challenge.userId);
  if (!user || user.phoneNumber !== challenge.phoneNumber) {
    return expiredChallengeResponse();
  }

  // Re-check the password before consuming the one-time code. A session is
  // never created from the code alone.
  const passwordMatches = await verifyUserPassword(user.id, password);
  if (!passwordMatches) {
    return noStoreJson(
      { error: "Invalid phone number or password", code: "INVALID_CREDENTIALS" },
      401,
    );
  }

  try {
    await auth.api.verifyPhoneNumber({
      body: {
        phoneNumber: challenge.phoneNumber,
        code,
        disableSession: true,
      },
      headers: request.headers,
    });
  } catch (error) {
    const apiError = readApiError(error);
    const codeValue = apiError.code ?? "";
    if (codeValue === "OTP_EXPIRED" || codeValue === "OTP_NOT_FOUND") {
      return noStoreJson(
        {
          error: "Verification code expired. Request a new code.",
          code: "OTP_EXPIRED",
        },
        400,
      );
    }
    if (codeValue === "INVALID_OTP") {
      return noStoreJson(
        { error: "Incorrect verification code.", code: "INVALID_OTP" },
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
    console.error("Phone verification failed:", apiError.message ?? codeValue);
    return noStoreJson(
      { error: "Could not verify that code. Please try again.", code: "VERIFY_FAILED" },
      500,
    );
  }

  try {
    const signIn = await auth.api.signInPhoneNumber({
      body: {
        phoneNumber: challenge.phoneNumber,
        password,
        rememberMe: true,
      },
      headers: request.headers,
      returnHeaders: true,
    });

    await deletePhoneChallenge(challenge.id).catch(() => undefined);

    const signedInUser = signIn.response.user;
    const response = NextResponse.json(
      {
        user: {
          id: signedInUser.id,
          email: signedInUser.email,
          name: signedInUser.name,
          username:
            "username" in signedInUser && typeof signedInUser.username === "string"
              ? signedInUser.username
              : null,
          displayUsername:
            "displayUsername" in signedInUser &&
            typeof signedInUser.displayUsername === "string"
              ? signedInUser.displayUsername
              : null,
        },
      },
      { headers: { "Cache-Control": "no-store" } },
    );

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
    console.error("Failed to create phone login session:", apiError.message ?? apiError.code);
    return noStoreJson(
      { error: "Could not sign you in right now. Please try again.", code: "SESSION_FAILED" },
      500,
    );
  }
}
