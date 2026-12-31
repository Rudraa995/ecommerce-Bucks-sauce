# Bucks Sauce E-Commerce

Bucks Sauce is a Next.js e-commerce application with product browsing, cart, checkout, user accounts, and a secure phone/email login flow. Login uses a password plus a one-time verification code. The code is sent to the user’s registered phone by SMS and to the user’s registered email at the same time.

## Features

- Product catalog with shop, product details, store, wholesale, about, and contact pages.
- Cart with persistent cart items.
- Checkout page with delivery address, payment method selection, UPI app popup, QR code popup, and order saving.
- User signup with required unique phone number.
- Login with phone number, email, or username.
- Password plus 6-digit OTP login for phone and email identifiers.
- OTP is sent to both the user’s registered phone (SMS) and registered email.
- 45-second server-side OTP expiry.
- 5 verification attempts per code.
- 3 resends with a 45-second cooldown.
- Session is created only after both password and OTP verification succeed.
- Account chip in the navbar shows the logged-in user’s display name.
- Checkout delivery address shows the user’s registered mobile number as a read-only field.
- UPI payment popup with Google Pay, PhonePe, Paytm, and QR code scanning.

## Tech Stack

- Next.js 15 (App Router)
- React 19
- TypeScript
- Tailwind CSS
- Better Auth
- PostgreSQL via `pg`
- TextBee SMS gateway
- Nodemailer with Gmail SMTP
- Leaflet / React Leaflet for maps

## Project Structure

```text
app/
  api/
    account/me/          Current user endpoint
    auth/[...all]/       Better Auth handler with blocked unsafe routes
    cart/                Cart API
    orders/              Order saving API
    phone-login/         Password-gated OTP request, resend, verify
    reverse-geocode/     Reverse geocoding helper
    signup/              Custom signup with phone validation
  checkout/              Checkout page
  login/                 Login page
  shop/                  Product pages
  signup/                Signup page
  store/, about/, contact/, wholesale/
components/
  checkout-form.tsx      Checkout UI and UPI/QR popups
  login-form.tsx         Phone/email/username login and OTP panel
  signup-form.tsx        Signup UI with phone field
  site-header.tsx        Navbar and account chip
  account-chip.tsx       Logged-in account display
  auth-provider.tsx      Client auth context
lib/
  auth.ts                Better Auth configuration
  auth-client.ts         Better Auth client
  auth-server.ts         Server auth helpers
  email.ts               Gmail/SMTP email sender
  phone-auth.ts          Challenge storage and verification helpers
  phone-utils.ts         Phone/email identifier helpers
  textbee.ts             TextBee SMS sender
scripts/
  migrate-auth.mjs       Database migration
  verify-auth-api.mjs    Email/username/JWT auth smoke test
  verify-phone-auth.mjs  Phone login OTP smoke test
  textbee-mock.cjs       Test-only TextBee fetch mock
  email-mock.cjs         Test-only email sender mock
public/
  images/processed/      Product and QR code images
```

## Prerequisites

- Node.js 20 or newer
- npm
- PostgreSQL database, such as Neon
- TextBee account with an enabled Android device for SMS
- Gmail account with an app password for email OTP

## Environment Variables

Copy `.env.example` to `.env` and fill in the values. Also create `.env.local` for local overrides.

Required variables:

```env
BETTER_AUTH_SECRET=generate-a-random-secret-at-least-32-characters
BETTER_AUTH_URL=http://localhost:3000
DATABASE_URL=postgresql://...

TEXTBEE_API_KEY=your_textbee_api_key

GMAIL_USER=your_sender@gmail.com
GMAIL_APP_PASSWORD=your_gmail_app_password
EMAIL_FROM=your_sender@gmail.com
```

Notes:

- `BETTER_AUTH_URL` must match the URL where the app runs.
- `.env.local` is gitignored and should contain real secrets.
- `GMAIL_USER` is the fixed sender account, not the user’s login email.
- TextBee requires an enabled Android device with SMS permission. Without one, SMS sending fails with `No enabled device found`.

## Database Setup

Run the migration:

```bash
npm run auth:migrate
```

This creates Better Auth tables plus the `login_challenge` table used for OTP login challenges.

## Installation

```bash
npm install
```

## Running the App

Development:

```bash
npm run dev
```

Production build and start:

```bash
npm run build
npm run start
```

The app runs at `http://localhost:3000` by default.

## Authentication

### Signup

- Signup requires a unique phone number.
- The phone is stored in E.164 format as `+91XXXXXXXXXX`.
- Email is also required.
- Signup does not automatically log the user in.

### Login

Supported identifiers:

- Phone number: 10 digits or `+91` followed by 10 digits.
- Email address.
- Username.

Flow for phone or email:

1. User enters identifier and password.
2. The server verifies the password first.
3. Better Auth’s phone-number plugin generates one 6-digit OTP.
4. The same OTP is sent by:
   - SMS to the user’s registered phone using TextBee.
   - Email to the user’s registered email using Gmail SMTP.
5. The user enters the 6-digit code.
6. The server verifies the password again and checks the OTP with Better Auth.
7. A session is created only after both password and OTP are valid.

Security rules:

- OTP expires after 45 seconds.
- Maximum 5 incorrect attempts per code.
- Maximum 3 resends per challenge.
- 45-second resend cooldown.
- The OTP is never returned to the browser.
- Unsafe Better Auth phone plugin routes are blocked.

Username login remains password-only.

## Checkout

- Checkout is protected and requires login.
- Delivery address includes the user’s registered mobile number as a read-only field.
- Payment method selection includes card, UPI, and QR code options.
- Orders are saved through `/api/orders`.
- Online payment is not fully connected yet; the checkout shows a notice after saving an order.

## Scripts

```bash
npm run dev          # Start development server
npm run build        # Create production build
npm run start        # Start production server
npm run lint         # Run lint checks
npm run auth:migrate # Apply database migrations
```

Smoke tests:

```bash
node scripts/verify-auth-api.mjs http://localhost:3000
node scripts/verify-phone-auth.mjs http://localhost:3000
node scripts/verify-textbee-module.mjs
```

The phone smoke test requires `TEXTBEE_MOCK_STATE_FILE` and runs against a server started with the TextBee mock.

## Environment and Secrets

- Never commit `.env` or `.env.local`.
- Keep `BETTER_AUTH_SECRET` long and random.
- Keep `TEXTBEE_API_KEY`, `GMAIL_APP_PASSWORD`, and database credentials secret.
- Rotate credentials if they are exposed.

## Troubleshooting

- `Could not send verification code`: check TextBee device status, SMS permission, battery optimization, and email verification.
- TextBee `No enabled device found`: register and enable an Android device in TextBee.
- Gmail SMTP `Username and Password not accepted`: use a Gmail app password, not the normal account password.
- `INVALID_ORIGIN`: use `http://localhost:3000` for local testing.
- Database connection errors: verify `DATABASE_URL` and run `npm run auth:migrate`.

## License

See `LICENSE`.