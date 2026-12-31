// End-to-end API smoke test for phone signup + OTP login.
// Run against a running server: node scripts/verify-phone-auth.mjs [baseUrl]
import { readFileSync } from "node:fs";
import { Pool } from "pg";

const baseUrl = process.argv[2] || process.env.AUTH_TEST_URL || "http://localhost:3000";

const envText = readFileSync(new URL("../.env", import.meta.url), "utf8");
for (const line of envText.split(/\r?\n/)) {
  const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
  if (match) process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, "");
}
const databaseUrl = process.env.DATABASE_URL || process.env.NEON_DATABASE_URL;
const pool = new Pool({ connectionString: databaseUrl, ssl: { rejectUnauthorized: false } });

const stamp = Date.now().toString(36).slice(-7);
const password = "SauceTest123!";
const primary = {
  phone: `98${stamp.slice(-8).padStart(8, "0")}`.slice(0, 10),
  username: `phone_${stamp}`,
  email: `phone_${stamp}@example.com`,
};
const secondary = {
  phone: `97${stamp.slice(-8).padStart(8, "0")}`.slice(0, 10),
  username: `phone2_${stamp}`,
  email: `phone2_${stamp}@example.com`,
};
const e164 = (local) => `+91${local}`;
const createdUserIds = [];

let passed = 0;
let failed = 0;

function check(name, condition, detail) {
  if (condition) {
    passed++;
    console.log(`PASS ${name}`);
  } else {
    failed++;
    console.log(`FAIL ${name} :: ${JSON.stringify(detail)}`);
  }
}

function getCookie(response) {
  const setCookies = response.headers.getSetCookie?.() ?? [];
  return setCookies.map((value) => value.split(";")[0]).join("; ");
}

function hasSessionCookie(cookie) {
  return /(?:^|;\s*)(?:__Secure-)?better-auth\.session_token=/.test(cookie);
}

async function request(path, options = {}) {
  const method = options.method || "GET";
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      "content-type": "application/json",
      ...(method !== "GET" ? { origin: baseUrl } : {}),
      ...(options.headers || {}),
    },
  });
  let body = null;
  const text = await response.text();
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = text;
  }
  return { response, body, cookie: getCookie(response) };
}

async function signup(person) {
  return request("/api/signup", {
    method: "POST",
    body: JSON.stringify({
      username: person.username,
      email: person.email,
      phone: person.phone,
      password,
    }),
  });
}

async function getVerification(phone) {
  const identifier = `phone-number-otp-${phone}`;
  const result = await pool.query(
    'SELECT value, "expiresAt" FROM verification WHERE identifier = $1',
    [identifier],
  );
  const row = result.rows[0];
  if (!row) return null;
  return {
    identifier,
    code: String(row.value).split(":")[0],
    attempts: Number(String(row.value).split(":")[1] ?? 0),
    expiresAt: row.expiresAt,
  };
}

async function getChallenge(token) {
  const { createHash } = await import("node:crypto");
  const id = createHash("sha256").update(token).digest("hex");
  const result = await pool.query(
    'SELECT id, user_id AS "userId", phone_number AS "phoneNumber", expires_at AS "expiresAt", last_sent_at AS "lastSentAt", send_count AS "sendCount" FROM phone_login_challenge WHERE id = $1',
    [id],
  );
  return result.rows[0] || null;
}

async function expireOtp(phone) {
  await pool.query(
    'UPDATE verification SET "expiresAt" = NOW() - INTERVAL \'1 second\' WHERE identifier = $1',
    [`phone-number-otp-${phone}`],
  );
}

async function makeResendAvailable(token) {
  const { createHash } = await import("node:crypto");
  const id = createHash("sha256").update(token).digest("hex");
  await pool.query(
    'UPDATE phone_login_challenge SET last_sent_at = NOW() - INTERVAL \'46 seconds\' WHERE id = $1',
    [id],
  );
}

async function requestCode(person, givenPassword = password) {
  return request("/api/phone-login/request", {
    method: "POST",
    body: JSON.stringify({
      phoneNumber: e164(person.phone),
      password: givenPassword,
    }),
  });
}

async function verifyCode(challengeToken, code, givenPassword = password) {
  return request("/api/phone-login/verify", {
    method: "POST",
    body: JSON.stringify({
      challengeToken,
      code,
      password: givenPassword,
    }),
  });
}

