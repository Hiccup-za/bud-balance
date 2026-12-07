import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import pg from 'pg';

const vercelEnv = process.env.VERCEL_ENV;
if (vercelEnv && vercelEnv !== 'production') {
  console.log(`Skipping DB migrations on Vercel ${vercelEnv} build (production only).`);
  process.exit(0);
}

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL is required to run migrations.');
  process.exit(1);
}

const result = spawnSync(
  'bunx',
  ['@better-auth/cli', 'migrate', '--config', 'server/auth.ts', '-y'],
  { stdio: 'inherit', env: process.env, shell: false },
);

if (result.status !== 0) {
  process.exit(result.status === null ? 1 : result.status);
}

const migrationsDir = path.join(process.cwd(), 'migrations');
const sqlFiles = fs
  .readdirSync(migrationsDir)
  .filter((f) => f.endsWith('.sql'))
  .sort();

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

await pool.query(`
  CREATE TABLE IF NOT EXISTS app_migrations (
    filename TEXT PRIMARY KEY,
    applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )
`);

for (const filename of sqlFiles) {
  const applied = await pool.query('SELECT 1 FROM app_migrations WHERE filename = $1', [
    filename,
  ]);
  if (applied.rowCount && applied.rowCount > 0) {
    continue;
  }

  const sql = fs.readFileSync(path.join(migrationsDir, filename), 'utf8');
  console.log(`Applying SQL migration ${filename}...`);
  await pool.query(sql);
  await pool.query('INSERT INTO app_migrations (filename) VALUES ($1)', [filename]);
}

await pool.end();
console.log('Migrations complete.');