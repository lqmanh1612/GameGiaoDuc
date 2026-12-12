// Drop only the disposable DB recorded by this scoped UI fixture, with no live clients.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import pg from 'pg';
import { config } from '../src/config.ts';
const fixtureFile = path.resolve(process.argv[2] || '.runtime/owl-lesson-ui.json');
assert.equal(path.dirname(fixtureFile), path.resolve('.runtime'));
assert.match(path.basename(fixtureFile), /^owl-lesson-ui(?:\.initial)?\.json$/);
const fixture = JSON.parse(fs.readFileSync(fixtureFile, 'utf8'));
assert.match(fixture.database, /^gameduc_adr0011_ui_[a-f0-9]{32}$/);
const source = new URL(config.databaseUrl);
assert.ok(['127.0.0.1', 'localhost'].includes(source.hostname));
assert.notEqual(source.pathname, '/' + fixture.database);
const admin = new pg.Client({ connectionString: source.href });
await admin.connect();
const report = { database: fixture.database };
try {
  const exists =
    (await admin.query('SELECT 1 FROM pg_database WHERE datname=$1', [fixture.database])).rowCount >
    0;
  if (exists) {
    const target = new URL(source);
    target.pathname = '/' + fixture.database;
    const qa = new pg.Client({ connectionString: target.href });
    await qa.connect();
    try {
      assert.equal(
        (
          await qa.query('SELECT count(*)::int AS n FROM "User" WHERE id=$1 AND username=$2', [
            fixture.studentId,
            fixture.student.username,
          ])
        ).rows[0].n,
        1,
      );
      report.gameSessions = (
        await qa.query('SELECT count(*)::int AS n FROM "GameSession"')
      ).rows[0].n;
    } finally {
      await qa.end();
    }
    assert.equal(
      (
        await admin.query('SELECT count(*)::int AS n FROM pg_stat_activity WHERE datname=$1', [
          fixture.database,
        ])
      ).rows[0].n,
      0,
      'QA clients still connected; stop QA service first',
    );
    await admin.query('DROP DATABASE "' + fixture.database + '"');
  }
  report.alreadyAbsent = !exists;
  report.removedOrAbsent =
    (await admin.query('SELECT 1 FROM pg_database WHERE datname=$1', [fixture.database]))
      .rowCount === 0;
  const name = process.argv[3] || 'cleanup.json';
  assert.match(name, /^(initial-)?cleanup\.json$/);
  fs.writeFileSync(
    path.resolve('../production/qa/evidence/owl-lesson-ui', name),
    JSON.stringify(report, null, 2),
  );
  console.log('OWL_QA_DATABASE_CLEAN ' + fixture.database);
} finally {
  await admin.end();
}