async function resendCode(challengeToken) {
  return request("/api/phone-login/resend", {
    method: "POST",
    body: JSON.stringify({ challengeToken }),
  });
}

async function cleanup() {
  try {
    if (createdUserIds.length > 0) {
      await pool.query('DELETE FROM "user" WHERE id = ANY($1::text[])', [createdUserIds]);
    }
    await pool.query("DELETE FROM verification WHERE identifier LIKE $1", [
      `phone-number%-${primary.phone}`,
    ]);
    await pool.query("DELETE FROM verification WHERE identifier LIKE $1", [
      `phone-number%-${secondary.phone}`,
    ]);
  } catch (error) {
    console.error("Cleanup warning:", error.message);
  }
}

try {
  // 1. Signup requires and stores a unique E.164 phone number.
  const primarySignup = await signup(primary);
  const primaryUserId = primarySignup.body?.user?.id;
  if (primaryUserId) createdUserIds.push(primaryUserId);
  check(
    "signup with phone succeeds without creating a session",
    primarySignup.response.ok &&
      Boolean(primaryUserId) &&
      !hasSessionCookie(primarySignup.cookie),
    { status: primarySignup.response.status, body: primarySignup.body, cookie: primarySignup.cookie },
  );

  const primaryStored = await pool.query(
    'SELECT "phoneNumber", "phoneNumberVerified" FROM "user" WHERE id = $1',
    [primaryUserId],
  );
  check(
    "signup stores the phone in E.164 format on the same account",
    primaryStored.rows[0]?.phoneNumber === e164(primary.phone),
    primaryStored.rows[0],
  );

  const missingPhoneSignup = await request("/api/signup", {
    method: "POST",
    body: JSON.stringify({
      username: `nophone_${stamp}`,
      email: `nophone_${stamp}@example.com`,
      password,
    }),
  });
  check(
    "signup without a phone number is rejected",
    missingPhoneSignup.response.status >= 400 && !missingPhoneSignup.response.ok,
    { status: missingPhoneSignup.response.status, body: missingPhoneSignup.body },
  );

  const duplicatePhoneSignup = await request("/api/signup", {
    method: "POST",
    body: JSON.stringify({
      username: `dup_${stamp}`,
      email: `dup_${stamp}@example.com`,
      phone: primary.phone,
      password,
    }),
  });
  check(
    "duplicate phone number signup is rejected",
    duplicatePhoneSignup.response.status === 409 ||
      duplicatePhoneSignup.body?.code === "PHONE_NUMBER_EXISTS",
    { status: duplicatePhoneSignup.response.status, body: duplicatePhoneSignup.body },
  );

  // 2. Built-in plugin routes that could create a session with one factor are blocked.
  const blockedPasswordLogin = await request("/api/auth/sign-in/phone-number", {
    method: "POST",
    body: JSON.stringify({ phoneNumber: e164(primary.phone), password }),
  });
  check(
    "phone+password-only Better Auth route is blocked",
    blockedPasswordLogin.response.status >= 400 && !hasSessionCookie(blockedPasswordLogin.cookie),
    { status: blockedPasswordLogin.response.status, body: blockedPasswordLogin.body },
  );

  const blockedSendOtp = await request("/api/auth/phone-number/send-otp", {
    method: "POST",
    body: JSON.stringify({ phoneNumber: e164(primary.phone) }),
  });
  check(
    "unauthenticated Better Auth send-otp route is blocked",
    blockedSendOtp.response.status >= 400,
    { status: blockedSendOtp.response.status, body: blockedSendOtp.body },
  );
  check(
    "blocked send-otp route did not create a code",
    (await getVerification(e164(primary.phone))) === null,
    await getVerification(e164(primary.phone)),
  );

  const blockedVerify = await request("/api/auth/phone-number/verify", {
    method: "POST",
    body: JSON.stringify({ phoneNumber: e164(primary.phone), code: "123456" }),
  });
  check(
    "code-only Better Auth verify route is blocked",
    blockedVerify.response.status >= 400 && !hasSessionCookie(blockedVerify.cookie),
    { status: blockedVerify.response.status, body: blockedVerify.body },
  );

  // 3. Request only sends a code when phone and password both match.
  const badPasswordRequest = await requestCode(primary, "WrongPassword123!");
  check(
    "wrong password does not send a code",
    badPasswordRequest.response.status === 401 &&
      badPasswordRequest.body?.error === "Invalid phone number or password" &&
      (await getVerification(e164(primary.phone))) === null,
    { status: badPasswordRequest.response.status, body: badPasswordRequest.body },
  );

  const unknownPhoneRequest = await request("/api/phone-login/request", {
    method: "POST",
    body: JSON.stringify({ phoneNumber: "+919999999999", password }),
  });
  check(
    "unknown phone returns the same invalid credentials message",
    unknownPhoneRequest.response.status === 401 &&
      unknownPhoneRequest.body?.error === "Invalid phone number or password",
    { status: unknownPhoneRequest.response.status, body: unknownPhoneRequest.body },
  );

  const codeRequest = await requestCode(primary);
  const challengeToken = codeRequest.body?.challengeToken;
  const firstVerification = await getVerification(e164(primary.phone));
  check(
    "correct phone and password sends a verification code",
    codeRequest.response.ok &&
      typeof challengeToken === "string" &&
      challengeToken.length >= 20 &&
      codeRequest.body?.expiresInSeconds === 45 &&
      Boolean(firstVerification) &&
      /^\d{6}$/.test(firstVerification.code),
    { status: codeRequest.response.status, body: codeRequest.body, verification: firstVerification?.code ? "present" : null },
  );
  check(
    "verification code is never returned to the browser",
    codeRequest.body?.code === undefined &&
      !JSON.stringify(codeRequest.body).includes(firstVerification?.code ?? "___"),
    { body: codeRequest.body, codeLength: firstVerification?.code?.length },
  );

  // 4. Verify requires the password proof (challenge), password, and code.
  const verifyWithoutChallenge = await request("/api/phone-login/verify", {
    method: "POST",
    body: JSON.stringify({ code: firstVerification.code, password, phoneNumber: e164(primary.phone) }),
  });
  check(
    "verify without a password-verified challenge is rejected",
    verifyWithoutChallenge.response.status >= 400 && !hasSessionCookie(verifyWithoutChallenge.cookie),
    { status: verifyWithoutChallenge.response.status, body: verifyWithoutChallenge.body },
  );

  const verifyWithWrongPassword = await verifyCode(challengeToken, firstVerification.code, "WrongPassword123!");
  check(
    "verify with wrong password is rejected and does not create a session",
    verifyWithWrongPassword.response.status === 401 &&
      !hasSessionCookie(verifyWithWrongPassword.cookie),
    { status: verifyWithWrongPassword.response.status, body: verifyWithWrongPassword.body },
  );

  const wrongCode = firstVerification.code === "000000" ? "111111" : "000000";
  const wrongCodeResult = await verifyCode(challengeToken, wrongCode);
  check(
    "wrong code is rejected without creating a session",
    wrongCodeResult.response.status === 400 &&
      wrongCodeResult.body?.code === "INVALID_OTP" &&
      !hasSessionCookie(wrongCodeResult.cookie),
    { status: wrongCodeResult.response.status, body: wrongCodeResult.body },
  );

  // 5. Immediate resend is blocked by the cooldown.
  const immediateResend = await resendCode(challengeToken);
  check(
    "immediate resend is rate limited",
    immediateResend.response.status === 429,
    { status: immediateResend.response.status, body: immediateResend.body },
  );

  // 6. Expired code is rejected server-side.
  await expireOtp(e164(primary.phone));
  const expiredVerify = await verifyCode(challengeToken, firstVerification.code);
  check(
    "expired code is rejected by the server",
    expiredVerify.response.status === 400 &&
      expiredVerify.body?.code === "OTP_EXPIRED" &&
      !hasSessionCookie(expiredVerify.cookie),
    { status: expiredVerify.response.status, body: expiredVerify.body },
  );

  // 7. Resend works after cooldown, returns no code, and issues a new code.
  await makeResendAvailable(challengeToken);
  const resend = await resendCode(challengeToken);
  const resentVerification = await getVerification(e164(primary.phone));
  check(
    "resend after cooldown sends a new code without exposing it",
    resend.response.ok &&
      resend.body?.expiresInSeconds === 45 &&
      typeof resend.body?.challengeToken !== "string" &&
      resend.body?.code === undefined &&
      Boolean(resentVerification) &&
      /^\d{6}$/.test(resentVerification.code) &&
      resentVerification.code !== firstVerification.code,
    { status: resend.response.status, body: resend.body, hasNewCode: resentVerification?.code !== firstVerification.code },
  );
  check(
    "resend response does not expose the new code",
    resend.body?.code === undefined &&
      !JSON.stringify(resend.body).includes(resentVerification?.code ?? "___"),
    { body: resend.body },
  );

  // 8. Correct code logs in and creates a real session.
  const successVerify = await verifyCode(challengeToken, resentVerification.code);
  const sessionCookie = successVerify.cookie;
  check(
    "correct code creates a session and redirects client state to authenticated",
    successVerify.response.ok &&
      hasSessionCookie(sessionCookie) &&
      successVerify.body?.code === undefined,
    { status: successVerify.response.status, cookie: Boolean(sessionCookie), body: successVerify.body },
  );

  const me = await request("/api/account/me", { headers: { cookie: sessionCookie } });
  check(
    "session created after password + code can access a protected route",
    me.response.ok && me.body?.user?.email === primary.email,
    { status: me.response.status, body: me.body },
  );

  const phoneAfterLogin = await pool.query(
    'SELECT "phoneNumber", "phoneNumberVerified" FROM "user" WHERE id = $1',
    [primaryUserId],
  );
  check(
    "successful OTP login marks the phone as verified",
    phoneAfterLogin.rows[0]?.phoneNumberVerified === true,
    phoneAfterLogin.rows[0],
  );

  const replay = await verifyCode(challengeToken, resentVerification.code);
  check(
    "used code and challenge cannot be replayed",
    replay.response.status >= 400 && !hasSessionCookie(replay.cookie),
    { status: replay.response.status, body: replay.body },
  );

  // 9. Five wrong attempts are allowed per code; the next attempt is blocked.
  const secondarySignup = await signup(secondary);
  if (secondarySignup.body?.user?.id) createdUserIds.push(secondarySignup.body.user.id);
  check(
    "second test account signs up with phone",
    secondarySignup.response.ok,
    { status: secondarySignup.response.status, body: secondarySignup.body },
  );

  const secondCodeRequest = await requestCode(secondary);
  const secondToken = secondCodeRequest.body?.challengeToken;
  const secondVerification = await getVerification(e164(secondary.phone));
  const wrongCode2 = secondVerification.code === "000000" ? "111111" : "000000";
  let attemptsOk = true;
  let attemptStatuses = [];
  for (let attempt = 1; attempt <= 5; attempt++) {
    const result = await verifyCode(secondToken, wrongCode2);
    attemptStatuses.push(result.body?.code || result.response.status);
    if (result.response.status !== 400 || result.body?.code !== "INVALID_OTP" || hasSessionCookie(result.cookie)) {
      attemptsOk = false;
    }
  }
  const sixthAttempt = await verifyCode(secondToken, wrongCode2);
  attemptStatuses.push(sixthAttempt.body?.code || sixthAttempt.response.status);
  check(
    "five wrong code attempts are allowed and the sixth is blocked",
    attemptsOk &&
      sixthAttempt.response.status === 403 &&
      sixthAttempt.body?.code === "TOO_MANY_ATTEMPTS" &&
      !hasSessionCookie(sixthAttempt.cookie),
    { statuses: attemptStatuses },
  );

  // 10. Resends are capped per challenge.
  await makeResendAvailable(secondToken);
  const resend1 = await resendCode(secondToken);
  await makeResendAvailable(secondToken);
  const resend2 = await resendCode(secondToken);
  await makeResendAvailable(secondToken);
  const resend3 = await resendCode(secondToken);
  await makeResendAvailable(secondToken);
  const resend4 = await resendCode(secondToken);
  check(
    "resends are capped per login challenge",
    resend1.response.ok &&
      resend2.response.ok &&
      resend3.response.ok &&
      resend4.response.status === 429 &&
      resend4.body?.code === "RESEND_LIMIT",
    {
      statuses: [resend1.response.status, resend2.response.status, resend3.response.status, resend4.response.status],
      lastBody: resend4.body,
    },
  );

  // 11. Existing email/username login still works.
  const emailLogin = await request("/api/auth/sign-in/email", {
    method: "POST",
    body: JSON.stringify({ email: primary.email, password, rememberMe: true }),
  });
  check(
    "existing email login remains unchanged",
    emailLogin.response.ok && hasSessionCookie(emailLogin.cookie),
    { status: emailLogin.response.status, cookie: Boolean(emailLogin.cookie) },
  );
} finally {
  await cleanup();
  await pool.end();
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
