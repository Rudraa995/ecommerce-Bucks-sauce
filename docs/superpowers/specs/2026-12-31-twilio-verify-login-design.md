# Twilio Verify login (phone + email) design

## Intent

Replace locally generated login OTPs with real Twilio Verify codes for both
mobile numbers and email addresses, while keeping the existing password +
code security model, 45-second server-side expiry, attempt/resend limits, and
current UI design.

## Scope

- Login only. Signup stays as-is (phone + email account creation, no OTP).
- Login identifier handling:
  - Phone number (10 digits or `+91` + 10 digits): password check, then Twilio
    Verify SMS (`channel: "sms"`), same OTP panel as today.
  - Email address: password check, then Twilio Verify email
    (`channel: "email"`), same OTP panel as today.
  - Username: stays password-only login.
- Button changes to **Send verification code** for phone or email; remains
  **Login** for username.
- No visual redesign: same fields, button, OTP boxes, countdown, Verify and
  Resend controls, and error styling. Only the OTP panel helper text adapts to
  say code was sent to phone or email.

## Approach (chosen: reuse Better Auth + challenge)

- Install `twilio` and use it only from server modules.
- Add `lib/twilio-verify.ts`:
  - Create verification (`channel: "sms"` or `"email"`).
  - Check verification (`status === "approved"`; treat pending/404 as invalid).
  - Wrap Twilio failures, log the Twilio error code/message on the server, and
    surface a clear generic message to the browser.
- Environment variables in `.env.local` (documented in `.env.example`):
  - `TWILIO_ACCOUNT_SID`
  - `TWILIO_AUTH_TOKEN`
  - `TWILIO_VERIFY_SERVICE_SID`
  - Email verification also requires the Twilio Verify service's email
    integration (SendGrid) configured in the Twilio console.
- Better Auth `phoneNumber` plugin:
  - `sendOTP` delegates to Twilio Verify create for the phone number and does
    not use the locally generated `code`.
  - `verifyOTP` delegates to Twilio Verify check.
- Generalize the transient challenge table to `login_challenge`:
  - `user_id`, `channel` (`phone` / `email`), `identifier`, challenge token
    hash, challenge expiry, `last_sent_at` (45-second code lifetime),
    `send_count` (3 resends max), `attempt_count` (5 attempts max per code),
    timestamps.
- Flow:
  1. Request route checks password on the server first. Only on success create
     a challenge and send the Twilio verification. Return challenge token and
     45-second countdown metadata; never return a code.
  2. Resend route enforces 45-second cooldown and max resend count, then asks
     Twilio to create a new verification; reset attempts for the new code.
  3. Verify route checks challenge token, server-side 45-second send window,
     password again, and attempt count before checking with Twilio.
     - Phone success marks phone verified through Better Auth's
       `verifyPhoneNumber` with session disabled, then creates the session via
       `signInPhoneNumber`.
     - Email success creates the session via `signInEmail`.
     - Session is created only after password + Twilio code both pass.
  4. Wrong code increments attempts; 6th check returns `TOO_MANY_ATTEMPTS`.
     Expired send window returns `OTP_EXPIRED` without accepting the code.
- If Twilio send fails, the challenge is removed/restored appropriately, the
  Twilio error code is logged server-side, and the UI displays a clear send
  failure message.

## Testing

- Update API smoke tests to cover phone + email request/resend/verify, password
  enforcement, expiry, 5-attempt limit, resend cap/cooldown, blocked Better Auth
  routes, no code exposure, and existing username login.
- Since live Twilio credentials are not in the repository, automated tests mock
  the Twilio Verify boundary; live SMS/email requires the `.env.local` keys and
  Twilio Verify service setup.
- Run TypeScript check, production build, existing auth smoke tests, and browser
  UI checks (same visual design).
