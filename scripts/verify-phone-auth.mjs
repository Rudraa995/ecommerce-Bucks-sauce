// End-to-end API smoke test for phone + email Twilio Verify login.
// Run against a server started with the Twilio mock, e.g.:
//   TWILIO_MOCK_STATE_FILE=... TWILIO_VERIFY_SERVICE_SID=VAtest \
//   TWILIO_ACCOUNT_SID=ACtest TWILIO_AUTH_TOKEN=test \
//   node --require ./scripts/twilio-mock.cjs node_modules/next/dist/bin/next start -p 3000
// Then run: node scripts/verify-phone-auth.mjs http://localhost:3000
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { Pool } from "pg";

const baseUrl = process.argv[2] || process.env.AUTH_TEST_URL || "http://localhost:3000";
const serviceSid = process.env.TWILIO_VERIFY_SERVICE_SID;
const mockStateFile = process.env.TWILIO_MOCK_STATE_FILE;

if (!serviceSid || !mockStateFile) {
  console.error(
    "TWILIO_VERIFY_SERVICE_SID and TWILIO_MOCK_STATE_FILE are required to run this test against the Twilio mock server.",
  );
  process.exit(1);
}

const envText = readFileSync(new URL("../.env", import.meta.url), "utf8");
for (const line of envText.split(/\r?\n/)) {
  const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
  if (match) process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, "");
}
const databaseUrl = process.env.DATABASE_URL || process.env.NEON_DATABASE_URL;
const pool = new Pool({ connectionString: databaseUrl, ssl: { rejectUnauthorized: false } });

