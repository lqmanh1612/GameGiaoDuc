import '../src/config.js';
import fs from 'node:fs';
import { gzipSync, gunzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import pg from 'pg';
import { config } from '../src/config.js';
const db = new pg.Client({ connectionString: config.databaseUrl });
await db.connect();
try {
  await db.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
  const names = (
      await db.query("SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename")
    ).rows.map((r) => r.tablename as string),
    tables: Record<string, unknown[]> = {};
  for (const name of names)
    tables[name] = (await db.query('SELECT * FROM "' + name.replaceAll('"', '""') + '"')).rows;
  const data = {
      createdAt: new Date().toISOString(),
      sourceTimezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      format: 'transactional-public-table-json-v1',
      tables,
    },
    bytes = gzipSync(JSON.stringify(data));
  assert.deepEqual(JSON.parse(gunzipSync(bytes).toString()), JSON.parse(JSON.stringify(data)));
  fs.mkdirSync('.runtime/backups', { recursive: true });
  const prefix = process.argv.includes('--acceptance') ? 'mvp-acceptance' : 'before-admin';
  const file = '.runtime/backups/' + prefix + '-' + Date.now() + '.json.gz';
  fs.writeFileSync(file, bytes);
  await db.query('COMMIT');
  console.log(
    JSON.stringify({
      backup: file,
      tables: names.length,
      sha256: createHash('sha256').update(bytes).digest('hex'),
      verified: true,
      private: true,
    }),
  );
} finally {
  await db.end();
}
