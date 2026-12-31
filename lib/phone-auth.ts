import { createHash, randomBytes } from "node:crypto";
import { auth, authDatabase } from "@/lib/auth";

export const PHONE_OTP_TTL_SECONDS = 45;
export const PHONE_RESEND_COOLDOWN_SECONDS = 45;
export const PHONE_MAX_RESENDS = 3;
export const PHONE_MAX_SENDS = PHONE_MAX_RESENDS + 1;
export const PHONE_CHALLENGE_TTL_SECONDS = 15 * 60;

export type PhoneLoginUser = {
  id: string;
  email: string;
  name: string;
  username?: string | null;
  displayUsername?: string | null;
  phoneNumber?: string | null;
  phoneNumberVerified?: boolean | null;
};

export type PhoneLoginChallenge = {
  id: string;
  userId: string;
  phoneNumber: string;
  expiresAt: Date;
  lastSentAt: Date;
  sendCount: number;
};

export function hashChallengeToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function findUserByPhone(phoneNumber: string): Promise<PhoneLoginUser | null> {
  const ctx = await auth.$context;
  const user = await ctx.adapter.findOne({
    model: "user",
    where: [{ field: "phoneNumber", value: phoneNumber }],
  });
  return (user as PhoneLoginUser | null) ?? null;
}

export async function findUserById(userId: string): Promise<PhoneLoginUser | null> {
  const ctx = await auth.$context;
  const user = await ctx.internalAdapter.findUserById(userId);
  return (user as PhoneLoginUser | null) ?? null;
}

export async function verifyUserPassword(
  userId: string,
  password: string,
): Promise<boolean> {
  const ctx = await auth.$context;
  const credential = await ctx.internalAdapter.findCredentialAccount(userId);
  if (!credential?.password) return false;
  return ctx.password.verify({ hash: credential.password, password });
}

export async function verifyPhoneCredentials(
  phoneNumber: string,
  password: string,
): Promise<PhoneLoginUser | null> {
  const user = await findUserByPhone(phoneNumber);
  if (!user) return null;
  const valid = await verifyUserPassword(user.id, password);
  return valid ? user : null;
}

export async function createPhoneChallenge(
  userId: string,
  phoneNumber: string,
): Promise<{ token: string; challenge: PhoneLoginChallenge }> {
  const token = randomBytes(32).toString("base64url");
  const id = hashChallengeToken(token);
  const expiresAt = new Date(Date.now() + PHONE_CHALLENGE_TTL_SECONDS * 1000);

  await authDatabase.query(
    "DELETE FROM phone_login_challenge WHERE expires_at < NOW() - INTERVAL '1 day'",
  );

  const result = await authDatabase.query<PhoneLoginChallenge>(
    `INSERT INTO phone_login_challenge
       (id, user_id, phone_number, expires_at, last_sent_at, send_count, created_at)
     VALUES ($1, $2, $3, $4, NOW(), 1, NOW())
     RETURNING id,
               user_id AS "userId",
               phone_number AS "phoneNumber",
               expires_at AS "expiresAt",
               last_sent_at AS "lastSentAt",
               send_count AS "sendCount"`,
    [id, userId, phoneNumber, expiresAt],
  );

  return { token, challenge: result.rows[0] };
}

export async function getPhoneChallenge(
  token: string,
): Promise<PhoneLoginChallenge | null> {
  if (!token || token.length > 512) return null;
  const id = hashChallengeToken(token);
  const result = await authDatabase.query<PhoneLoginChallenge>(
    `SELECT id,
            user_id AS "userId",
            phone_number AS "phoneNumber",
            expires_at AS "expiresAt",
            last_sent_at AS "lastSentAt",
            send_count AS "sendCount"
     FROM phone_login_challenge
     WHERE id = $1`,
    [id],
  );
  return result.rows[0] ?? null;
}

export async function deletePhoneChallenge(challengeId: string): Promise<void> {
  await authDatabase.query("DELETE FROM phone_login_challenge WHERE id = $1", [
    challengeId,
  ]);
}

export async function markPhoneChallengeResent(
  challengeId: string,
): Promise<PhoneLoginChallenge | null> {
  const result = await authDatabase.query<PhoneLoginChallenge>(
    `UPDATE phone_login_challenge
     SET send_count = send_count + 1,
         last_sent_at = NOW()
     WHERE id = $1
       AND expires_at > NOW()
       AND send_count < $2
       AND last_sent_at <= NOW() - ($3::int * INTERVAL '1 second')
     RETURNING id,
               user_id AS "userId",
               phone_number AS "phoneNumber",
               expires_at AS "expiresAt",
               last_sent_at AS "lastSentAt",
               send_count AS "sendCount"`,
    [challengeId, PHONE_MAX_SENDS, PHONE_RESEND_COOLDOWN_SECONDS],
  );
  return result.rows[0] ?? null;
}

export async function restorePhoneChallengeAfterFailedSend(
  challengeId: string,
  previousSendCount: number,
  previousLastSentAt: Date,
): Promise<void> {
  await authDatabase.query(
    `UPDATE phone_login_challenge
     SET send_count = $2,
         last_sent_at = $3
     WHERE id = $1 AND send_count = $2 + 1`,
    [challengeId, previousSendCount, previousLastSentAt],
  );
}

export function readApiError(error: unknown): {
  code?: string;
  message?: string;
  status?: number;
} {
  if (!error || typeof error !== "object") return {};
  const value = error as {
    statusCode?: number;
    status?: number;
    code?: string;
    message?: string;
    body?: { code?: string; message?: string };
  };
  return {
    code: value.body?.code ?? value.code,
    message: value.body?.message ?? value.message,
    status: value.statusCode ?? value.status,
  };
}
