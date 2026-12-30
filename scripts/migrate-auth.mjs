// Creates/updates the Better Auth SQLite tables. Run with: npm run auth:migrate
import { existsSync } from "node:fs";

if (typeof process.loadEnvFile === "function" && existsSync(".env")) {
  process.loadEnvFile(".env");
}

const { authOptions, authDatabase } = await import("../lib/auth.ts");
const { getMigrations } = await import("better-auth/db/migration");

const migrations = await getMigrations(authOptions);
await migrations.runMigrations();

const tables = authDatabase
  .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name")
  .all()
  .map((row) => row.name);

console.log(`Better Auth schema ready. Tables: ${tables.join(", ")}`);
authDatabase.close();
