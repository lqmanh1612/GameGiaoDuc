import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import pg from 'pg';
import { backendRoot, config } from '../src/config.js';

// Never run the integration suite against learner data.
const source = new URL(config.databaseUrl);
assert.ok(!config.production && ['localhost', '127.0.0.1'].includes(source.hostname));
const database = 'gameduc_tests_' + randomUUID().replaceAll('-', '');
assert.match(database, /^gameduc_tests_[a-f0-9]{32}$/);
const url = new URL(source);
url.pathname = '/' + database;
const admin = new pg.Client({ connectionString: source.href });
await admin.connect();
let made = false,
  result = 1;
try {
  await admin.query(
    'CREATE DATABASE "' +
      database +
      "\" TEMPLATE template0 ENCODING 'UTF8' LC_COLLATE 'C' LC_CTYPE 'C'",
  );
  made = true;
  const env = {
    ...process.env,
    DATABASE_URL: url.href,
    DEMO_USERNAME: 'isolated-test-fixture',
    DEMO_PASSWORD: randomUUID(),
  };
  const migration = spawnSync(
    process.execPath,
    ['node_modules/prisma/build/index.js', 'migrate', 'deploy'],
    { cwd: backendRoot, env, stdio: 'inherit' },
  );
  assert.equal(migration.status, 0, 'QA migrations failed');
  const seed = spawnSync(process.execPath, ['--import', 'tsx', 'prisma/seed-learning-path.ts'], {
    cwd: backendRoot,
    env,
    stdio: 'inherit',
    timeout: 60_000,
  });
  assert.equal(seed.status, 0, 'QA seed failed');
  const files = readdirSync('tests')
    .filter((f) => f.endsWith('.test.ts'))
    .map((f) => 'tests/' + f);
  result =
    spawnSync(
      process.execPath,
      ['--import', 'tsx', '--test', '--test-concurrency=1', '--test-timeout=60000', ...files],
      { cwd: backendRoot, env, stdio: 'inherit', timeout: 240_000 },
    ).status ?? 1;
} finally {
  if (made) await admin.query('DROP DATABASE "' + database + '" WITH (FORCE)');
  await admin.end();
  console.log('ISOLATED_TEST_DATABASE_REMOVED');
}
process.exitCode = result;
