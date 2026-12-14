import { neon } from '@neondatabase/serverless';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
if (!process.env.DATABASE_URL_UNPOOLED) process.loadEnvFile('.env.local');
const connection = process.env.DATABASE_URL_UNPOOLED;
if (!connection || new URL(connection).hostname.includes('-pooler')) throw new Error('A direct DATABASE_URL_UNPOOLED is required');
const sql = neon(connection);
try {
  await sql`CREATE TABLE IF NOT EXISTS qr_migrations (name text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now())`;
  for (const name of ['001_qr_library', '002_qr_runtime', '003_qr_folder_hierarchy', '004_qr_custom_url']) {
  const source = await readFile(new URL(`../migrations/${name}.sql`, import.meta.url), 'utf8');
  const checksum = createHash('sha256').update(source).digest('hex');
  const [existing] = await sql`SELECT checksum FROM qr_migrations WHERE name=${name}`;
  if (existing) { if (existing.checksum !== checksum) throw new Error('Migration checksum changed'); console.log('Migration already applied'); }
  else { await sql.transaction([...source.split('-- statement').map(s => sql.query(s)), sql`INSERT INTO qr_migrations(name,checksum) VALUES (${name},${checksum})`]); console.log(`Applied ${name}`); }
  }
} catch (error) { console.error('Migration failed:', error.code ?? 'Check migration and connection'); process.exitCode = 1; }
