// Smoke test for the Better Auth + JWT backend. Run against a running server:
//   node scripts/verify-auth-api.mjs [baseUrl]
const baseUrl = process.argv[2] || process.env.AUTH_TEST_URL || "http://localhost:3000";
const stamp = Date.now().toString(36);
const username = `tester_${stamp}`;
const email = `tester_${stamp}@example.com`;
const password = "SauceTest123!";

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

// 1. Unauthenticated protected route
const unauth = await request("/api/account/me");
check("GET /api/account/me without auth returns 401", unauth.response.status === 401, {
  status: unauth.response.status,
  body: unauth.body,
});

// 2. Signup
const signup = await request("/api/auth/sign-up/email", {
  method: "POST",
  body: JSON.stringify({
    email,
    password,
    name: username,
    username,
    displayUsername: username,
  }),
});
check("signup creates account", signup.response.ok && signup.body?.user?.email === email, {
  status: signup.response.status,
  body: signup.body,
});

// 2b. Signup must not log the visitor in (login is a separate step)
const signupSession = await request("/api/account/me", {
  headers: signup.cookie ? { cookie: signup.cookie } : {},
});
check(
  "signup does not create an authenticated session",
  !signup.cookie.includes("session_token") && signupSession.response.status === 401,
  { cookie: signup.cookie || "none", meStatus: signupSession.response.status },
);

// 3. Duplicate signup rejected
const dup = await request("/api/auth/sign-up/email", {
  method: "POST",
  body: JSON.stringify({
    email: `other_${email}`,
    password,
    name: username,
    username,
    displayUsername: username,
  }),
});
check("duplicate username rejected", dup.response.status >= 400, {
  status: dup.response.status,
  body: dup.body,
});

// 4. Login with username
const usernameLogin = await request("/api/auth/sign-in/username", {
  method: "POST",
  body: JSON.stringify({ username, password, rememberMe: true }),
});
const usernameCookie = usernameLogin.cookie;
check(
  "login with username returns session cookie",
  usernameLogin.response.ok && Boolean(usernameCookie) && usernameLogin.body?.user?.email === email,
  { status: usernameLogin.response.status, cookie: usernameCookie ? "present" : "missing", body: usernameLogin.body },
);

// 5. Login with email
const emailLogin = await request("/api/auth/sign-in/email", {
  method: "POST",
  body: JSON.stringify({ email, password, rememberMe: true }),
});
const emailCookie = emailLogin.cookie;
check(
  "login with email returns session cookie",
  emailLogin.response.ok && Boolean(emailCookie),
  { status: emailLogin.response.status, cookie: emailCookie ? "present" : "missing", body: emailLogin.body },
);

// 6. Wrong password rejected
const badLogin = await request("/api/auth/sign-in/username", {
  method: "POST",
  body: JSON.stringify({ username, password: "WrongPassword1!", rememberMe: true }),
});
check("wrong password rejected", badLogin.response.status >= 400 && !badLogin.cookie, {
  status: badLogin.response.status,
  body: badLogin.body,
});

// 7. Session cookie accesses protected route
const meCookie = await request("/api/account/me", { headers: { cookie: usernameCookie } });
check(
  "GET /api/account/me succeeds with session cookie",
  meCookie.response.ok && meCookie.body?.user?.username === username && meCookie.body?.user?.email === email,
  { status: meCookie.response.status, body: meCookie.body },
);

// 8. JWT token endpoint
const tokenRes = await request("/api/auth/token", { headers: { cookie: usernameCookie } });
const jwt = tokenRes.body?.token;
check(
  "GET /api/auth/token returns a signed JWT",
  tokenRes.response.ok && typeof jwt === "string" && jwt.split(".").length === 3,
  { status: tokenRes.response.status, token: typeof jwt === "string" ? jwt.slice(0, 24) : jwt },
);

// 9. Bearer JWT accesses protected route
const meJwt = await request("/api/account/me", { headers: { authorization: `Bearer ${jwt}` } });
check(
  "GET /api/account/me succeeds with Bearer JWT",
  meJwt.response.ok && meJwt.body?.user?.email === email && meJwt.body?.user?.username === username,
  { status: meJwt.response.status, body: meJwt.body },
);

// 10. Tampered JWT rejected
const tampered = typeof jwt === "string" ? `${jwt.slice(0, -3)}abc` : "invalid";
const meTampered = await request("/api/account/me", { headers: { authorization: `Bearer ${tampered}` } });
check("tampered JWT rejected", meTampered.response.status === 401, {
  status: meTampered.response.status,
  body: meTampered.body,
});

// 10b. /checkout is server-guarded
const checkoutAnon = await fetch(`${baseUrl}/checkout`, { redirect: "manual" });
const anonLocation = checkoutAnon.headers.get("location") || "";
check(
  "GET /checkout without auth redirects to login",
  [301, 302, 303, 307, 308].includes(checkoutAnon.status) &&
    anonLocation.includes("/login") &&
    decodeURIComponent(anonLocation).includes("next=/checkout"),
  { status: checkoutAnon.status, location: anonLocation },
);
const checkoutAuthed = await fetch(`${baseUrl}/checkout`, {
  headers: { cookie: usernameCookie },
});
check("GET /checkout with session renders checkout page", checkoutAuthed.status === 200, {
  status: checkoutAuthed.status,
  location: checkoutAuthed.headers.get("location"),
});

// 11. Sign out invalidates session cookie
const signOut = await request("/api/auth/sign-out", {
  method: "POST",
  headers: { cookie: usernameCookie },
  body: JSON.stringify({}),
});
const meAfterLogout = await request("/api/account/me", { headers: { cookie: usernameCookie } });
check(
  "sign-out clears session access immediately",
  signOut.response.ok && meAfterLogout.response.status === 401,
  { signOutStatus: signOut.response.status, afterStatus: meAfterLogout.response.status },
);

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
