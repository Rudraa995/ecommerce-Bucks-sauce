import { Pool } from "pg";
import Database from "better-sqlite3";
import fs from "node:fs";

const url = process.env.DATABASE_URL;
if (!url) { console.error("DATABASE_URL missing"); process.exit(1); }

const pool = new Pool({ connectionString: url, ssl: { rejectUnauthorized: false } });

const ddl = `
CREATE TABLE IF NOT EXISTS "user" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "name" TEXT NOT NULL,
  "email" TEXT NOT NULL UNIQUE,
  "emailVerified" BOOLEAN NOT NULL,
  "image" TEXT,
  "createdAt" TIMESTAMP NOT NULL,
  "updatedAt" TIMESTAMP NOT NULL,
  "username" TEXT UNIQUE,
  "displayUsername" TEXT
);
CREATE TABLE IF NOT EXISTS "session" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "expiresAt" TIMESTAMP NOT NULL,
  "token" TEXT NOT NULL UNIQUE,
  "createdAt" TIMESTAMP NOT NULL,
  "updatedAt" TIMESTAMP NOT NULL,
  "ipAddress" TEXT,
  "userAgent" TEXT,
  "userId" TEXT NOT NULL REFERENCES "user"("id") ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS "account" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "accountId" TEXT NOT NULL,
  "providerId" TEXT NOT NULL,
  "userId" TEXT NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "accessToken" TEXT,
  "refreshToken" TEXT,
  "idToken" TEXT,
  "accessTokenExpiresAt" TIMESTAMP,
  "refreshTokenExpiresAt" TIMESTAMP,
  "scope" TEXT,
  "password" TEXT,
  "createdAt" TIMESTAMP NOT NULL,
  "updatedAt" TIMESTAMP NOT NULL
);
CREATE TABLE IF NOT EXISTS "verification" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "identifier" TEXT NOT NULL,
  "value" TEXT NOT NULL,
  "expiresAt" TIMESTAMP NOT NULL,
  "createdAt" TIMESTAMP NOT NULL,
  "updatedAt" TIMESTAMP NOT NULL
);
CREATE TABLE IF NOT EXISTS "jwks" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "publicKey" TEXT NOT NULL,
  "privateKey" TEXT NOT NULL,
  "createdAt" TIMESTAMP NOT NULL,
  "expiresAt" TIMESTAMP,
  "alg" TEXT,
  "crv" TEXT
);
`;

async function main() {
  const client = await pool.connect();
  try {
    await client.query(ddl);
    console.log("tables created");

    const sqlite = new Database("data/auth.db");
    const tables = ["user","session","account","verification","jwks"];
    for (const t of tables) {
      const rows = sqlite.prepare(`SELECT * FROM ${t}`).all();
      if (rows.length === 0) { console.log(t, "0 rows"); continue; }
      // clear
      await client.query(`DELETE FROM "${t}"`);
      const cols = Object.keys(rows[0]);
      const placeholders = cols.map((_,i)=>`$${i+1}`).join(",");
      const sql = `INSERT INTO "${t}" (${cols.map(c=>`"${c}"`).join(",")}) VALUES (${placeholders})`;
      for (const row of rows) {
        const vals = cols.map(c => {
          if (t === "user" && c === "emailVerified") return Boolean(row[c]);
          return row[c];
        });
        await client.query(sql, vals);
      }
      console.log(t, "migrated", rows.length, "rows");
    }
    sqlite.close();
    console.log("DONE");
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });