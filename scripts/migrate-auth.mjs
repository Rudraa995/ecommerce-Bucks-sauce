// Creates/updates the Better Auth Postgres tables (including the phoneNumber
// plugin fields) and the generalized login challenge table (phone + email).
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
  CREATE TABLE IF NOT EXISTS login_challenge (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
    channel TEXT NOT NULL CHECK (channel IN ('phone', 'email')),
    identifier TEXT NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    last_sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    send_count INTEGER NOT NULL DEFAULT 1,
    attempt_count INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );
  CREATE INDEX IF NOT EXISTS login_challenge_user_idx
    ON login_challenge (user_id);
  CREATE INDEX IF NOT EXISTS login_challenge_expires_idx
    ON login_challenge (expires_at);

  DO $$
  BEGIN
    IF EXISTS (
      SELECT 1 FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name = 'phone_login_challenge'
    ) THEN
      INSERT INTO login_challenge
        (id, user_id, channel, identifier, expires_at, last_sent_at, send_count, attempt_count, created_at)
      SELECT id, user_id, 'phone', phone_number, expires_at, last_sent_at, send_count, 0, created_at
      FROM phone_login_challenge
      ON CONFLICT (id) DO NOTHING;
      DROP TABLE phone_login_challenge;
    END IF;
  END $$;
`);

const { rows } = await authDatabase.query(
  "SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename",
);
console.log(
  `Better Auth schema ready. Tables: ${rows.map((row) => row.tablename).join(", ")}`,
);

await authDatabase.end();
