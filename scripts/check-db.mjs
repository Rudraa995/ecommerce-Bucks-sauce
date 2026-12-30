import { readFileSync } from 'node:fs';
import { Pool } from 'pg';

const envText = readFileSync(new URL('../.env', import.meta.url), 'utf8');
for (const line of envText.split(/\r?\n/)) {
  const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
  if (m) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
}

const databaseUrl = process.env.DATABASE_URL || process.env.NEON_DATABASE_URL;
const pool = new Pool({ connectionString: databaseUrl, ssl: { rejectUnauthorized: false } });

const run = async () => {
  const tables = await pool.query(
    "SELECT table_name FROM information_schema.tables WHERE table_schema='public' ORDER BY table_name"
  );
  console.log('TABLES:', tables.rows.map((r) => r.table_name));
  for (const t of tables.rows) {
    const name = t.table_name;
    const count = await pool.query(`SELECT COUNT(*)::int AS c FROM "${name}"`);
    console.log(`${name}: ${count.rows[0].c} rows`);
  }
  await pool.end();
};

run().catch((e) => {
  console.error(e);
  process.exit(1);
});