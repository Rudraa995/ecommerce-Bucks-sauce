# Twilio Verify Login Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace locally generated login OTPs with real Twilio Verify SMS and email codes for phone/email login while preserving the existing 45-second expiry, 5 attempts, 3 resends, password + code session rule, and UI design.

**Architecture:** Keep the existing password-verified opaque challenge flow. Phone OTP send/check runs through Better Auth's `phoneNumber` plugin `sendOTP`/`verifyOTP` hooks backed by Twilio Verify. Email uses the same challenge table and Twilio Verify email channel, then creates the session through Better Auth's `signInEmail` after both password and Twilio check succeed.

**Tech Stack:** Next.js 15 App Router, Better Auth 1.7.32, PostgreSQL (`pg`), `twilio` Node SDK, TypeScript, Playwright smoke browser test (machine-local), existing Node smoke scripts.

**Spec:** `docs/superpowers/specs/2026-12-31-twilio-verify-login-design.md`

## Global Constraints

- Install `twilio` and import it only in server modules/routes.
- Never generate or return OTP codes locally; Twilio Verify generates them.
- 45-second code lifetime measured from server-stored send time; reject later codes.
- Maximum 5 verification attempts per code; maximum 3 resends per challenge with 45-second cooldown.
- Create sessions only after valid password and Twilio verification check.
- Show a clear browser message and log the Twilio error code when sending fails.
- Login phone + email verification only; spec says signup unchanged and username login stays password-only.
- Do not change UI layout, colors, inputs, fonts, or existing design.

## Review Focus

- Twilio send failure (bad credentials, missing config, network/provider error): log the Twilio code, show a clear message, and do not leave a reusable challenge behind.
- Missing/invalid Twilio environment values: return a clear failure and never fall back to a locally generated code.
- Email input with different casing/trailing spaces: normalize to the stored account email before lookup and Twilio create/check calls.
- Verify request after 45 seconds but before challenge expiry: reject with `OTP_EXPIRED` even if Twilio would still accept the code.
- Resend during cooldown or after 3 resends: reject without calling Twilio or resetting attempts incorrectly.

---

### Task 1: Install Twilio and add server-only Verify module

**Files:**
- Modify: `package.json`, `package-lock.json`
- Create: `lib/twilio-verify.ts`
- Modify: `.env.example`
- Create: `scripts/verify-twilio-module.mjs` (unit-level smoke test with injected fake SDK client)

**Interfaces:**
- Consumes: `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_VERIFY_SERVICE_SID` env vars.
- Produces:
  - `type VerifyChannel = "sms" | "email"`
  - `sendVerification(to: string, channel: VerifyChannel): Promise<void>`
  - `checkVerification(to: string, code: string): Promise<boolean>`
  - `TwilioVerifyError` with `code?: string | number`, `status?: number`
  - `setTwilioVerifyClientForTests(factory: (() => TwilioVerifyClient) | null): void` (server test seam only; default factory creates the real Twilio client lazily).

- [ ] **Step 1: Install the Twilio SDK** with `npm install twilio`; confirm it appears in `dependencies`, not client bundles.
- [ ] **Step 2: Write the failing module smoke test** asserting fake-client behavior: SMS create uses `channel: "sms"` and E.164 `to`; email create uses `channel: "email"`; check returns true only for `status === "approved"`; Twilio errors become `TwilioVerifyError` and log the Twilio code.
- [ ] **Step 3: Implement `lib/twilio-verify.ts`** using `twilio` SDK:
  - Missing env throws `TwilioVerifyError` with a clear config message.
  - `client.verify.v2.services(serviceSid).verifications.create({ to, channel })`.
  - `client.verify.v2.services(serviceSid).verificationChecks.create({ to, code })`; return `status === "approved"`.
  - Catch Twilio errors, extract `code`, `status`, `message`, log `Twilio Verify error <code>: <message>`, rethrow `TwilioVerifyError`.
- [ ] **Step 4: Run the module smoke test** and verify pass.
- [ ] **Step 5: Document keys in `.env.example` and `.env.local` placeholders** (`TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_VERIFY_SERVICE_SID`) without committing real secrets.

### Task 2: Generalize challenge storage and wire Twilio into server flows

**Files:**
- Modify: `scripts/migrate-auth.mjs`
- Modify: `lib/phone-auth.ts` (or split challenge helpers into `lib/login-challenge.ts`)
- Modify: `lib/auth.ts`
- Modify: `app/api/phone-login/request/route.ts`
- Modify: `app/api/phone-login/resend/route.ts`
- Modify: `app/api/phone-login/verify/route.ts`
- Modify: `scripts/verify-phone-auth.mjs`
- Create: `scripts/verify-email-login-auth.mjs` (or extend phone auth smoke test to cover email)

**Interfaces:**
- Consumes Task 1 `sendVerification`, `checkVerification`, `TwilioVerifyError`.
- Produces:
  - `LoginChannel = "phone" | "email"`
  - Challenge row: `id`, `user_id`, `channel`, `identifier`, `expires_at`, `last_sent_at`, `send_count`, `attempt_count`, `created_at`.
  - `findUserByEmail(email: string): Promise<LoginUser | null>` (case-insensitive lookup; returns stored email).
  - Request route accepts `{ phoneNumber?, email?, password }` and still returns `{ challengeToken, expiresInSeconds: 45, resendAfterSeconds: 45, resendRemaining }` with no code.
  - Resend/verify routes unchanged shape `{ challengeToken, password, code }` and same cookie behavior.

