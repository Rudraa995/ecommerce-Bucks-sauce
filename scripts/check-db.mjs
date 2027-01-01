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
  const tables = ['user','account','session','jwks','verification','login_challenge','products','orders','order_items','cart_items'];
  for (const t of tables) {
    const exists = await pool.query(
      "SELECT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name=$1)",
      [t]
    );
    if (!exists.rows[0].exists) { console.log(`${t}: (missing)`); continue; }
    const cols = await pool.query(
      "SELECT column_name, data_type FROM information_schema.columns WHERE table_schema='public' AND table_name=$1 ORDER BY ordinal_position",
      [t]
    );
    const count = await pool.query(`SELECT COUNT(*)::int AS c FROM "${t}"`);
    console.log(`${t} (${count.rows[0].c} rows):`);
    for (const c of cols.rows) console.log(`   - ${c.column_name} (${c.data_type})`);
  }
  await pool.end();
};

run().catch((e) => {
  console.error(e);
  process.exit(1);
});