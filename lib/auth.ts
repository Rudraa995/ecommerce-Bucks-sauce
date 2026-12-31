import { Pool } from "pg";
import { betterAuth } from "better-auth";
import { bearer, jwt, phoneNumber, username } from "better-auth/plugins";
import { isE164IndianPhone } from "./phone-utils.ts";
import { sendLoginCode } from "./textbee.ts";

const databaseUrl = process.env.DATABASE_URL || process.env.NEON_DATABASE_URL;
if (!databaseUrl) {
  throw new Error(
    "DATABASE_URL is missing. Add the Neon connection string to .env.",
  );
}

const database = new Pool({
  connectionString: databaseUrl,
  ssl: { rejectUnauthorized: false },
});

const baseURL = process.env.BETTER_AUTH_URL || "http://localhost:3000";

const secret = process.env.BETTER_AUTH_SECRET;

if (!secret) {
  throw new Error(
    "BETTER_AUTH_SECRET is missing. Copy .env.example to .env and generate a 32+ character secret.",
  );
}

export const authOptions = {
  appName: "Bucks Sauce",
  baseURL,
  secret,
  database,
  trustedOrigins: [baseURL],
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    // Signup only creates the account; the visitor explicitly logs in next.
    autoSignIn: false,
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
  },
  plugins: [
    username({
      minUsernameLength: 3,
      maxUsernameLength: 30,
    }),
    phoneNumber({
      otpLength: 6,
      expiresIn: 45,
      allowedAttempts: 5,
      requireVerification: true,
      phoneNumberValidator: (value) => isE164IndianPhone(value),
      // TextBee sends the code that Better Auth generated and stores.
      sendOTP: async ({ phoneNumber: phone, code }) => {
        await sendLoginCode(phone, code);
      },
    }),
    bearer(),
    jwt({
      jwt: {
        expirationTime: "15m",
        definePayload: ({ user }) => ({
          id: user.id,
          email: user.email,
          name: user.name,
          username:
            "username" in user && typeof user.username === "string"
              ? user.username
              : null,
          displayUsername:
            "displayUsername" in user && typeof user.displayUsername === "string"
              ? user.displayUsername
              : null,
        }),
      },
    }),
  ],
};

export const auth = betterAuth(authOptions);
export { database as authDatabase };