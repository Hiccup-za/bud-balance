import { Pool } from 'pg';

const globalForDb = globalThis as unknown as { pgPool?: Pool };

export function getPool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL is not set');
  }

  if (!globalForDb.pgPool) {
    globalForDb.pgPool = new Pool({ connectionString });
  }

  return globalForDb.pgPool;
}