const stamp = Date.now().toString(36).slice(-7);
const phoneDigits = `98${Date.now().toString().slice(-8).padStart(8, "0")}`;
const password = "SauceTest123!";
const primary = {
  phone: phoneDigits,
  username: `phone_${stamp}`,
  email: `phone_${stamp}@example.com`,
};
const secondary = {
  phone: `97${Date.now().toString().slice(-8).padStart(8, "0")}`,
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

function readMockState() {
  try {
    return JSON.parse(readFileSync(mockStateFile, "utf8"));
  } catch {
    return { verifications: {}, calls: [] };
  }
}

function updateMockState(mutator) {
  const state = readMockState();
  mutator(state);
  writeFileSync(mockStateFile, JSON.stringify(state, null, 2));
}

function getMockCode(to) {
  const state = readMockState();
  return state.verifications?.[`${serviceSid}:${to}`]?.code ?? null;
}

function getMockVerification(to) {
  const state = readMockState();
  return state.verifications?.[`${serviceSid}:${to}`] ?? null;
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

async function getChallenge(token) {
  const id = createHash("sha256").update(token).digest("hex");
  const result = await pool.query(
    `SELECT id,
            user_id AS "userId",
            channel,
            identifier,
            expires_at AS "expiresAt",
            last_sent_at AS "lastSentAt",
            send_count AS "sendCount",
            attempt_count AS "attemptCount"
     FROM login_challenge
     WHERE id = $1`,
    [id],
  );
  return result.rows[0] || null;
}

async function expireCode(token) {
  const id = createHash("sha256").update(token).digest("hex");
  await pool.query(
    `UPDATE login_challenge
     SET last_sent_at = NOW() - INTERVAL '46 seconds'
     WHERE id = $1`,
    [id],
  );
}

async function makeResendAvailable(token) {
  const id = createHash("sha256").update(token).digest("hex");
  await pool.query(
    `UPDATE login_challenge
     SET last_sent_at = NOW() - INTERVAL '46 seconds'
     WHERE id = $1`,
    [id],
  );
}

async function requestCode(identifierBody, givenPassword = password) {
  return request("/api/phone-login/request", {
    method: "POST",
    body: JSON.stringify({ ...identifierBody, password: givenPassword }),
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

function wrongSixDigitCode(code) {
  return `${code[0] === "0" ? "1" : "0"}${code.slice(1)}`;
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
    updateMockState((state) => {
      state.verifications = state.verifications || {};
      for (const to of [e164(primary.phone), e164(secondary.phone), primary.email, secondary.email]) {
        delete state.verifications[`${serviceSid}:${to}`];
      }
      state.failSendNext = false;
      state.calls = (state.calls || []).filter(
        (call) =>
          ![e164(primary.phone), e164(secondary.phone), primary.email, secondary.email].includes(
            call.to,
          ),
      );
    });
  } catch (error) {
    console.error("Cleanup warning:", error.message);
  }
}

updateMockState((state) => {
  state.verifications = state.verifications || {};
  state.calls = state.calls || [];
  state.failSendNext = false;
});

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
    { status: primarySignup.response.status, body: primarySignup.body },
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

  const blockedEmailLogin = await request("/api/auth/sign-in/email", {
    method: "POST",
    body: JSON.stringify({ email: primary.email, password, rememberMe: true }),
  });
  check(
    "email+password-only Better Auth route is blocked",
    blockedEmailLogin.response.status >= 400 && !hasSessionCookie(blockedEmailLogin.cookie),
    { status: blockedEmailLogin.response.status, body: blockedEmailLogin.body },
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

  const blockedVerify = await request("/api/auth/phone-number/verify", {
    method: "POST",
    body: JSON.stringify({ phoneNumber: e164(primary.phone), code: "123456" }),
  });
  check(
    "code-only Better Auth verify route is blocked",
    blockedVerify.response.status >= 400 && !hasSessionCookie(blockedVerify.cookie),
    { status: blockedVerify.response.status, body: blockedVerify.body },
  );

  // 3. Phone request only sends a code when phone and password both match.
  const badPasswordRequest = await requestCode(
    { phoneNumber: e164(primary.phone) },
    "WrongPassword123!",
  );
  check(
    "wrong phone password does not send a code",
    badPasswordRequest.response.status === 401 &&
      badPasswordRequest.body?.error === "Invalid phone number or password" &&
      !getMockCode(e164(primary.phone)),
    { status: badPasswordRequest.response.status, body: badPasswordRequest.body },
  );

  const unknownPhoneRequest = await requestCode({
    phoneNumber: "+919999999999",
  });
  check(
    "unknown phone returns the same invalid credentials message",
    unknownPhoneRequest.response.status === 401 &&
      unknownPhoneRequest.body?.error === "Invalid phone number or password",
    { status: unknownPhoneRequest.response.status, body: unknownPhoneRequest.body },
  );

  const phoneRequest = await requestCode({ phoneNumber: e164(primary.phone) });
  const phoneToken = phoneRequest.body?.challengeToken;
  const phoneMock = getMockVerification(e164(primary.phone));
  const phoneChallenge = phoneToken ? await getChallenge(phoneToken) : null;
  check(
    "correct phone and password sends a Twilio Verify SMS code",
    phoneRequest.response.ok &&
      typeof phoneToken === "string" &&
      phoneToken.length >= 20 &&
      phoneRequest.body?.expiresInSeconds === 45 &&
      phoneMock?.channel === "sms" &&
      /^\d{6}$/.test(phoneMock?.code ?? "") &&
      phoneChallenge?.channel === "phone" &&
      phoneChallenge?.identifier === e164(primary.phone),
    { status: phoneRequest.response.status, body: phoneRequest.body, phoneMock: Boolean(phoneMock) },
  );
  check(
    "verification code is never returned to the browser",
    phoneRequest.body?.code === undefined &&
      !JSON.stringify(phoneRequest.body).includes(phoneMock?.code ?? "___"),
    { body: phoneRequest.body },
  );
  const localOtpRows = await pool.query(
    "SELECT 1 FROM verification WHERE identifier = $1 LIMIT 1",
    [`phone-number-otp-${e164(primary.phone)}`],
  );
  check(
    "no locally generated plugin OTP is stored for phone login",
    localOtpRows.rowCount === 0,
    { rowCount: localOtpRows.rowCount },
  );

  // 4. Verify requires the password proof (challenge), password, and code.
  const verifyWithoutChallenge = await request("/api/phone-login/verify", {
    method: "POST",
    body: JSON.stringify({
      code: phoneMock.code,
      password,
      phoneNumber: e164(primary.phone),
    }),
  });
  check(
    "verify without a password-verified challenge is rejected",
    verifyWithoutChallenge.response.status >= 400 &&
      !hasSessionCookie(verifyWithoutChallenge.cookie),
    { status: verifyWithoutChallenge.response.status, body: verifyWithoutChallenge.body },
  );

  const verifyWithWrongPassword = await verifyCode(
    phoneToken,
    phoneMock.code,
    "WrongPassword123!",
  );
  check(
    "verify with wrong password is rejected and does not create a session",
    verifyWithWrongPassword.response.status === 401 &&
      !hasSessionCookie(verifyWithWrongPassword.cookie),
    { status: verifyWithWrongPassword.response.status, body: verifyWithWrongPassword.body },
  );

  const phoneWrongCode = wrongSixDigitCode(phoneMock.code);
  const wrongCodeResult = await verifyCode(phoneToken, phoneWrongCode);
  check(
    "wrong phone code is rejected without creating a session",
    wrongCodeResult.response.status === 400 &&
      wrongCodeResult.body?.code === "INVALID_OTP" &&
      !hasSessionCookie(wrongCodeResult.cookie),
    { status: wrongCodeResult.response.status, body: wrongCodeResult.body },
  );

  const immediateResend = await resendCode(phoneToken);
  check(
    "immediate phone resend is rate limited",
    immediateResend.response.status === 429,
    { status: immediateResend.response.status, body: immediateResend.body },
  );

  // 5. Expired code is rejected server-side even though Twilio still holds it.
  await expireCode(phoneToken);
  const expiredVerify = await verifyCode(phoneToken, phoneMock.code);
  check(
    "phone code after 45 seconds is rejected by the server",
    expiredVerify.response.status === 400 &&
      expiredVerify.body?.code === "OTP_EXPIRED" &&
      !hasSessionCookie(expiredVerify.cookie) &&
      Boolean(getMockCode(e164(primary.phone))),
    { status: expiredVerify.response.status, body: expiredVerify.body },
  );

  // 6. Resend calls Twilio again, returns no code, and resets the code window.
  await makeResendAvailable(phoneToken);
  const resend = await resendCode(phoneToken);
  const resentPhoneCode = getMockCode(e164(primary.phone));
  check(
    "phone resend after cooldown creates a new Twilio code without exposing it",
    resend.response.ok &&
      resend.body?.expiresInSeconds === 45 &&
      typeof resend.body?.challengeToken !== "string" &&
      resend.body?.code === undefined &&
      /^\d{6}$/.test(resentPhoneCode ?? "") &&
      !JSON.stringify(resend.body).includes(resentPhoneCode ?? "___"),
    { status: resend.response.status, body: resend.body, hasNewCode: Boolean(resentPhoneCode) },
  );
  const challengeAfterResend = await getChallenge(phoneToken);
  check(
    "resend resets the attempt counter for the new code",
    challengeAfterResend?.attemptCount === 0,
    challengeAfterResend,
  );

  // 7. Correct Twilio code logs in and creates a real session.
  const successVerify = await verifyCode(phoneToken, resentPhoneCode);
  const phoneSessionCookie = successVerify.cookie;
  check(
    "correct phone code creates a session without exposing a code",
    successVerify.response.ok &&
      hasSessionCookie(phoneSessionCookie) &&
      successVerify.body?.code === undefined,
    { status: successVerify.response.status, cookie: Boolean(phoneSessionCookie), body: successVerify.body },
  );
  const me = await request("/api/account/me", { headers: { cookie: phoneSessionCookie } });
  check(
    "phone session can access a protected route",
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
  check(
    "used phone challenge is deleted and cannot be replayed",
    (await getChallenge(phoneToken)) === null,
    await getChallenge(phoneToken),
  );

  // 8. Twilio send failure deletes the challenge and returns a clear message.
  updateMockState((state) => {
    state.failSendNext = true;
  });
  const failedSend = await requestCode({ phoneNumber: e164(primary.phone) });
  check(
    "Twilio send failure returns a clear error message without a challenge",
    failedSend.response.status >= 500 &&
      failedSend.body?.code === "SEND_FAILED" &&
      typeof failedSend.body?.error === "string" &&
      failedSend.body.error.toLowerCase().includes("could not send") &&
      failedSend.body?.challengeToken === undefined,
    { status: failedSend.response.status, body: failedSend.body },
  );

  // 9. Five wrong attempts are allowed per code; the sixth is blocked.
  const secondarySignup = await signup(secondary);
  if (secondarySignup.body?.user?.id) createdUserIds.push(secondarySignup.body.user.id);
  check(
    "second test account signs up with phone",
    secondarySignup.response.ok,
    { status: secondarySignup.response.status, body: secondarySignup.body },
  );

  const secondRequest = await requestCode({ phoneNumber: e164(secondary.phone) });
  const secondToken = secondRequest.body?.challengeToken;
  const secondMockCode = getMockCode(e164(secondary.phone));
  const secondWrongCode = wrongSixDigitCode(secondMockCode);
  let attemptsOk = true;
  const attemptStatuses = [];
  for (let attempt = 1; attempt <= 5; attempt++) {
    const result = await verifyCode(secondToken, secondWrongCode);
    attemptStatuses.push(result.body?.code || result.response.status);
    if (
      result.response.status !== 400 ||
      result.body?.code !== "INVALID_OTP" ||
      hasSessionCookie(result.cookie)
    ) {
      attemptsOk = false;
    }
  }
  const sixthAttempt = await verifyCode(secondToken, secondWrongCode);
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
      statuses: [
        resend1.response.status,
        resend2.response.status,
        resend3.response.status,
        resend4.response.status,
      ],
      lastBody: resend4.body,
    },
  );

  // 11. Email login uses Twilio Verify email channel and requires password + code.
  const badEmailPassword = await requestCode(
    { email: primary.email },
    "WrongPassword123!",
  );
  check(
    "wrong email password does not send a code",
    badEmailPassword.response.status === 401 &&
      badEmailPassword.body?.error === "Invalid email or password" &&
      !getMockCode(primary.email),
    { status: badEmailPassword.response.status, body: badEmailPassword.body },
  );

  const emailRequest = await requestCode({ email: `  ${primary.email.toUpperCase()}  ` });
  const emailToken = emailRequest.body?.challengeToken;
  const emailMock = getMockVerification(primary.email);
  const emailChallenge = emailToken ? await getChallenge(emailToken) : null;
  check(
    "correct email and password sends a Twilio Verify email code",
    emailRequest.response.ok &&
      typeof emailToken === "string" &&
      emailRequest.body?.expiresInSeconds === 45 &&
      emailMock?.channel === "email" &&
      emailMock?.to === primary.email &&
      /^\d{6}$/.test(emailMock?.code ?? "") &&
      emailChallenge?.channel === "email" &&
      emailChallenge?.identifier === primary.email,
    { status: emailRequest.response.status, body: emailRequest.body, emailMock: Boolean(emailMock) },
  );
  check(
    "email code is never returned to the browser",
    emailRequest.body?.code === undefined &&
      !JSON.stringify(emailRequest.body).includes(emailMock?.code ?? "___"),
    { body: emailRequest.body },
  );

  const emailWrongPassword = await verifyCode(
    emailToken,
    emailMock.code,
    "WrongPassword123!",
  );
  check(
    "email verify with wrong password is rejected without a session",
    emailWrongPassword.response.status === 401 &&
      !hasSessionCookie(emailWrongPassword.cookie),
    { status: emailWrongPassword.response.status, body: emailWrongPassword.body },
  );

  const emailWrongCode = await verifyCode(emailToken, wrongSixDigitCode(emailMock.code));
  check(
    "wrong email code is rejected without a session",
    emailWrongCode.response.status === 400 &&
      emailWrongCode.body?.code === "INVALID_OTP" &&
      !hasSessionCookie(emailWrongCode.cookie),
    { status: emailWrongCode.response.status, body: emailWrongCode.body },
  );

  await expireCode(emailToken);
  const emailExpired = await verifyCode(emailToken, emailMock.code);
  check(
    "email code after 45 seconds is rejected by the server",
    emailExpired.response.status === 400 &&
      emailExpired.body?.code === "OTP_EXPIRED" &&
      !hasSessionCookie(emailExpired.cookie),
    { status: emailExpired.response.status, body: emailExpired.body },
  );

  await makeResendAvailable(emailToken);
  const emailResend = await resendCode(emailToken);
  const resentEmailCode = getMockCode(primary.email);
  check(
    "email resend creates a new Twilio code without exposing it",
    emailResend.response.ok &&
      emailResend.body?.expiresInSeconds === 45 &&
      /^\d{6}$/.test(resentEmailCode ?? "") &&
      !JSON.stringify(emailResend.body).includes(resentEmailCode ?? "___"),
    { status: emailResend.response.status, body: emailResend.body },
  );

  const emailSuccess = await verifyCode(emailToken, resentEmailCode);
  check(
    "correct email code creates a session",
    emailSuccess.response.ok &&
      hasSessionCookie(emailSuccess.cookie) &&
      emailSuccess.body?.code === undefined,
    { status: emailSuccess.response.status, cookie: Boolean(emailSuccess.cookie), body: emailSuccess.body },
  );
  const emailMe = await request("/api/account/me", {
    headers: { cookie: emailSuccess.cookie },
  });
  check(
    "email session can access a protected route",
    emailMe.response.ok && emailMe.body?.user?.email === primary.email,
    { status: emailMe.response.status, body: emailMe.body },
  );
  check(
    "used email challenge is deleted and cannot be replayed",
    (await getChallenge(emailToken)) === null &&
      (await verifyCode(emailToken, resentEmailCode)).response.status >= 400,
    { challenge: await getChallenge(emailToken) },
  );

  // 12. Email attempts are also capped at five.
  const secondaryEmailRequest = await requestCode({ email: secondary.email });
  const secondaryEmailToken = secondaryEmailRequest.body?.challengeToken;
  const secondaryEmailCode = getMockCode(secondary.email);
  const secondaryEmailWrongCode = wrongSixDigitCode(secondaryEmailCode);
  let emailAttemptsOk = true;
  const emailAttemptStatuses = [];
  for (let attempt = 1; attempt <= 5; attempt++) {
    const result = await verifyCode(secondaryEmailToken, secondaryEmailWrongCode);
    emailAttemptStatuses.push(result.body?.code || result.response.status);
    if (
      result.response.status !== 400 ||
      result.body?.code !== "INVALID_OTP" ||
      hasSessionCookie(result.cookie)
    ) {
      emailAttemptsOk = false;
    }
  }
  const emailSixth = await verifyCode(secondaryEmailToken, secondaryEmailWrongCode);
  emailAttemptStatuses.push(emailSixth.body?.code || emailSixth.response.status);
  check(
    "five wrong email code attempts are allowed and the sixth is blocked",
    emailAttemptsOk &&
      emailSixth.response.status === 403 &&
      emailSixth.body?.code === "TOO_MANY_ATTEMPTS" &&
      !hasSessionCookie(emailSixth.cookie),
    { statuses: emailAttemptStatuses },
  );
} finally {
  await cleanup();
  await pool.end();
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
