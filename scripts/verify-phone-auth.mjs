// End-to-end API smoke test for phone login using Better Auth's own OTP
// generated code and TextBee SMS delivery.
//
// Run against a server started with the TextBee mock, e.g.:
//   TEXTBEE_MOCK_STATE_FILE=... TEXTBEE_API_KEY=test-textbee-key \
//   node --require ./scripts/textbee-mock.cjs node_modules/next/dist/bin/next start -p 3000
// Then run: node scripts/verify-phone-auth.mjs http://localhost:3000
import { createHash, randomBytes } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { Pool } from "pg";

const baseUrl = process.argv[2] || process.env.AUTH_TEST_URL || "http://localhost:3000";
const mockStateFile = process.env.TEXTBEE_MOCK_STATE_FILE;
const textbeeApiKey = process.env.TEXTBEE_API_KEY || "test-textbee-key";
const textbeeEndpoint = "https://api.textbee.dev/api/v1/gateway/send-sms";

if (!mockStateFile) {
  console.error("TEXTBEE_MOCK_STATE_FILE is required to run this test.");
  process.exit(1);
}

const envText = readFileSync(new URL("../.env", import.meta.url), "utf8");
for (const line of envText.split(/\r?\n/)) {
  const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
  if (match) process.env[match[1]] = match[2].replace(/^['\"]|['\"]$/g, "");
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
    return { messages: {}, calls: [], failNext: false };
  }
}

function updateMockState(mutator) {
  const state = readMockState();
  mutator(state);
  writeFileSync(mockStateFile, JSON.stringify(state, null, 2));
}

function getMockCode(to) {
  return readMockState().messages?.[to]?.code ?? null;
}

function mockCallBody(call) {
  if (!call?.body) return {};
  if (typeof call.body === "string") {
    try {
      return JSON.parse(call.body);
    } catch {
      return {};
    }
  }
  return call.body;
}

function getMockCall(to) {
  const calls = readMockState().calls || [];
  return [...calls].reverse().find((call) => {
    return mockCallBody(call).recipients?.[0] === to;
  });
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

async function requestCode(phoneNumber, givenPassword = password) {
  return request("/api/phone-login/request", {
    method: "POST",
    body: JSON.stringify({ phoneNumber, password: givenPassword }),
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
    for (const phone of [primary.phone, secondary.phone]) {
      await pool.query("DELETE FROM verification WHERE identifier = $1", [
        `phone-number-otp-+91${phone}`,
      ]);
    }
    updateMockState((state) => {
      state.messages = state.messages || {};
      state.calls = state.calls || [];
      for (const phone of [primary.phone, secondary.phone]) {
        delete state.messages[`+91${phone}`];
      }
      state.calls = state.calls.filter((call) => {
        try {
          return ![`+91${primary.phone}`, `+91${secondary.phone}`].includes(
            JSON.parse(call.body || "{}").recipients?.[0],
          );
        } catch {
          return true;
        }
      });
      state.failNext = false;
    });
  } catch (error) {
    console.error("Cleanup warning:", error.message);
  }
}

updateMockState((state) => {
  state.messages = state.messages || {};
  state.calls = state.calls || [];
  state.failNext = false;
});

try {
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

  const badPasswordRequest = await requestCode(e164(primary.phone), "WrongPassword123!");
  check(
    "wrong phone password does not send a code",
    badPasswordRequest.response.status === 401 &&
      badPasswordRequest.body?.error === "Invalid phone number or password" &&
      getMockCode(e164(primary.phone)) === null,
    { status: badPasswordRequest.response.status, body: badPasswordRequest.body },
  );

  const unknownPhoneRequest = await requestCode("+919999999999");
  check(
    "unknown phone returns the same invalid credentials message",
    unknownPhoneRequest.response.status === 401 &&
      unknownPhoneRequest.body?.error === "Invalid phone number or password",
    { status: unknownPhoneRequest.response.status, body: unknownPhoneRequest.body },
  );

  const phoneRequest = await requestCode(e164(primary.phone));
  const phoneToken = phoneRequest.body?.challengeToken;
  const phoneCode = getMockCode(e164(primary.phone));
  const phoneCall = getMockCall(e164(primary.phone));
  const phoneChallenge = phoneToken ? await getChallenge(phoneToken) : null;
  const phoneCallBody =
    typeof phoneCall?.body === "string"
      ? (() => {
          try {
            return JSON.parse(phoneCall.body);
          } catch {
            return null;
          }
        })()
      : phoneCall?.body ?? null;

  check(
    "correct phone and password sends a TextBee SMS code",
    phoneRequest.response.ok &&
      typeof phoneToken === "string" &&
      phoneToken.length >= 20 &&
      phoneRequest.body?.expiresInSeconds === 45 &&
      /^\d{6}$/.test(phoneCode ?? "") &&
      phoneCall?.headers?.["x-api-key"] === textbeeApiKey &&
      phoneCall?.url === textbeeEndpoint &&
      phoneCallBody?.recipients?.[0] === e164(primary.phone) &&
      phoneCallBody?.message === `Your login code is ${phoneCode}. It expires in 45 seconds.` &&
      phoneChallenge?.expiresAt instanceof Date,
    {
      status: phoneRequest.response.status,
      body: phoneRequest.body,
      phoneCode: Boolean(phoneCode),
      debug: {
        callFound: Boolean(phoneCall),
        url: phoneCall?.url,
        header: phoneCall?.headers?.["x-api-key"],
        recipients: phoneCallBody?.recipients,
        message: phoneCallBody?.message,
        expectedMessage: `Your login code is ${phoneCode}. It expires in 45 seconds.`,
      },
    },
  );
  check(
    "verification code is never returned to the browser",
    phoneRequest.body?.code === undefined &&
      !JSON.stringify(phoneRequest.body).includes(phoneCode ?? "___"),
    { body: phoneRequest.body },
  );

  const verificationRows = await pool.query(
    'SELECT 1 FROM verification WHERE identifier = $1 LIMIT 1',
    [`phone-number-otp-${e164(primary.phone)}`],
  );
  check(
    "Better Auth stores its own phone verification row",
    verificationRows.rowCount === 1,
    { rowCount: verificationRows.rowCount },
  );

  const verifyWithoutChallenge = await request("/api/phone-login/verify", {
    method: "POST",
    body: JSON.stringify({
      code: phoneCode,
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

  const verifyWithWrongPassword = await verifyCode(phoneToken, phoneCode, "WrongPassword123!");
  check(
    "verify with wrong password is rejected and does not create a session",
    verifyWithWrongPassword.response.status === 401 &&
      !hasSessionCookie(verifyWithWrongPassword.cookie),
    { status: verifyWithWrongPassword.response.status, body: verifyWithWrongPassword.body },
  );

  const wrongCode = wrongSixDigitCode(phoneCode);
  const wrongCodeResult = await verifyCode(phoneToken, wrongCode);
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

  await expireCode(phoneToken);
  const expiredVerify = await verifyCode(phoneToken, phoneCode);
  check(
    "phone code after 45 seconds is rejected by the server",
    expiredVerify.response.status === 400 &&
      expiredVerify.body?.code === "OTP_EXPIRED" &&
      !hasSessionCookie(expiredVerify.cookie),
    { status: expiredVerify.response.status, body: expiredVerify.body },
  );

  await makeResendAvailable(phoneToken);
  const resend = await resendCode(phoneToken);
  const resentPhoneCode = getMockCode(e164(primary.phone));
  check(
    "phone resend after cooldown creates a new TextBee code without exposing it",
    resend.response.ok &&
      resend.body?.expiresInSeconds === 45 &&
      typeof resend.body?.challengeToken !== "string" &&
      resend.body?.code === undefined &&
      /^\d{6}$/.test(resentPhoneCode ?? "") &&
      !JSON.stringify(resend.body).includes(resentPhoneCode ?? "___"),
    {
      status: resend.response.status,
      body: resend.body,
      hasNewCode: Boolean(resentPhoneCode),
      debug: {
        ok: resend.response.ok,
        expires: resend.body?.expiresInSeconds,
        noChallengeToken: typeof resend.body?.challengeToken !== "string",
        noCode: resend.body?.code === undefined,
        newCode: /^\d{6}$/.test(resentPhoneCode ?? ""),
        bodyIncludesCode: JSON.stringify(resend.body).includes(resentPhoneCode ?? "___"),
      },
    },
  );

  const successVerify = await verifyCode(phoneToken, resentPhoneCode);
  const phoneSessionCookie = successVerify.cookie;
  check(
    "correct phone code creates a session without exposing a code",
    successVerify.response.ok &&
      hasSessionCookie(phoneSessionCookie) &&
      successVerify.body?.code === undefined,
    {
      status: successVerify.response.status,
      cookie: Boolean(phoneSessionCookie),
      body: successVerify.body,
      debug: {
        ok: successVerify.response.ok,
        hasCookie: hasSessionCookie(phoneSessionCookie),
        noCode: successVerify.body?.code === undefined,
      },
    },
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

  updateMockState((state) => {
    state.failNext = true;
  });
  const failedSend = await requestCode(e164(primary.phone));
  check(
    "TextBee send failure returns a clear error message without a challenge",
    failedSend.response.status >= 500 &&
      failedSend.body?.code === "SEND_FAILED" &&
      typeof failedSend.body?.error === "string" &&
      failedSend.body.error.toLowerCase().includes("could not send") &&
      failedSend.body?.challengeToken === undefined,
    { status: failedSend.response.status, body: failedSend.body },
  );

  const secondarySignup = await signup(secondary);
  if (secondarySignup.body?.user?.id) createdUserIds.push(secondarySignup.body.user.id);
  check(
    "second test account signs up with phone",
    secondarySignup.response.ok,
    { status: secondarySignup.response.status, body: secondarySignup.body },
  );

  const secondRequest = await requestCode(e164(secondary.phone));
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
} finally {
  await cleanup();
  await pool.end();
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
