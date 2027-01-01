import { Pool } from "pg";
import { betterAuth } from "better-auth";
import { bearer, jwt, phoneNumber, username } from "better-auth/plugins";
import { isE164IndianPhone } from "./phone-utils.ts";
import { sendLoginCode } from "./textbee.ts";
import { sendLoginCodeEmail } from "./email.ts";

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
  advanced: {
    // Let Postgres SERIAL columns generate numeric ids for every table.
    database: { generateId: "serial" as const },
  },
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
      // Send the one Better Auth-generated code to every available channel.
      // Promise.allSettled keeps a single provider failure from hiding the other.
      sendOTP: async ({ phoneNumber: phone, code }) => {
        const ctx = await auth.$context;
        const user = (await ctx.adapter.findOne({
          model: "user",
          where: [{ field: "phoneNumber", value: phone }],
        })) as { email?: string } | null;
        const email =
          typeof user?.email === "string" ? user.email.trim() : "";
        const sends: Promise<void>[] = [sendLoginCode(phone, code)];
        const hasEmail =
          Boolean(email) &&
          !/^(?:.*@example\\.com|.*@localhost)$/i.test(email) &&
          !/^temp/i.test(email);

        if (hasEmail) {
          sends.push(sendLoginCodeEmail(email, code));
        }

        const results = await Promise.allSettled(sends);
        const failures = results.filter(
          (result): result is PromiseRejectedResult =>
            result.status === "rejected",
        );

        for (const failure of failures) {
          const reason = failure.reason;
          const message =
            reason instanceof Error ? reason.message : String(reason);
          console.error(
            "Failed to send login code:",
            message.replace(/\\b\\d{6}\\b/g, "[redacted]"),
          );
        }

        if (failures.length === results.length) {
          throw failures[0].reason;
        }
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