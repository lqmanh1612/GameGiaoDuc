import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { copyFileSync, readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import path from 'node:path';
import pg from 'pg';
import { backendRoot, config } from '../src/config.js';

const sourceUrl = new URL(config.databaseUrl);
assert.ok(!config.production && ['localhost', '127.0.0.1'].includes(sourceUrl.hostname));
const database = 'gameduc_adr0011_' + randomUUID().replaceAll('-', '');
assert.match(database, /^gameduc_adr0011_[a-f0-9]{32}$/);
assert.notEqual(sourceUrl.pathname, '/' + database);
const cloneUrl = new URL(sourceUrl);
cloneUrl.pathname = '/' + database;
const source = new pg.Client({ connectionString: sourceUrl.href });
const clone = new pg.Client({ connectionString: cloneUrl.href });
const quote = (id: string) => '"' + id.replaceAll('"', '""') + '"';
const mapping = readFileSync(
  path.resolve(backendRoot, '../docs/architecture/adr-0011-legacy-topic-mapping.md'),
  'utf8',
);
const mappingRows = [
  ...mapping.matchAll(/^\| `([a-f0-9-]{36})` \| .* \| (Giáo trình|Nội dung lớp[^|]*) \|$/gm),
];
const expected = mappingRows
  .map((row) => ({
    id: row[1],
    distribution: row[2] === 'Giáo trình' ? 'CURRICULUM' : 'CLASSROOM',
  }))
  .sort((a, b) => a.id.localeCompare(b.id));
assert.ok(expected.length > 0 && new Set(expected.map((row) => row.id)).size === expected.length);
const migrationName = '202611150004_registration_and_classrooms';
const migrationsPath = path.join(backendRoot, 'prisma/migrations');
const migration = readFileSync(path.join(migrationsPath, migrationName, 'migration.sql'), 'utf8');
const addedColumns: Record<string, string[]> = {
  Topic: ['distribution'],
  GameSession: ['classroomId'],
};
const newTables = ['ClassEnrollment', 'ClassTopic', 'Classroom'];
const digest = (rows: string[]) => createHash('sha256').update(JSON.stringify(rows)).digest('hex');

async function tables(client: pg.Client): Promise<string[]> {
  const result = await client.query("SELECT tablename FROM pg_tables WHERE schemaname = 'public'");
  return result.rows.map((row) => String(row.tablename)).sort();
}

async function readRows(client: pg.Client, table: string, omit: string[] = []): Promise<string[]> {
  // Keep PostgreSQL's JSON representation as text to preserve numeric and timestamp
  // precision, including values nested inside snapshots or revisions.
  const result = await client.query(
    'SELECT (to_jsonb(t) - $1::text[])::text AS value FROM public.' + quote(table) + ' AS t',
    [omit],
  );
  return result.rows.map((row) => String(row.value)).sort();
}

let created = false;
let cloneConnected = false;
let staging: string | undefined;
function deploy(schema: string) {
  execFileSync(
    process.execPath,
    ['node_modules/prisma/build/index.js', 'migrate', 'deploy', '--schema', schema],
    {
      cwd: backendRoot,
      env: { ...process.env, DATABASE_URL: cloneUrl.href },
      stdio: 'pipe',
    },
  );
}
try {
  await source.connect();
  await source.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
  const topics = (await source.query('SELECT id FROM "Topic" ORDER BY id')).rows.map((row) =>
    String(row.id),
  );
  const approvedIds = expected.map((row) => row.id);
  const added = topics.filter((id) => !approvedIds.includes(id));
  const missing = approvedIds.filter((id) => !topics.includes(id));
  assert.ok(
    !added.length && !missing.length,
    'Topic UUID drift: ' + JSON.stringify({ added, missing }),
  );
  const baseline = new Map<string, string[]>();
  for (const table of await tables(source)) baseline.set(table, await readRows(source, table));
  await source.query('COMMIT');

  await source.query(
    'CREATE DATABASE ' +
      quote(database) +
      " TEMPLATE template0 ENCODING 'UTF8' LC_COLLATE 'C' LC_CTYPE 'C'",
  );
  created = true;
  const baselineMigrations = baseline
    .get('_prisma_migrations')!
    .map((row) => JSON.parse(row).migration_name as string);
  assert.ok(
    !baselineMigrations.includes(migrationName),
    'Source already has the ADR-0011 migration',
  );
  staging = mkdtempSync(path.join(backendRoot, '.runtime/adr0011-baseline-'));
  const stagingSchema = path.join(staging, 'schema.prisma');
  copyFileSync(path.join(backendRoot, 'prisma/schema.prisma'), stagingSchema);
  mkdirSync(path.join(staging, 'migrations'));
  copyFileSync(
    path.join(migrationsPath, 'migration_lock.toml'),
    path.join(staging, 'migrations/migration_lock.toml'),
  );
  for (const name of new Set(baselineMigrations)) {
    assert.match(name, /^\d{12}_[a-z_]+$/);
    mkdirSync(path.join(staging, 'migrations', name));
    copyFileSync(
      path.join(migrationsPath, name, 'migration.sql'),
      path.join(staging, 'migrations', name, 'migration.sql'),
    );
  }
  deploy(stagingSchema);
  await clone.connect();
  cloneConnected = true;
  assert.equal((await clone.query('SELECT current_database() AS name')).rows[0].name, database);
  assert.deepEqual(await tables(clone), [...baseline.keys()], 'Baseline schema table list differs');
  await clone.query('BEGIN');
  await clone.query("SET LOCAL session_replication_role = 'replica'");
  await clone.query(
    'TRUNCATE ' + [...baseline.keys()].map((table) => 'public.' + quote(table)).join(', '),
  );
  for (const [table, rows] of baseline) {
    await clone.query(
      'INSERT INTO public.' +
        quote(table) +
        ' SELECT * FROM jsonb_populate_recordset(NULL::public.' +
        quote(table) +
        ', $1::jsonb)',
      ['[' + rows.join(',') + ']'],
    );
  }
  await clone.query('COMMIT');
  for (const [table, rows] of baseline) {
    assert.ok(digest(await readRows(clone, table)) === digest(rows), 'Copy differs: ' + table);
  }
  deploy(path.join(backendRoot, 'prisma/schema.prisma'));
  const status = await clone.query(
    'SELECT finished_at, rolled_back_at FROM "_prisma_migrations" WHERE migration_name=$1',
    [migrationName],
  );
  assert.ok(status.rowCount === 1 && status.rows[0].finished_at && !status.rows[0].rolled_back_at);
  const migrationRows = await clone.query(
    'SELECT to_jsonb(m)::text AS value FROM "_prisma_migrations" m WHERE migration_name<>$1',
    [migrationName],
  );
  assert.deepEqual(await tables(clone), [...baseline.keys(), ...newTables].sort());
  assert.deepEqual(
    (await clone.query('SELECT id, distribution FROM "Topic" ORDER BY id')).rows,
    expected,
  );
  assert.equal(
    Number(
      (await clone.query('SELECT count(*) FROM "GameSession" WHERE "classroomId" IS NOT NULL'))
        .rows[0].count,
    ),
    0,
  );

  const preserved: Record<string, { beforeRows: number; afterRows: number; sha256: string }> = {};
  for (const [table, rows] of baseline) {
    const after =
      table === '_prisma_migrations'
        ? migrationRows.rows.map((row) => String(row.value)).sort()
        : await readRows(clone, table, addedColumns[table]);
    const sha256 = digest(rows);
    assert.ok(digest(after) === sha256, 'Legacy rows changed: ' + table);
    preserved[table] = { beforeRows: rows.length, afterRows: after.length, sha256 };
  }
  for (const table of newTables) assert.equal((await readRows(clone, table)).length, 0, table);

  await clone.end();
  cloneConnected = false;
  await source.query('DROP DATABASE ' + quote(database));
  created = false;
  const evidence = {
    checkedAt: new Date().toISOString(),
    result: 'PASS',
    topicUuidComparison: { approved: approvedIds.length, observed: topics.length, added, missing },
    classification: expected,
    prismaMigration: migrationName,
    migrationSha256: createHash('sha256').update(migration).digest('hex'),
    preserved,
    newTablesEmpty: newTables,
    historicalSessionsWithClassroom: 0,
    isolatedCopyRemoved: true,
  };
  const output = path.resolve(backendRoot, '../production/qa/evidence/adr-0011');
  mkdirSync(output, { recursive: true });
  writeFileSync(
    path.join(output, 'migration-rehearsal.json'),
    JSON.stringify(evidence, null, 2) + '\n',
  );
  console.log(
    JSON.stringify({
      result: evidence.result,
      topics: topics.length,
      tablesCompared: baseline.size,
      levels: preserved.Level.beforeRows,
      levelRevisions: preserved.LevelRevision.beforeRows,
      questionRevisions: preserved.QuestionRevision.beforeRows,
      quizSetRevisions: preserved.QuizSetRevision.beforeRows,
      sessions: preserved.GameSession.beforeRows,
      submissions: preserved.Submission.beforeRows,
      progress: preserved.UserLevelProgress.beforeRows,
      modeBests: preserved.UserModeBest.beforeRows,
    }),
  );
} finally {
  if (cloneConnected) await clone.end();
  if (created) await source.query('DROP DATABASE ' + quote(database));
  await source.end();
  if (staging) {
    assert.equal(path.dirname(path.resolve(staging)), path.resolve(backendRoot, '.runtime'));
    assert.match(path.basename(staging), /^adr0011-baseline-[a-z0-9]+$/i);
    rmSync(staging, { recursive: true });
  }
}
