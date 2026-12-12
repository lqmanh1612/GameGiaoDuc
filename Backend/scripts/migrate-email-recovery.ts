// Rehearse exactly the new SQL on a restored copy before a separately gated apply.
import '../src/config.js';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { gunzipSync } from 'node:zlib';
import { createHash, randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import pg from 'pg';
import { config } from '../src/config.js';
const migration = '202611220007_email_recovery';
const sql = fs.readFileSync('prisma/migrations/' + migration + '/migration.sql', 'utf8');
const hash = (bytes: string | Buffer) => createHash('sha256').update(bytes).digest('hex');
const evidence = path.resolve('../production/qa/evidence/account-recovery');
fs.mkdirSync(evidence, { recursive: true });
assert.ok(!config.production);
const original = new URL(config.databaseUrl);
assert.ok(['localhost', '127.0.0.1'].includes(original.hostname));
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
const admin = new pg.Client({ connectionString: original.href });
await admin.connect();
async function read(db: pg.Client, names: string[]) {
  const data: Record<string, any[]> = {};
  for (const table of names) {
    const dataRows = (await db.query('SELECT * FROM ' + quote(table))).rows;
    data[table] = dataRows.map((row) => {
      if (table === 'User') {
        delete row.verifiedEmail;
        delete row.emailVerifiedAt;
      }
      return row;
    });
  }
  return data;
}
try {
  if (process.argv.includes('--apply')) {
    const rehearsal = JSON.parse(
      fs.readFileSync(path.join(evidence, 'migration-rehearsal.json'), 'utf8'),
    );
    assert.equal(rehearsal.passed, true);
    assert.equal(rehearsal.migrationSha256, hash(sql));
    const backup = path.resolve(rehearsal.backup);
    assert.ok(backup.startsWith(path.resolve('.runtime/backups') + path.sep));
    assert.equal(hash(fs.readFileSync(backup)), rehearsal.backupSha256);
    const names = (
      await admin.query(
        "SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename",
      )
    ).rows.map((r) => r.tablename as string);
    assert.ok(
      !names.includes('EmailToken'),
      'Migration already applied; do not recreate baseline.',
    );
    const before = await read(admin, names);
    execFileSync(process.execPath, ['node_modules/prisma/build/index.js', 'migrate', 'deploy'], {
      stdio: 'inherit',
    });
    const after = await read(admin, names);
    assert.equal(
      (
        await admin.query(
          'SELECT count(*)::int AS count FROM "User" WHERE "verifiedEmail" IS NOT NULL OR "emailVerifiedAt" IS NOT NULL',
        )
      ).rows[0].count,
      0,
    );
    for (const table of names.filter((name) => name !== '_prisma_migrations'))
      assert.ok(
        JSON.stringify(rows(after[table])) === JSON.stringify(rows(before[table])),
        'Existing table changed: ' + table,
      );
    assert.equal(after._prisma_migrations.length, before._prisma_migrations.length + 1);
    fs.writeFileSync(
      path.join(evidence, 'migration-applied-local.json'),
      JSON.stringify(
        {
          passed: true,
          observedAt: new Date().toISOString(),
          migration,
          migrationSha256: hash(sql),
          allExistingApplicationRowsUnchanged: true,
          existingTables: names.length - 1,
          compared: Object.fromEntries(
            names.filter((n) => n !== '_prisma_migrations').map((n) => [n, before[n].length]),
          ),
        },
        null,
        2,
      ),
    );
    console.log('EMAIL_MIGRATION_APPLIED_EXISTING_ROWS_UNCHANGED');
  } else {
    const file = path.resolve(process.argv[2] || '');
    assert.ok(file.startsWith(path.resolve('.runtime/backups') + path.sep));
    const bytes = fs.readFileSync(file),
      snapshot = JSON.parse(gunzipSync(bytes).toString());
    assert.equal(snapshot.format, 'transactional-public-table-json-v1');
    assert.ok(snapshot.sourceTimezone);
    process.env.TZ = snapshot.sourceTimezone;
    const name = 'gameduc_email_rehearsal_' + randomUUID().replaceAll('-', '');
    assert.match(name, /^gameduc_email_rehearsal_[a-f0-9]{32}$/);
    assert.notEqual(original.pathname, '/' + name);
    const target = new URL(original);
    target.pathname = '/' + name;
    let copy: pg.Client | undefined,
      created = false;
    try {
      await admin.query(
        'CREATE DATABASE ' +
          quote(name) +
          " TEMPLATE template0 ENCODING 'UTF8' LC_COLLATE 'C' LC_CTYPE 'C'",
      );
      created = true;
      copy = new pg.Client({ connectionString: target.href });
      await copy.connect();
      const applied = snapshot.tables._prisma_migrations
        .filter((r: any) => r.finished_at && !r.rolled_back_at)
        .map((r: any) => r.migration_name)
        .sort();
      for (const m of applied) {
        assert.match(m, /^\d+_[a-z_]+$/);
        await copy.query(fs.readFileSync('prisma/migrations/' + m + '/migration.sql', 'utf8'));
      }
      const columns = (
        await admin.query(
          'SELECT a.attname,format_type(a.atttypid,a.atttypmod) AS type FROM pg_attribute a WHERE a.attrelid=\'"_prisma_migrations"\'::regclass AND a.attnum>0 AND NOT a.attisdropped ORDER BY a.attnum',
        )
      ).rows;
      await copy.query(
        'CREATE TABLE "_prisma_migrations" (' +
          columns.map((c) => quote(c.attname) + ' ' + c.type).join(',') +
          ')',
      );
      const names = Object.keys(snapshot.tables).sort();
      assert.equal((await copy.query('SELECT current_database() AS name')).rows[0].name, name);
      await copy.query('BEGIN');
      await copy.query("SET LOCAL session_replication_role='replica'");
      // Only the freshly created, name-verified rehearsal database: remove migration seed rows before restoring.
      await copy.query('TRUNCATE ' + names.map(quote).join(','));
      for (const table of names) {
        const cols = (
          await copy.query(
            "SELECT column_name,data_type FROM information_schema.columns WHERE table_schema='public' AND table_name=$1 ORDER BY ordinal_position",
            [table],
          )
        ).rows;
        for (const row of snapshot.tables[table]) {
          const values = cols.map((c) => {
            const value = row[c.column_name];
            return value === null
              ? null
              : ['json', 'jsonb'].includes(c.data_type)
                ? JSON.stringify(value)
                : c.data_type.startsWith('timestamp')
                  ? new Date(value)
                  : value;
          });
          await copy.query(
            'INSERT INTO ' +
              quote(table) +
              ' (' +
              cols.map((c) => quote(c.column_name)).join(',') +
              ') VALUES (' +
              values.map((_, i) => '$' + (i + 1)).join(',') +
              ')',
            values,
          );
        }
      }
      await copy.query('COMMIT');
      const restored = await read(copy, names);
      for (const table of names)
        assert.ok(
          JSON.stringify(rows(restored[table])) === JSON.stringify(rows(snapshot.tables[table])),
          'Restored data differs: ' + table,
        );
      await copy.query('BEGIN');
      await copy.query(sql);
      await copy.query('COMMIT');
      assert.equal(
        (
          await copy.query(
            'SELECT count(*)::int AS count FROM "User" WHERE "verifiedEmail" IS NOT NULL OR "emailVerifiedAt" IS NOT NULL',
          )
        ).rows[0].count,
        0,
      );
      const after = await read(copy, names);
      for (const table of names)
        assert.ok(
          JSON.stringify(rows(after[table])) === JSON.stringify(rows(restored[table])),
          'Migration changed old data: ' + table,
        );
      for (const table of ['EmailToken'])
        assert.equal(
          (await copy.query('SELECT count(*)::int AS count FROM ' + quote(table))).rows[0].count,
          0,
        );
      fs.writeFileSync(
        path.join(evidence, 'migration-rehearsal.json'),
        JSON.stringify(
          {
            passed: true,
            observedAt: new Date().toISOString(),
            backup: file,
            backupSha256: hash(bytes),
            migration,
            migrationSha256: hash(sql),
            restoredEveryRow: true,
            comparedAllOldRows: true,
            existingTables: names.length,
            newTables: 1,
            newNullableUserColumns: 2,
            applicationDatabaseUntouched: true,
            counts: Object.fromEntries(names.map((n) => [n, restored[n].length])),
          },
          null,
          2,
        ),
      );
      console.log('EMAIL_MIGRATION_REHEARSAL_PASS_ALL_OLD_ROWS_IDENTICAL');
    } finally {
      if (copy) await copy.end();
      if (created) {
        assert.match(name, /^gameduc_email_rehearsal_[a-f0-9]{32}$/);
        await admin.query('DROP DATABASE ' + quote(name));
      }
    }
  }
} finally {
  await admin.end();
}