- [ ] **Step 1: Update migration script** to create `login_challenge` with the columns above and indexes, and run `npm run auth:migrate`. Verify table/columns with the DB check script; keep old `phone_login_challenge` unused or drop only if safe.
- [ ] **Step 2: Write failing API test** for phone Twilio flow using the Twilio module test seam/mock (or a local mock Verify endpoint if SDK supports base URL): request sends SMS only after valid password; verify checks Twilio; wrong password/code rejected; expiry, 5 attempts, resend cap/cooldown, no code returned, session only after both. Add email cases: request sends email channel; wrong password rejects; wrong/expired codes reject; 5-attempt limit; resend; correct code creates session and redirects to authenticated; username login unchanged.
- [ ] **Step 3: Update `lib/auth.ts` phoneNumber plugin**:
  - `sendOTP: async ({ phoneNumber }) => sendVerification(phoneNumber, "sms")` (ignore plugin-generated code).
  - `verifyOTP: async ({ phoneNumber, code }) => checkVerification(phoneNumber, code)`.
  - Keep `expiresIn: 45`, `allowedAttempts: 5`, `otpLength: 6` config; route enforces expiry/attempts because custom `verifyOTP` bypasses plugin local counter.
- [ ] **Step 4: Generalize challenge helpers** to create/get/delete/login challenge by channel+identifier, enforce 45s `last_sent_at` expiry, 5 `attempt_count`, reset attempts on resend, and mark resent atomically.
- [ ] **Step 5: Update request route**:
  - Accept phone or email; normalize phone to E.164 or lowercase-trim email.
  - Find user by phone/email and verify password before creating challenge or sending.
  - Phone: call `auth.api.sendPhoneNumberOTP` (plugin sends via Twilio). Email: call `sendVerification(email, "email")`.
  - On Twilio failure: delete challenge, log Twilio code, return 502 `{ error: "Could not send verification code. Please try again.", code: "SEND_FAILED" }`.
- [ ] **Step 6: Update resend route** to use challenge channel/identifier; enforce cooldown/cap before Twilio; call plugin send for phone or Twilio email create; restore challenge metadata on failure; clear message on failure.
- [ ] **Step 7: Update verify route**:
  - Validate 6-digit code format; look up challenge/user; reject if challenge expired, identifier mismatch, or `last_sent_at + 45s` passed (`OTP_EXPIRED`).
  - Re-check password; reject if attempt_count >= 5 (`TOO_MANY_ATTEMPTS`).
  - Phone: call `auth.api.verifyPhoneNumber` with `disableSession: true` (uses `verifyOTP` Twilio check). Email: call `checkVerification(email, code)`.
  - On false/invalid: increment attempt_count (transactionally-ish), return `INVALID_OTP`; on provider error log code and return 502/500 clear message.
  - On success: phone create session via `signInPhoneNumber`; email create session via `signInEmail` (`returnHeaders`), copy set-cookie headers; delete challenge; return user body.
- [ ] **Step 8: Run API smoke tests** for phone + email + existing auth; verify pass.

### Task 3: Login UI for phone + email and verification

**Files:**
- Modify: `components/login-form.tsx`
- Modify: `lib/phone-utils.ts` (add `parseLoginIdentifier` or email detection helper if useful)
- Test: machine-local Playwright UI script (existing pattern) covering phone/email UI.

**Interfaces:**
- Consumes `/api/phone-login/request` with `{ phoneNumber, password }` or `{ email, password }`; existing resend/verify endpoints.
- Produces no visual design changes; button label `Send verification code` for valid phone or email; OTP panel helper copy distinguishes phone vs email.

- [ ] **Step 1: Update identifier classification** so a valid email triggers verification flow alongside phone; username still password-only with `Login`.
- [ ] **Step 2: Update request body** to send `phoneNumber` for phone and `email` for email.
- [ ] **Step 3: Keep same OTP card/boxes/countdown/verify/resend behavior and styles**; adjust helper text to say code sent to phone or email.
- [ ] **Step 4: Show clear send-failure error** (from server `error` message) in existing alert style; reset verification on identifier/password edits.
- [ ] **Step 5: Run browser UI test** for phone and email: button switching, wrong password, OTP panel, focus/paste/backspace, expiry, resend, wrong code, correct code redirect, username login unchanged.

### Task 4: Full verification

- [ ] Run `npx tsc --noEmit`.
- [ ] Run `npm run build`.
- [ ] Restart production server on `http://localhost:3000`.
- [ ] Run `node scripts/verify-auth-api.mjs http://localhost:3000`.
- [ ] Run `node scripts/verify-phone-auth.mjs http://localhost:3000`.
- [ ] Run email verification API smoke test.
- [ ] Run browser UI smoke test (phone + email + username).
- [ ] Confirm no test users/verifications/challenges remain; confirm migration tables/columns.
