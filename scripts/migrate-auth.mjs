// Database migration entry point (`npm run auth:migrate`).
// Creates every table (Better Auth + commerce) with numeric ids, foreign keys,
// indexes, and seeds the product catalog. See scripts/migrate-all.mjs.
await import("./migrate-all.mjs");
