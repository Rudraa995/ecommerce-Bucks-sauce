# TextBee SMS login design

## Intent

Replace Twilio Verify with TextBee for phone login OTP delivery and return
phone OTP generation/verification to Better Auth's own phone-number plugin.
Remove all Twilio Verify code and dependencies. Keep the current UI design.

## Scope

- Phone login only:
  - Verify phone + password first.
  - Let Better Auth's phoneNumber plugin generate the 6-digit code and store
    its own verification record with 45-second expiry and 5 allowed attempts.
  - Send that code with a server-side POST to
    `https://api.textbee.dev/api/v1/gateway/send-sms`, header
    `x-api-key: process.env.TEXTBEE_API_KEY`, JSON body:
    `{ "recipients": ["+91XXXXXXXXXX"], "message": "Your login code is 123456. It expires in 45 seconds." }`
  - Verify with Better Auth's own verification (no custom `verifyOTP` Twilio
    hook), then create the session only after password + code succeed.
- Keep existing password-first challenge, 45-second expiry, 5 attempts,
  3 resends, 45-second resend cooldown, and session-only-after-both rules.
- Keep UI layout/styles exactly as-is. Phone login still uses the existing OTP
  panel and countdown/resend controls.
- Email login returns to password-only Better Auth login. Email no longer
  triggers **Send verification code**; invalid email/password shows the
  existing login error. Unblock `/api/auth/sign-in/email` for this.
- Username login stays password-only and unchanged.
- Remove `lib/twilio-verify.ts`, `twilio` dependency, Twilio next config entry,
  Twilio mock/unit scripts, and Twilio env documentation. Replace env docs
  with `TEXTBEE_API_KEY`.

## Error handling

- Missing `TEXTBEE_API_KEY` or non-2xx TextBee response throws a clear
  server-only error.
- Server logs record the failure status/provider error with any 6-digit login
  code redacted. Logs never include the OTP or the full TextBee message body.
- API returns a clear user-facing send failure message; the failed challenge
  is removed so it cannot be reused.
- Request/resend responses never return the OTP to the browser.

## Testing

- Unit-test the TextBee sender with injected fake fetch:
  exact URL, `x-api-key` header, JSON recipients/message, failure logging with
  code redacted, missing key failure.
- API smoke test with a local fetch mock for `api.textbee.dev`:
  password check before send, Better Auth generates/stores code, SMS payload
  exact, verify via Better Auth, 45-second expiry, 5 attempts, resend
  cooldown/cap, send failure message, no code exposed, session after success,
  blocked unsafe phone plugin routes, email password-only login restored,
  username login unchanged.
- Browser UI test: same phone OTP UI behavior (button, panel, expiry, resend,
  wrong/correct code), email shows `Login` and signs in password-only, username
  unchanged.
- Run TypeScript check, production build, API tests, browser tests, and clean
  up test records.
