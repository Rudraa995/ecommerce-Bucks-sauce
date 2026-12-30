# Bucks Sauce Authentication & JWT Design

## Intent

Add secure account signup, login, persistent sessions, JWT-backed authorization, gated form submissions, a protected checkout route, and a navbar account area to the existing Bucks Sauce Next.js storefront. The public site remains browsable without an account.

## Goals

- Signup with username, email, and password; show `account is created. please login` and then open the login page.
- Login with email OR username plus password; redirect to `next` when present, otherwise the home page.
- Persist login across visits (7-day Better Auth session, refreshed while active).
- Require authentication at the moment a visitor submits any site form or clicks PROCEED TO CHECKOUT.
- Protect `/checkout` server-side so direct URL access also redirects to `/login`.
- After login, show the user's username/email in a themed account chip beside the cart in desktop, compact, and mobile navigation, with logout.
- Use Better Auth with the username and JWT plugins, SQLite storage, hashed passwords, HttpOnly cookies, and JWT verification for bearer-protected API access.

## Non-goals

- No backend delivery for newsletter, contact, wholesale, or discount forms; after login their existing success behavior remains.
- No payment processing or real discount validation.
- No password reset, email verification, social login, or profile editing.
- No account-based cart merging; cart remains localStorage-backed.

## Anti-goals

- Do not block public pages or shopping/browsing.
- Do not expose session tokens or passwords to client JavaScript or logs.
- Do not fake authentication or store plaintext passwords.
- Do not break the existing cart, checkout layout, or `/store` work.

## Constraints

- Next.js 15 App Router + React 19, TypeScript, Tailwind, npm, Windows dev environment.
- Better Auth 1.7.x requires Node runtime for `better-sqlite3`; Edge middleware cannot query SQLite.
- Existing `SiteChrome`, `CartDrawer`, footer form, home wholesale form, contact form, checkout form/discount form must stay visually consistent.

## Approaches Considered

1. **Better Auth session cookie + JWT plugin (selected)** - Better Auth owns password hashing, session issuance, username login, and signed JWTs. SQLite stores users/sessions/JWKS. HttpOnly cookie persists login; JWT plugin signs tokens; JOSE verifies Bearer JWTs for protected API helpers. Standard, secure, least custom crypto.
2. **JWT-only stateless cookies** - fewer DB reads, but logout/revocation and username plugin still need DB, requiring custom token lifecycle. Rejected as riskier and non-idiomatic for Better Auth.
3. **External hosted auth/database** - adds deployment configuration and secrets the local project does not have. Rejected; SQLite keeps setup self-contained.

## Design

### Data and server auth

- `lib/auth.ts` creates the Better Auth instance with `better-sqlite3` at `data/auth.db` (directory auto-created, gitignored), secret/base URL from env with local fallback for development, `emailAndPassword` enabled (min 8 chars, `autoSignIn: false` so signup does not log the visitor in before the login step), `username()` and `jwt()` plugins, and JWT cookie cache.
- `app/api/auth/[...all]/route.ts` mounts Better Auth via `toNextJsHandler`.
- `lib/auth-server.ts` exposes `getSessionFromRequest(request)` (cookie or Bearer via Better Auth/JWT verification) and `requireUser(request)`.
- `npx @better-auth/cli migrate` (or equivalent) creates SQLite tables; `npm run auth:migrate` script documents it.
- `.env.example` documents `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, optional `AUTH_DB_PATH`; local `.env` is created with a generated secret and ignored by git.
- Next config marks `better-sqlite3` as a server external package.

### Client auth

- `lib/auth-client.ts` configures `createAuthClient` with `usernameClient()` and `jwtClient()`.
- `components/auth-provider.tsx` wraps the app inside `SiteChrome` and exposes `user`, `isPending`, `isAuthenticated`, `signOut`, and `isJwtReady` via `authClient.useSession()`.
- `useRequireAuth()` returns an async gate that confirms the live session with the auth server, routes to `/login?next=<current path>` without running the action when logged out, and allows the action when logged in.
- Navbar account chip uses provider state and updates immediately after sign-in/out. Logout calls `authClient.signOut()` and returns the user to the current public page (or home from protected checkout).

### Routes and forms

- `/signup`: client form (username, email, password, confirm optional omitted), Better Auth `signUp.email`; success shows exact lowercase message `account is created. please login`, then routes to `/login?registered=1&username=...` after a short delay. Login page shows the message/prefilled identifier.
- `/login`: single "Email or username" field + password. If input contains `@`, call `signIn.email`; otherwise `signIn.username`. On success route to sanitized `next` (same-origin relative path) or `/`. Show inline errors for invalid credentials/duplicates. Already-authenticated visitors are redirected away.
- Both auth pages are standalone themed screens (#100B06 background, cream #F5E4C7 accents, logo, visible link between login/signup, hidden site header/footer like checkout).
- `app/checkout/page.tsx` becomes a dynamic server component that calls `auth.api.getSession`; without a session it redirects to `/login?next=/checkout`; with a session it renders the existing checkout client component.
- `components/cart-drawer.tsx`: logged-in PROCEED TO CHECKOUT keeps the new-tab `/checkout` anchor; logged-out click prevents navigation and routes to `/login?next=/checkout`. Empty cart remains disabled.
- Form gates inserted at the top of submit handlers for: footer newsletter, wholesale signup section, contact form, checkout discount code. Logged-out submits redirect to login and do not run the existing handler.
- `/login` and `/signup` are rendered without site header/cart drawer; `SiteChrome` detects auth routes similar to checkout.

### JWT usage

- JWT plugin signs session-scoped JWT via `/api/auth/token` and exposes JWKS `/api/auth/jwks`; `set-auth-jwt` header supported.
- `GET /api/account/me` demonstrates/uses protected server access: accepts Better Auth session cookie or `Authorization: Bearer <jwt>` (verified with `jose` against Better Auth JWKS), returns user id/username/email or 401.
- Client auth helper can fetch JWT via `authClient.token()` and authenticated fetch uses Bearer token for API calls.
- Passwords hashed by Better Auth (scrypt); cookies HttpOnly/SameSite=Lax/Secure in production.

### Styling

- Auth pages follow brand tokens: #100B06 bg, cream #F5E4C7 text/buttons, dashed borders, display font headings, responsive single-card layout, focus states, inline status/error alerts.
- Navbar chip uses cream outline/rounded-[10px] compact styling matching existing header, shows initials avatar + displayUsername (desktop) and full account details in mobile menu, with accessible labels and logout button.
- No horizontal overflow at 320-1440px; reduced-motion respected.

## Runtime & Revocation Notes

- Single long-lived Node server with persistent writable disk (SQLite at data/auth.db). Serverless/multi-instance deployment would need a shared database.
- Logout deletes the DB session immediately; already-issued Bearer JWTs stay valid until their 15-minute expiry (standard short-lived JWT behavior).
- Checkout form/express/discount actions also call the auth gate after page load so an expired session redirects to login.

## Verification

- Typecheck and production build pass.
- Headless/CDP functional checks: signup creates account + shows message + navigates to login; login with username works; login with email works; redirects to home/native `next`; session persists after reload/new context cookie; logout clears; navbar shows account details beside cart; logged-out form submit (newsletter, contact, wholesale, discount) and PROCEED TO CHECKOUT redirect to login; direct `/checkout` redirects logged out and loads logged in; `/api/account/me` returns 401 without auth, 200 with cookie, and 200 with Bearer JWT; invalid credentials rejected; duplicate username/email rejected; responsive screenshots 1300/390; register/login pages match theme; no console errors.
