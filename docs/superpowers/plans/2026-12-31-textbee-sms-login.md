# TextBee SMS Login Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace Twilio Verify with TextBee SMS using Better Auth's own phone OTP generation/verification, keep phone login security and UI, and return email login to password-only.

**Architecture:** Better Auth's `phoneNumber` plugin generates and verifies the 6-digit code. Its `sendOTP` hook passes the plugin-generated code to a server-only TextBee sender that POSTs to the TextBee gateway. Existing password-verified challenge routes still gate code sends, resend limits, and session creation. Email login uses Better Auth's normal email/password sign-in again.

**Tech Stack:** Next.js 15, Better Auth 1.7.32, PostgreSQL `pg`, Node fetch, existing Node smoke scripts, Playwright UI smoke test.

**Spec:** `docs/superpowers/specs/2026-12-31-textbee-sms-login-design.md`

## Global Constraints

- Server POST must be exactly `https://api.textbee.dev/api/v1/gateway/send-sms`.
- Header: `x-api-key: process.env.TEXTBEE_API_KEY`.
- JSON body: `{ "recipients": ["+91XXXXXXXXXX"], "message": "Your login code is 123456. It expires in 45 seconds." }`.
- Remove `twilio` dependency and all Twilio Verify code/scripts/env docs.
- Use Better Auth's generated code and its own verification; no `verifyOTP` custom hook.
- Keep 45-second expiry, password-first check, 5 attempts, 3 resends, 45-second resend cooldown, and session only after password + code.
- Never return the code in API responses; failure logs must not contain the code.
- Do not change UI design; email login returns to password-only and username stays password-only.

## Review Focus

- TextBee send failure/missing key must return a clear message and never leak the code in logs or errors.
- Exact request URL, header, recipients array, and message wording must match the spec.
- Request/resend must not send SMS before the phone + password check succeeds.
- Wrong codes must be counted by both the route and Better Auth; the 6th attempt must be rejected without creating a session.
- Email login must work again through Better Auth password-only sign-in after removing email OTP.

---

### Task 1: Add TextBee sender module and unit test

**Files:**
- Create: `lib/textbee.ts`
- Create: `scripts/verify-textbee-module.mjs`
- Modify: `.env.example`, `.env.local`
- Modify: `package.json`, `package-lock.json`, `next.config.ts` (remove Twilio)
- Delete: `lib/twilio-verify.ts`, `scripts/twilio-mock.cjs`, `scripts/verify-twilio-module.mjs`

**Interfaces:**
- `class TextBeeError extends Error { status?: number }`
- `type TextBeeDeps = { fetchImpl?: typeof fetch; apiKey?: string }`
- `async function sendLoginCode(phone: string, code: string, deps?: TextBeeDeps): Promise<void>`
- `function redactCode(text: string, code: string): string`

- [ ] Run `npm uninstall twilio`; remove `"twilio"` from `next.config.ts` `serverExternalPackages`; replace Twilio env block with `TEXTBEE_API_KEY=` in `.env.example` and blank key in `.env.local`.
- [ ] Write `scripts/verify-textbee-module.mjs` first asserting exact fetch request, message wording, missing-key failure, and non-2xx failure logging where the code is replaced with `[redacted]`. Run it and see it fail because `lib/textbee.ts` is missing.
- [ ] Implement `lib/textbee.ts` with default env key and global fetch; log failures without code; throw `TextBeeError`.
- [ ] Run `node scripts/verify-textbee-module.mjs` and verify pass.

### Task 2: Wire Better Auth OTP + TextBee, restore email password login, remove Twilio routes

**Files:**
- Modify: `lib/auth.ts`, `app/api/auth/[...all]/route.ts`, `lib/phone-auth.ts`
- Modify: `app/api/phone-login/request/route.ts`, `resend/route.ts`, `verify/route.ts`
- Modify: `components/login-form.tsx`
- Delete: Twilio references from tests/imports

