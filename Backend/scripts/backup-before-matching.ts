import '../src/config.js';
import fs from 'node:fs';
import path from 'node:path';
import { gzipSync, gunzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import pg from 'pg';
import { config } from '../src/config.js';
const db = new pg.Client({ connectionString: config.databaseUrl });
await db.connect();
const root = '.runtime/backups';
fs.mkdirSync(root, { recursive: true });
const protectedTables = [
  'GameSession',
  'SessionItem',
  'Submission',
  'UserLevelProgress',
  'UserModeBest',
];
try {
  await db.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
  const names = (
    await db.query("SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename")
  ).rows.map((r) => r.tablename as string);
  const tables: Record<string, unknown[]> = {};
  for (const name of names) {
    tables[name] = (await db.query('SELECT * FROM "' + name.replaceAll('"', '""') + '"')).rows;
  }
  const protectedData = JSON.stringify(
    Object.fromEntries(
      protectedTables.map((name) => [name, tables[name].map((r) => JSON.stringify(r)).sort()]),
    ),
  );
  const baseline = path.join(root, 'before-matching-history.json');
  if (process.argv.includes('--verify')) {
    assert.equal(protectedData, fs.readFileSync(baseline, 'utf8'));
    console.log('Protected game history unchanged at Matching baseline.');
  } else {
    if (fs.existsSync(baseline)) throw new Error('Existing baseline: refusing overwrite.');
    const bytes = gzipSync(
      JSON.stringify({
        createdAt: new Date().toISOString(),
        format: 'transactional-public-table-json-v1',
        tables,
      }),
    );
    const file = path.join(root, 'before-matching-' + Date.now() + '.json.gz');
    fs.writeFileSync(file, bytes);
    assert.deepEqual(
      JSON.parse(gunzipSync(fs.readFileSync(file)).toString()).tables,
      JSON.parse(JSON.stringify(tables)),
    );
    fs.writeFileSync(baseline, protectedData);
    console.log(
      JSON.stringify({
        backup: file,
        tables: names.length,
        sha256: createHash('sha256').update(bytes).digest('hex'),
        verified: true,
        format: 'logical table snapshot; contains private data, do not share',
      }),
    );
  }
  await db.query('COMMIT');
} finally {
  await db.end();
}
