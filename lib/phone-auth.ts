import { createHash, randomBytes } from "node:crypto";
import { auth, authDatabase } from "@/lib/auth";

export const PHONE_OTP_TTL_SECONDS = 45;
export const PHONE_RESEND_COOLDOWN_SECONDS = 45;
export const PHONE_MAX_RESENDS = 3;
export const PHONE_MAX_SENDS = PHONE_MAX_RESENDS + 1;
export const PHONE_CHALLENGE_TTL_SECONDS = 15 * 60;
export const PHONE_MAX_ATTEMPTS = 5;

export type LoginChannel = "phone" | "email";

export type LoginUser = {
  id: number;
  email: string;
  name: string;
  username?: string | null;
  displayUsername?: string | null;
  phoneNumber?: string | null;
  phoneNumberVerified?: boolean | null;
};

export type LoginChallenge = {
  id: number;
  userId: number;
  channel: LoginChannel;
  identifier: string;
  expiresAt: Date;
  lastSentAt: Date;
  sendCount: number;
  attemptCount: number;
};

export function hashChallengeToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function findUserByUsername(username: string): Promise<LoginUser | null> {
  const ctx = await auth.$context;
  const user = await ctx.adapter.findOne({
    model: "user",
    where: [{ field: "username", value: username.trim() }],
  });
  return (user as LoginUser | null) ?? null;
}

export async function findUserByPhone(phoneNumber: string): Promise<LoginUser | null> {
  const ctx = await auth.$context;
  const user = await ctx.adapter.findOne({
    model: "user",
    where: [{ field: "phoneNumber", value: phoneNumber }],
  });
  return (user as LoginUser | null) ?? null;
}

export async function findUserByEmail(email: string): Promise<LoginUser | null> {
  const ctx = await auth.$context;
  const result = await ctx.internalAdapter.findUserByEmail(email.trim().toLowerCase());
  return (result?.user as unknown as LoginUser | null) ?? null;
}

export async function findUserById(userId: number | string): Promise<LoginUser | null> {
  const ctx = await auth.$context;
  const user = await ctx.internalAdapter.findUserById(String(userId));
  return (user as unknown as LoginUser | null) ?? null;
}

export async function verifyUserPassword(
  userId: number | string,
  password: string,
): Promise<boolean> {
  const ctx = await auth.$context;
  const credential = await ctx.internalAdapter.findCredentialAccount(String(userId));
  if (!credential?.password) return false;
  return ctx.password.verify({ hash: credential.password, password });
}

export async function verifyPhoneCredentials(
  phoneNumber: string,
  password: string,
): Promise<LoginUser | null> {
  const user = await findUserByPhone(phoneNumber);
  if (!user) return null;
  const valid = await verifyUserPassword(user.id, password);
  return valid ? user : null;
}

export async function verifyUsernameCredentials(
  username: string,
  password: string,
): Promise<LoginUser | null> {
  const user = await findUserByUsername(username);
  if (!user) return null;
  const valid = await verifyUserPassword(user.id, password);
  return valid ? user : null;
}

export async function verifyEmailCredentials(
  email: string,
  password: string,
): Promise<LoginUser | null> {
  const user = await findUserByEmail(email);
  if (!user) return null;
  const valid = await verifyUserPassword(user.id, password);
  return valid ? user : null;
}

export async function createLoginChallenge(
  userId: number,
  channel: LoginChannel,
  identifier: string,
): Promise<{ token: string; challenge: LoginChallenge }> {
  const token = randomBytes(32).toString("base64url");
  const tokenHash = hashChallengeToken(token);
  const expiresAt = new Date(Date.now() + PHONE_CHALLENGE_TTL_SECONDS * 1000);

  await authDatabase.query(
    "DELETE FROM login_challenge WHERE expires_at < NOW() - INTERVAL '1 day'",
  );

  const result = await authDatabase.query<LoginChallenge>(
    `INSERT INTO login_challenge
       (token_hash, user_id, channel, identifier, expires_at, last_sent_at, send_count, attempt_count, created_at)
     VALUES ($1, $2, $3, $4, $5, NOW(), 1, 0, NOW())
     RETURNING id,
               user_id AS "userId",
               channel,
               identifier,
               expires_at AS "expiresAt",
               last_sent_at AS "lastSentAt",
               send_count AS "sendCount",
               attempt_count AS "attemptCount"`,
    [tokenHash, userId, channel, identifier, expiresAt],
  );

  return { token, challenge: result.rows[0] };
}

export async function getLoginChallenge(
  token: string,
): Promise<LoginChallenge | null> {
  if (!token || token.length > 512) return null;
  const tokenHash = hashChallengeToken(token);
  const result = await authDatabase.query<LoginChallenge>(
    `SELECT id,
            user_id AS "userId",
            channel,
            identifier,
            expires_at AS "expiresAt",
            last_sent_at AS "lastSentAt",
            send_count AS "sendCount",
            attempt_count AS "attemptCount"
     FROM login_challenge
     WHERE token_hash = $1`,
    [tokenHash],
  );
  return result.rows[0] ?? null;
}

export async function deleteLoginChallenge(challengeId: number): Promise<void> {
  await authDatabase.query("DELETE FROM login_challenge WHERE id = $1", [
    challengeId,
  ]);
}

export async function markLoginChallengeResent(
  challengeId: number,
): Promise<LoginChallenge | null> {
  const result = await authDatabase.query<LoginChallenge>(
    `UPDATE login_challenge
     SET send_count = send_count + 1,
         last_sent_at = NOW(),
         attempt_count = 0
     WHERE id = $1
       AND expires_at > NOW()
       AND send_count < $2
       AND last_sent_at <= NOW() - ($3::int * INTERVAL '1 second')
     RETURNING id,
               user_id AS "userId",
               channel,
               identifier,
               expires_at AS "expiresAt",
               last_sent_at AS "lastSentAt",
               send_count AS "sendCount",
               attempt_count AS "attemptCount"`,
    [challengeId, PHONE_MAX_SENDS, PHONE_RESEND_COOLDOWN_SECONDS],
  );
  return result.rows[0] ?? null;
}

export async function restoreLoginChallengeAfterFailedSend(
  challengeId: number,
  previousSendCount: number,
  previousLastSentAt: Date,
  previousAttemptCount: number,
): Promise<void> {
  await authDatabase.query(
    `UPDATE login_challenge
     SET send_count = $2,
         last_sent_at = $3,
         attempt_count = $4
     WHERE id = $1 AND send_count = $2 + 1`,
    [challengeId, previousSendCount, previousLastSentAt, previousAttemptCount],
  );
}

/** Atomically consume one of the 5 attempts allowed for the current code. */
export async function reserveLoginAttempt(
  challengeId: number,
): Promise<number | null> {
  const result = await authDatabase.query<{ attemptCount: number }>(
    `UPDATE login_challenge
     SET attempt_count = attempt_count + 1
     WHERE id = $1 AND attempt_count < $2
     RETURNING attempt_count AS "attemptCount"`,
    [challengeId, PHONE_MAX_ATTEMPTS],
  );
  return result.rows[0]?.attemptCount ?? null;
}

/** Give an attempt back when the verification provider itself failed. */
export async function releaseLoginAttempt(
  challengeId: number,
  reservedAttemptCount: number,
): Promise<void> {
  await authDatabase.query(
    `UPDATE login_challenge
     SET attempt_count = attempt_count - 1
     WHERE id = $1 AND attempt_count = $2`,
    [challengeId, reservedAttemptCount],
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
