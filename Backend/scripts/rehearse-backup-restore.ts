// Local development only: restore a private logical snapshot into a NEW database,
// compare every row, then drop only that isolated rehearsal database. Never restore
// into, truncate, or drop the configured application database.
import '../src/config.js';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { gunzipSync } from 'node:zlib';
import { createHash, randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import pg from 'pg';
import { config } from '../src/config.js';
if (config.production) throw Error('Rehearsal is local development only.');
const backup = process.argv[2];
if (!backup) throw Error('Pass an existing private .json.gz backup path.');
const bytes = fs.readFileSync(backup),
  snapshot = JSON.parse(gunzipSync(bytes).toString());
assert.equal(snapshot.format, 'transactional-public-table-json-v1');
// v1 serialized node-postgres Date objects, including timestamp WITHOUT zone.
// Rehydrate using the backup machine's timezone, not ISO text inserted as wall time.
const sourceTimezone =
  process.argv.find((v) => v.startsWith('--source-timezone='))?.split('=')[1] ||
  snapshot.sourceTimezone;
if (!sourceTimezone) throw Error('v1 backup requires --source-timezone=<original Node timezone>.');
new Intl.DateTimeFormat('en', { timeZone: sourceTimezone });
process.env.TZ = sourceTimezone;
const name = 'gameduc_restore_' + randomUUID().replaceAll('-', '');
assert.match(name, /^gameduc_restore_[a-f0-9]{32}$/);
const url = new URL(config.databaseUrl);
assert.notEqual(url.pathname, '/' + name);
const restoreUrl = new URL(url);
restoreUrl.pathname = '/' + name;
const admin = new pg.Client({ connectionString: config.databaseUrl });
let restore: pg.Client | undefined,
  created = false;
const quote = (s: string) => '"' + s.replaceAll('"', '""') + '"';
function stable(v: any): any {
  if (v instanceof Date) return v.toISOString();
  if (Array.isArray(v)) return v.map(stable);
  if (v && typeof v === 'object')
    return Object.fromEntries(
      Object.keys(v)
        .sort()
        .map((k) => [k, stable(v[k])]),
    );
  return v;
}
const rows = (r: any[]) => r.map((v) => JSON.stringify(stable(v))).sort();
try {
  await admin.connect();
  await admin.query(
    'CREATE DATABASE ' +
      quote(name) +
      " TEMPLATE template0 ENCODING 'UTF8' LC_COLLATE 'C' LC_CTYPE 'C'",
  );
  created = true;
  execFileSync(process.execPath, ['node_modules/prisma/build/index.js', 'migrate', 'deploy'], {
    env: { ...process.env, DATABASE_URL: restoreUrl.toString() },
    stdio: 'pipe',
  });
  restore = new pg.Client({ connectionString: restoreUrl.toString() });
  await restore.connect();
  assert.equal((await restore.query('SELECT current_database() AS name')).rows[0].name, name);
  const names = (
    await restore.query(
      "SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename",
    )
  ).rows.map((r) => r.tablename as string);
  assert.deepEqual(names, Object.keys(snapshot.tables).sort());
  await restore.query('BEGIN');
  await restore.query("SET LOCAL session_replication_role='replica'");
  await restore.query('TRUNCATE ' + names.map(quote).join(','));
  const counts: Record<string, number> = {};
  for (const table of names) {
    const columns = (
      await restore.query(
        "SELECT column_name,data_type FROM information_schema.columns WHERE table_schema='public' AND table_name=$1 ORDER BY ordinal_position",
        [table],
      )
    ).rows;
    for (const row of snapshot.tables[table]) {
      const values = columns.map((c) => {
        const value = row[c.column_name];
        if (value === null) return null;
        if (['json', 'jsonb'].includes(c.data_type)) return JSON.stringify(value);
        if (c.data_type.startsWith('timestamp')) return new Date(value);
        return value;
      });
      await restore.query(
        'INSERT INTO ' +
          quote(table) +
          ' (' +
          columns.map((c) => quote(c.column_name)).join(',') +
          ') VALUES (' +
          values.map((_, i) => '$' + (i + 1)).join(',') +
          ')',
        values,
      );
    }
    counts[table] = snapshot.tables[table].length;
  }
  await restore.query('COMMIT');
  for (const table of names)
    assert.ok(
      JSON.stringify(rows((await restore.query('SELECT * FROM ' + quote(table))).rows)) ===
        JSON.stringify(rows(snapshot.tables[table])),
      'Restored table differs: ' + table,
    ); // Never dump private row values on failure.
  const result = {
    passed: true,
    observedAt: new Date().toISOString(),
    backup: path.basename(backup),
    backupSha256: createHash('sha256').update(bytes).digest('hex'),
    sourceTimezone,
    tables: names.length,
    rows: counts,
    isolatedDatabase: true,
    allRowsCompared: true,
    configuredApplicationDatabaseUntouched: true,
  };
  fs.writeFileSync(
    process.argv.includes('--acceptance')
      ? '../production/qa/evidence/mvp-acceptance/backup-restore.json'
      : '../production/qa/evidence/matching/backup-restore.json',
    JSON.stringify(result, null, 2),
  );
  console.log(
    'ISOLATED_BACKUP_RESTORE_PASS ' + names.length + ' tables; application database untouched.',
  );
} finally {
  if (restore) await restore.end();
  if (created) {
    assert.match(name, /^gameduc_restore_[a-f0-9]{32}$/);
    assert.notEqual(url.pathname, '/' + name);
    await admin.query('DROP DATABASE ' + quote(name));
  }
  await admin.end();
}
