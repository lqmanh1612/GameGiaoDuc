// Fresh source/lockfile installation on this machine, isolated NEW database and
// API port. This is not proof of a separate physical teammate machine.
import '../src/config.js';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import assert from 'node:assert/strict';
import pg from 'pg';
import { config } from '../src/config.js';
const root = path.resolve('.runtime/onboarding-' + Date.now()),
  backend = path.join(root, 'Backend'),
  cms = path.join(root, 'CMS'),
  npm = path.join(path.dirname(process.execPath), 'node_modules/npm/bin/npm-cli.js');
assert.ok(fs.existsSync(npm));
fs.mkdirSync(backend, { recursive: true });
fs.mkdirSync(cms, { recursive: true });
for (const entry of [
  'src',
  'scripts',
  'prisma',
  'public',
  'package.json',
  'package-lock.json',
  'tsconfig.json',
  '.env.example',
])
  fs.cpSync(entry, path.join(backend, entry), { recursive: true });
for (const entry of fs
  .readdirSync('../CMS')
  .filter((name) => /\.(tsx?|css|mjs|json|svg)$/.test(name)))
  fs.copyFileSync('../CMS/' + entry, path.join(cms, entry));
const name = 'mvp_onboarding_' + randomUUID().replaceAll('-', ''),
  url = new URL(config.databaseUrl);
url.pathname = '/' + name;
const password = randomBytes(18).toString('base64url'),
  env = {
    ...process.env,
    DATABASE_URL: url.toString(),
    SESSION_SECRET: randomBytes(32).toString('hex'),
    DEMO_PASSWORD: password,
    DEMO_USERNAME: 'demo',
    PORT: '3101',
    APP_ORIGIN: 'http://localhost:3101',
    NODE_ENV: 'development',
  };
fs.mkdirSync(path.join(backend, '.runtime'));
fs.writeFileSync(
  path.join(backend, '.runtime/config.json'),
  JSON.stringify({
    DATABASE_URL: env.DATABASE_URL,
    SESSION_SECRET: env.SESSION_SECRET,
    DEMO_PASSWORD: password,
    DEMO_USERNAME: 'demo',
  }),
);
const admin = new pg.Client({ connectionString: config.databaseUrl }),
  checks: any[] = [];
let created = false,
  server: ReturnType<typeof spawn> | undefined;
function run(label: string, args: string[], cwd = backend) {
  const start = Date.now();
  try {
    execFileSync(process.execPath, args, { cwd, env, stdio: 'pipe', timeout: 300000 });
    checks.push({ label, passed: true, milliseconds: Date.now() - start });
    console.log(label + ' PASS');
  } catch (e: any) {
    const detail = String(e.stderr || e.stdout || e.message)
      .replace(/postgres(?:ql)?:\/\/[^\s]+/g, '[database URL redacted]')
      .replaceAll(env.SESSION_SECRET, '[secret]')
      .replaceAll(password, '[password]');
    throw Error(label + ' failed: ' + detail.slice(0, 2200));
  }
}
try {
  await admin.connect();
  assert.match(name, /^mvp_onboarding_[a-f0-9]{32}$/);
  await admin.query(
    'CREATE DATABASE "' +
      name +
      "\" TEMPLATE template0 ENCODING 'UTF8' LC_COLLATE 'C' LC_CTYPE 'C'",
  );
  created = true;
  run('Fresh Backend npm ci', [npm, 'ci', '--no-audit', '--no-fund']);
  run('Prisma generate', ['node_modules/prisma/build/index.js', 'generate']);
  run('Prisma migrate deploy', ['node_modules/prisma/build/index.js', 'migrate', 'deploy']);
  run('Development seed', ['--import', 'tsx', 'prisma/seed-learning-path.ts']);
  run('Teacher bootstrap', ['--import', 'tsx', 'scripts/seed-teacher.ts']);
  run('Backend typecheck', [npm, 'run', 'build']);
  run('Fresh CMS npm ci', [npm, 'ci', '--no-audit', '--no-fund'], cms);
  run('Fresh CMS build', [npm, 'run', 'build'], cms);
  server = spawn(process.execPath, ['--import', 'tsx', 'src/server.ts'], {
    cwd: backend,
    env,
    stdio: 'ignore',
    windowsHide: true,
  });
  let ready = false;
  for (let i = 0; i < 40; i++) {
    try {
      if ((await fetch('http://localhost:3101/api/v1/auth/csrf')).status === 200) {
        ready = true;
        break;
      }
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  assert.ok(ready, 'Isolated API startup failed');
  let cookie = '',
    csrf = '';
  async function req(route: string, body?: any) {
    const r = await fetch('http://localhost:3101/api/v1' + route, {
      method: body === undefined ? 'GET' : 'POST',
      headers: { Cookie: cookie, 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const set = r.headers.getSetCookie();
    if (set.length) cookie = set.at(-1)!.split(';')[0];
    return { status: r.status, data: (await r.json()) as any };
  }
  csrf = (await req('/auth/csrf')).data.csrfToken;
  const login = await req('/auth/login', { username: 'demo', password });
  assert.equal(login.status, 200);
  csrf = login.data.csrfToken;
  assert.equal((await req('/auth/me')).status, 200);
  const levels = await req('/levels');
  assert.equal(levels.status, 200);
  assert.ok(levels.data.levels.length >= 2);
  assert.equal((await req('/cms/content')).status, 403);
  assert.equal((await req('/auth/logout', {})).status, 200);
  assert.equal((await req('/auth/me')).status, 401);
  checks.push({ label: 'Fresh isolated API cookie login/content/role/logout', passed: true });
  fs.writeFileSync(
    '../production/qa/evidence/practice-history/onboarding.json',
    JSON.stringify(
      {
        passed: true,
        observedAt: new Date().toISOString(),
        checks,
        sourceAndLockfilesOnly: true,
        noOriginalRuntimeCopied: true,
        isolatedNewDatabase: true,
        isolatedPort: 3101,
        existingDatabaseNotModified: true,
        scope:
          'Fresh directory/dependencies/database on current machine; PostgreSQL cluster, Node and OS shared. Separate physical machine and fresh Unity import NOT tested.',
      },
      null,
      2,
    ),
  );
  console.log('ISOLATED_ONBOARDING_PASS');
} finally {
  if (server) {
    server.kill();
    await new Promise((r) => server!.once('exit', r));
  }
  if (created) {
    assert.match(name, /^mvp_onboarding_[a-f0-9]{32}$/);
    await admin.query('DROP DATABASE "' + name + '"');
  }
  await admin.end();
}
