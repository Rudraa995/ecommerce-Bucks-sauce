// Creates/updates the Better Auth Postgres tables (including the phoneNumber
// plugin fields) and the phone login challenge table.
// Run with: npm run auth:migrate
import { existsSync } from "node:fs";

if (typeof process.loadEnvFile === "function") {
  if (existsSync(".env.local")) process.loadEnvFile(".env.local");
  if (existsSync(".env")) process.loadEnvFile(".env");
}

const { authOptions, authDatabase } = await import("../lib/auth.ts");
const { getMigrations } = await import("better-auth/db/migration");

const migrations = await getMigrations(authOptions);
await migrations.runMigrations();

await authDatabase.query(`
  CREATE TABLE IF NOT EXISTS phone_login_challenge (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
    phone_number TEXT NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    last_sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    send_count INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );
  CREATE INDEX IF NOT EXISTS phone_login_challenge_user_idx
    ON phone_login_challenge (user_id);
  CREATE INDEX IF NOT EXISTS phone_login_challenge_expires_idx
    ON phone_login_challenge (expires_at);
`);

const { rows } = await authDatabase.query(
  "SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename",
);
console.log(
  `Better Auth schema ready. Tables: ${rows.map((row) => row.tablename).join(", ")}`,
);

await authDatabase.end();
