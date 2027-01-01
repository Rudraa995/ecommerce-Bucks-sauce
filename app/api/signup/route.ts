import { NextResponse } from "next/server";
import { auth, authDatabase } from "@/lib/auth";
import { normalizeSignupPhone, toE164IndianPhone } from "@/lib/phone-utils";
import { readApiError } from "@/lib/phone-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const USERNAME_PATTERN = /^[A-Za-z0-9._]+$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type SignupBody = {
  username?: unknown;
  email?: unknown;
  phone?: unknown;
  password?: unknown;
};

function errorResponse(
  status: number,
  error: string,
  code: string,
  field?: "username" | "email" | "phone" | "password",
) {
  return NextResponse.json({ error, code, ...(field ? { field } : {}) }, { status });
}

async function deletePendingAccount(userId: number | string) {
  await Promise.allSettled([
    authDatabase.query('DELETE FROM "account" WHERE "userId" = $1', [userId]),
    authDatabase.query('DELETE FROM "session" WHERE "userId" = $1', [userId]),
  ]);
  await authDatabase
    .query('DELETE FROM "user" WHERE id = $1', [userId])
    .catch(() => undefined);
}

export async function POST(request: Request) {
  let body: SignupBody;
  try {
    body = (await request.json()) as SignupBody;
  } catch {
    return errorResponse(400, "Invalid request body.", "INVALID_REQUEST");
  }

  const username = typeof body.username === "string" ? body.username.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const phoneDigits =
    typeof body.phone === "string" ? normalizeSignupPhone(body.phone) : null;
  const password = typeof body.password === "string" ? body.password : "";

  if (!username) {
    return errorResponse(400, "Enter a username.", "INVALID_USERNAME", "username");
  }
  if (
    username.length < 3 ||
    username.length > 30 ||
    !USERNAME_PATTERN.test(username)
  ) {
    return errorResponse(
      400,
      "Username must be 3-30 characters using letters, numbers, dots, or underscores.",
      "INVALID_USERNAME",
      "username",
    );
  }
  if (!email || !EMAIL_PATTERN.test(email)) {
    return errorResponse(400, "Enter a valid email address.", "INVALID_EMAIL", "email");
  }
  if (!phoneDigits) {
    return errorResponse(
      400,
      "Enter a valid 10-digit phone number.",
      "INVALID_PHONE_NUMBER",
      "phone",
    );
  }
  if (!password || password.length < 8) {
    return errorResponse(
      400,
      "Password must be at least 8 characters.",
      "PASSWORD_TOO_SHORT",
      "password",
    );
  }
  if (password.length > 128) {
    return errorResponse(
      400,
      "Password must be 128 characters or fewer.",
      "PASSWORD_TOO_LONG",
      "password",
    );
  }

  const phone = toE164IndianPhone(phoneDigits);

  const [emailTaken, phoneTaken] = await Promise.all([
    authDatabase.query('SELECT 1 FROM "user" WHERE LOWER(email) = LOWER($1) LIMIT 1', [
      email,
    ]),
    authDatabase.query('SELECT 1 FROM "user" WHERE "phoneNumber" = $1 LIMIT 1', [phone]),
  ]);

  if (emailTaken.rowCount) {
    return errorResponse(
      409,
      "An account with this email already exists. Try logging in.",
      "EMAIL_EXISTS",
      "email",
    );
  }
  if (phoneTaken.rowCount) {
    return errorResponse(
      409,
      "An account with this phone number already exists. Try logging in.",
      "PHONE_NUMBER_EXISTS",
      "phone",
    );
  }

  let createdUserId: number | null = null;
  try {
    // The username plugin reads these extra fields from the raw sign-up body,
    // but its type augmentation is not inferred through the exported options.
    const signUpPayload = {
      email,
      password,
      name: username,
      username,
      displayUsername: username,
    } as {
      email: string;
      password: string;
      name: string;
    };
    const result = await auth.api.signUpEmail({
      body: signUpPayload,
      headers: request.headers,
    });

    createdUserId = Number(result.user.id);
    if (!createdUserId) {
      return errorResponse(
        500,
        "Could not create your account right now. Please try again.",
        "SIGNUP_FAILED",
      );
    }

    const update = await authDatabase.query(
      `UPDATE "user"
       SET "phoneNumber" = $1, "phoneNumberVerified" = false, "updatedAt" = NOW()
       WHERE id = $2 AND "phoneNumber" IS NULL
       RETURNING id`,
      [phone, createdUserId],
    );

    if (update.rowCount !== 1) {
      await deletePendingAccount(createdUserId);
      createdUserId = null;
      return errorResponse(
        409,
        "An account with this phone number already exists. Try logging in.",
        "PHONE_NUMBER_EXISTS",
        "phone",
      );
    }

    const savedUserId = createdUserId;
    createdUserId = null;

    return NextResponse.json({
      user: {
        id: savedUserId,
        email: result.user.email,
        name: result.user.name,
        username,
        displayUsername: username,
        phoneNumber: phone,
      },
    });
  } catch (error) {
    if (createdUserId) {
      // Remove the half-created account so its email/username are not left
      // reserved after a failed phone update.
      await deletePendingAccount(createdUserId);
      createdUserId = null;
    }

    const apiError = readApiError(error);
    const code = apiError.code ?? "";
    const message = apiError.message ?? "";

    if (code === "PHONE_NUMBER_EXISTS" || code === "23505") {
      return errorResponse(
        409,
        "An account with this phone number already exists. Try logging in.",
        "PHONE_NUMBER_EXISTS",
        "phone",
      );
    }
    if (
      code === "USERNAME_IS_ALREADY_TAKEN" ||
      (code.toLowerCase().includes("username") && message.toLowerCase().includes("taken"))
    ) {
      return errorResponse(
        409,
        "That username is already taken. Try another one.",
        "USERNAME_TAKEN",
        "username",
      );
    }
    if (
      code === "USER_ALREADY_EXISTS" ||
      code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL" ||
      message.toLowerCase().includes("already exists")
    ) {
      return errorResponse(
        409,
        "An account with this email already exists. Try logging in.",
        "EMAIL_EXISTS",
        "email",
      );
    }
    if (message.toLowerCase().includes("password")) {
      return errorResponse(
        400,
        "Password must be at least 8 characters.",
        "PASSWORD_TOO_SHORT",
        "password",
      );
    }
    if (message.toLowerCase().includes("username")) {
      return errorResponse(
        400,
        "Username must be 3-30 characters using letters, numbers, dots, or underscores.",
        "INVALID_USERNAME",
        "username",
      );
    }
    if (message.toLowerCase().includes("email")) {
      return errorResponse(400, "Enter a valid email address.", "INVALID_EMAIL", "email");
    }

    return errorResponse(
      500,
      "Could not create your account right now. Please try again.",
      "SIGNUP_FAILED",
    );
  }
}
