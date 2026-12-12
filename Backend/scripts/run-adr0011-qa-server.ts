import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';
import pg from 'pg';
import { backendRoot, config } from '../src/config.js';

const sourceUrl = new URL(config.databaseUrl);
assert.ok(!config.production && ['localhost', '127.0.0.1'].includes(sourceUrl.hostname));
const database = 'gameduc_adr0011_ui_' + randomUUID().replaceAll('-', '');
const emailCapture = path.resolve('.runtime/qa-email-' + database + '.json');
const capturedEmail: unknown[] = [];
assert.match(database, /^gameduc_adr0011_ui_[a-f0-9]{32}$/);
assert.notEqual(sourceUrl.pathname, '/' + database);
const qaUrl = new URL(sourceUrl);
qaUrl.pathname = '/' + database;
const admin = new pg.Client({ connectionString: sourceUrl.href });
const origin = 'http://localhost:3101';
const webRoot = config.webRoot;

await admin.connect();
await admin.query(
  'CREATE DATABASE "' +
    database +
    "\" TEMPLATE template0 ENCODING 'UTF8' LC_COLLATE 'C' LC_CTYPE 'C'",
);
const env = {
  ...process.env,
  DATABASE_URL: qaUrl.href,
  APP_ORIGIN: origin,
  PORT: '3101',
  DEMO_USERNAME: 'adr0011-curriculum-fixture',
  DEMO_PASSWORD: randomUUID(),
};
let cleanupStarted = false;
async function cleanup() {
  if (cleanupStarted) return;
  cleanupStarted = true;
  await admin.query('DROP DATABASE "' + database + '"');
  await admin.end();
  if (fs.existsSync(emailCapture)) fs.unlinkSync(emailCapture);
}
try {
  for (const args of [
    ['node_modules/prisma/build/index.js', 'migrate', 'deploy'],
    ['--import', 'tsx', 'prisma/seed-learning-path.ts'],
  ]) {
    const operation = spawnSync(process.execPath, args, {
      env,
      cwd: backendRoot,
      stdio: 'inherit',
    });
    if (operation.status !== 0) throw new Error('ADR-0011 QA database preparation failed');
  }
  Object.assign(config, { databaseUrl: qaUrl.href, port: 3101, origin, webRoot });
  // Optional staged UI builds for local visual acceptance only; never production config.
  if (process.env.QA_STUDENT_BUILD_ROOT)
    Object.assign(config, {
      defenseRoot: path.resolve(backendRoot, process.env.QA_STUDENT_BUILD_ROOT, 'KnowledgeDefense'),
      brawlRoot: path.resolve(backendRoot, process.env.QA_STUDENT_BUILD_ROOT, 'MonsterBrawl'),
    });
  if (process.env.QA_DEFENSE_BUILD_ROOT)
    Object.assign(config, {
      defenseRoot: path.resolve(backendRoot, process.env.QA_DEFENSE_BUILD_ROOT),
    });
  const { PrismaClient } = await import('@prisma/client');
  const { createApp } = await import('../src/app.js');
  const db = new PrismaClient({ datasourceUrl: qaUrl.href });
  const service = createApp(db, {
    sendEmail: async (message) => {
      capturedEmail.push(message);
      fs.writeFileSync(emailCapture, JSON.stringify(capturedEmail), { mode: 0o600 });
    },
  });
  const server = service.app.listen(3101, '127.0.0.1');
  const stop = async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await service.close();
    await db.$disconnect();
    await cleanup();
  };
  try {
    await new Promise<void>((resolve, reject) => {
      server.once('listening', resolve);
      server.once('error', reject);
    });
  } catch (error) {
    await stop();
    throw error;
  }
  console.log('ADR0011_QA_READY ' + origin + ' ' + database);
  process.once('SIGINT', () => {
    void stop().then(() => process.exit(0));
  });
  process.once('SIGTERM', () => {
    void stop().then(() => process.exit(0));
  });
  process.stdin.resume();
  process.stdin.once('data', (input) => {
    if (String(input).trim() === 'stop') void stop().then(() => process.exit(0));
  });
} catch (error) {
  await cleanup();
  throw error;
}