**Interfaces:**
- `lib/auth.ts` phone plugin `sendOTP: async ({ phoneNumber, code }) => sendLoginCode(phoneNumber, code)`; no `verifyOTP`.
- Request route calls `auth.api.sendPhoneNumberOTP({ body: { phoneNumber }, headers: request.headers })` after phone + password verification and challenge creation.
- Resend route calls the same API after cooldown/resend-cap update.
- Verify route calls `auth.api.verifyPhoneNumber({ body: { phoneNumber, code, disableSession: true }, headers })` then `signInPhoneNumber`.
- Login form triggers `/api/phone-login/request` only for phone; email uses `authClient.signIn.email`, username uses `authClient.signIn.username`; phone-only OTP helper text/button.

- [ ] Update `lib/auth.ts` to import `sendLoginCode`, remove Twilio import/`verifyOTP`, keep plugin expiry/attempts/validator.
- [ ] Update request/resend/verify routes to call Better Auth's phone OTP APIs and TextBee hook; preserve existing challenge password/expiry/attempt/resend checks; on failures delete/restore challenge, log sanitized error without code, return clear `SEND_FAILED`/`RESEND_FAILED`.
- [ ] Remove email blocking from `/api/auth/[...all]`; remove unused email credential helpers from `lib/phone-auth.ts` if no longer referenced.
- [ ] Update `components/login-form.tsx`: email shows `Login` and uses `authClient.signIn.email`; phone still uses OTP panel; helper copy returns to phone-only; visual classes/layout unchanged.
- [ ] Delete Twilio wrapper/mock scripts and run `rg -i twilio` to confirm no source/dependency/config references remain (historical docs are okay to remove too if desired).

### Task 3: Replace test harness with TextBee mock + update API/UI tests

**Files:**
- Create: `scripts/textbee-mock.cjs`
- Modify: `scripts/verify-phone-auth.mjs`
- Modify: `scripts/verify-auth-api.mjs`
- Modify machine-local UI smoke script `C:\Users\aryan\AppData\Local\Temp\opencode\verify-phone-ui.mjs`

**Interfaces:**
- Preload mock intercepts exact TextBee URL, records `{ url, headers, body }` and code parsed from message in `TEXTBEE_MOCK_STATE_FILE`; supports `failNext`.
- `verify-phone-auth.mjs` requires `TEXTBEE_MOCK_STATE_FILE` and tests exact TextBee payload/header, Better Auth verification row, phone flow only, expiry/attempts/resends/failure, no code exposure.

- [ ] Write `scripts/textbee-mock.cjs` using `globalThis.fetch` interception for only `https://api.textbee.dev/api/v1/gateway/send-sms`; pass through all other fetches.
- [ ] Rewrite `scripts/verify-phone-auth.mjs` from Twilio mock to TextBee mock; remove email OTP cases; keep signup/blocked routes/password gate/expiry/attempts/resend/session/tests and check exact request payload and local Better Auth verification row.
- [ ] Restore `scripts/verify-auth-api.mjs` email login test to assert `/api/auth/sign-in/email` returns a session cookie.
- [ ] Update temp Playwright UI script to read phone code from TextBee mock state and test phone OTP UI plus email password-only login and username login.

### Task 4: Full verification and local cleanup

- [ ] Run `npx tsc --noEmit`.
- [ ] Run `npm run build`.
- [ ] Stop old server, start production server with TextBee fetch mock env (`TEXTBEE_MOCK_STATE_FILE`, `TEXTBEE_API_KEY=test-textbee-key`, `node --require ./scripts/textbee-mock.cjs ...`).
- [ ] Run module test, both API smoke scripts, and browser UI test; fix any failures.
- [ ] Clean test users/challenges/verification rows/mock state; restart normal server on port 3000.
- [ ] Confirm `.env.local` has `TEXTBEE_API_KEY=` placeholder only and no Twilio references remain in code/deps.
