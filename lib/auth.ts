import { mkdirSync } from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { betterAuth } from "better-auth";
import { bearer, jwt, username } from "better-auth/plugins";

const databasePath = process.env.AUTH_DB_PATH
  ? path.resolve(process.cwd(), process.env.AUTH_DB_PATH)
  : path.join(process.cwd(), "data", "auth.db");

mkdirSync(path.dirname(databasePath), { recursive: true });

const database = new Database(databasePath);
database.pragma("journal_mode = WAL");
database.pragma("foreign_keys = ON");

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
