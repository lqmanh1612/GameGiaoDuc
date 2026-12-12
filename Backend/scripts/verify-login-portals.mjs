import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { randomUUID, createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { config } from '../src/config.ts';
const command = process.argv[2],
  file = path.resolve('.runtime/login-portals.json'),
  folder = path.resolve('../production/qa/evidence/login-portals'),
  origin = 'http://localhost:3101';
const fixture =
  command === 'prepare' ? { database: process.argv[3] } : JSON.parse(fs.readFileSync(file, 'utf8'));
assert.match(fixture.database, /^gameduc_adr0011_ui_[a-f0-9]{32}$/);
const url = new URL(config.databaseUrl);
assert.ok(['localhost', '127.0.0.1'].includes(url.hostname));
assert.notEqual(url.pathname, '/' + fixture.database);
url.pathname = '/' + fixture.database;
const db = new PrismaClient({ datasourceUrl: url.href });
fs.mkdirSync(folder, { recursive: true });
try {
  if (command === 'prepare') {
    assert.ok(!fs.existsSync(file));
    fixture.accounts = {};
    const password = 'Portal-QA-' + randomUUID();
    for (const role of ['STUDENT', 'TEACHER', 'ADMIN']) {
      const user = await db.user.create({
        data: {
          username: 'portal-' + role.toLowerCase(),
          displayName: 'QA ' + role,
          role,
          passwordHash: await bcrypt.hash(password, 4),
        },
      });
      fixture.accounts[role] = { username: user.username, password, id: user.id };
    }
    fs.writeFileSync(file, JSON.stringify(fixture, null, 2));
    console.log('PORTAL_FIXTURE_READY private credentials retained locally');
  } else if (command === 'cms' || command === 'resume') {
    process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.resolve('.runtime/browsers');
    const { chromium } = createRequire(import.meta.url)(
      'C:/Users/gicha/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright',
    );
    const browser = await chromium.launch({ headless: true }),
      results = [],
      errors = [];
    async function me(context) {
      return context.request.get(origin + '/api/v1/auth/me');
    }
    async function auth(context, role) {
      const c = await context.request.get(origin + '/api/v1/auth/csrf');
      return context.request.post(origin + '/api/v1/auth/login', {
        headers: { 'X-CSRF-Token': (await c.json()).csrfToken },
        data: {
          username: fixture.accounts[role].username,
          password: fixture.accounts[role].password,
          portal: role,
        },
      });
    }
    try {
      for (const portal of command === 'resume' ? [] : ['STUDENT', 'TEACHER', 'ADMIN'])
        for (const role of ['STUDENT', 'TEACHER', 'ADMIN']) {
          const context = await browser.newContext({ viewport: { width: 1280, height: 900 } }),
            page = await context.newPage();
          page.on('pageerror', (e) => errors.push(e.message));
          await page.goto(origin + '/cms/#login/' + portal.toLowerCase());
          await page.locator('#cms-login button[type=submit], #cms-login .entry-submit').waitFor();
          await page
            .locator('#cms-login input[autocomplete=username]')
            .fill(fixture.accounts[role].username);
          await page.getByLabel('Mật khẩu', { exact: true }).fill(fixture.accounts[role].password);
          const reply = page.waitForResponse((r) => r.url().endsWith('/api/v1/auth/login'));
          await page.locator('#cms-login .entry-submit').click();
          const response = await reply;
          if (role !== portal) {
            assert.equal(response.status(), 403);
            assert.equal((await response.json()).error.code, 'LOGIN_PORTAL_MISMATCH');
            await page.getByRole('alert').filter({ hasText: 'không thuộc khu vực' }).waitFor();
            assert.ok(page.url().endsWith('#login/' + portal.toLowerCase()));
            assert.equal((await me(context)).status(), 401);
            await page.screenshot({
              path: path.join(folder, 'cms-' + role + '-blocked-at-' + portal + '.png'),
              fullPage: true,
            });
          } else {
            assert.equal(response.status(), 200);
            if (role === 'STUDENT') await page.waitForURL('**/game/');
            else
              await page
                .getByRole('heading', {
                  name: role === 'TEACHER' ? 'My Sets' : 'Hành trình tri thức · CMS',
                  exact: true,
                })
                .waitFor();
            assert.equal((await me(context)).status(), 200);
          }
          results.push({
            portal,
            role,
            status: response.status(),
            expected: role === portal ? 'allowed' : 'blocked',
          });
          await context.close();
        }
      for (const role of ['STUDENT', 'TEACHER', 'ADMIN']) {
        const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
        assert.equal((await auth(context, role)).status(), 200);
        const page = await context.newPage(),
          contentRequests = [];
        page.on('request', (r) => {
          if (r.url().endsWith('/api/v1/cms/content')) contentRequests.push(r.url());
        });
        for (const target of ['STUDENT', 'TEACHER', 'ADMIN'].filter((x) => x !== role)) {
          await page.goto(
            origin + '/cms/?portal=' + target.toLowerCase() + '#login/' + target.toLowerCase(),
          );
          await page.getByRole('alert').filter({ hasText: 'không thuộc khu vực' }).waitFor();
          assert.ok(page.url().includes('#login/' + target.toLowerCase()));
          assert.equal((await (await me(context)).json()).user.role, role);
          await page.reload();
          await page.getByRole('alert').filter({ hasText: 'không thuộc khu vực' }).waitFor();
        }
        assert.equal(contentRequests.length, 0, 'No workspace data loaded for wrong portal');
        const resumed =
          role === 'STUDENT'
            ? null
            : page.waitForResponse((r) => r.url().endsWith('/api/v1/cms/content'));
        await page.evaluate((role) => (location.hash = 'login/' + role.toLowerCase()), role);
        if (role === 'STUDENT') await page.waitForURL('**/game/');
        else {
          await page
            .getByRole('heading', {
              name: role === 'TEACHER' ? 'My Sets' : 'Hành trình tri thức · CMS',
              exact: true,
            })
            .waitFor();
          assert.equal((await resumed).status(), 200);
        }
        results.push({
          existingRole: role,
          wrongPortalsBlocked: true,
          reloadPreservesPortal: true,
          resumeCorrectPortal: true,
        });
        await context.close();
      }
      assert.deepEqual(errors, []);
      fs.writeFileSync(
        path.join(folder, command === 'resume' ? 'cms-resume-result.json' : 'cms-result.json'),
        JSON.stringify({ passed: true, matrix: results, errors }, null, 2),
      );
      console.log('CMS_PORTAL_MATRIX_AND_EXISTING_SESSIONS_PASS');
    } catch (e) {
      fs.writeFileSync(path.join(folder, 'cms-error.txt'), String(e));
      throw e;
    } finally {
      await browser.close();
    }
  } else if (command === 'webgl') {
    process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.resolve('.runtime/browsers');
    const { chromium } = createRequire(import.meta.url)(
      'C:/Users/gicha/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright',
    );
    const browser = await chromium.launch({
        headless: true,
        args: ['--enable-unsafe-swiftshader'],
      }),
      context = await browser.newContext({ viewport: { width: 1280, height: 1000 } }),
      page = await context.newPage(),
      replies = [],
      errors = [];
    page.on('response', async (r) => {
      if (r.url().includes('/api/v1/'))
        try {
          replies.push({
            path: new URL(r.url()).pathname,
            status: r.status(),
            data: await r.json(),
          });
        } catch {}
    });
    page.on('pageerror', (e) => errors.push(e.message));
    async function click(x, y) {
      const b = await page.locator('canvas').boundingBox();
      await page.mouse.click(b.x + (x * b.width) / 1280, b.y + (y * b.width) / 1280);
      await page.waitForTimeout(250);
    }
    async function ready() {
      const me = page.waitForResponse((r) => r.url().endsWith('/api/v1/auth/me'), {
        timeout: 180000,
      });
      await page.goto(origin + '/game/');
      await page.waitForFunction(() => typeof game !== 'undefined' && game, null, {
        timeout: 180000,
      });
      const state = await (await me).json();
      await page.waitForTimeout(500);
      return state;
    }
    try {
      await ready();
      for (const role of ['TEACHER', 'ADMIN']) {
        await click(300, 565);
        await page.keyboard.type(fixture.accounts[role].username);
        await click(300, 661);
        await page.keyboard.type(fixture.accounts[role].password);
        const response = page.waitForResponse((r) => r.url().endsWith('/api/v1/auth/login'));
        await click(300, 737);
        assert.equal((await response).status(), 403);
        await page.waitForTimeout(500);
        await page.screenshot({
          path: path.join(folder, 'webgl-' + role + '-blocked.png'),
          fullPage: true,
        });
        assert.equal((await context.request.get(origin + '/api/v1/auth/me')).status(), 401);
        await click(788, 443);
      }
      await click(300, 565);
      await page.keyboard.type(fixture.accounts.STUDENT.username);
      await click(300, 661);
      await page.keyboard.type(fixture.accounts.STUDENT.password);
      const topics = page.waitForResponse((r) => r.url().endsWith('/api/v1/topics'));
      await click(300, 737);
      assert.equal((await topics).status(), 200);
      await page.waitForTimeout(400);
      await page.screenshot({
        path: path.join(folder, 'webgl-student-allowed.png'),
        fullPage: true,
      });
      const csrf = await context.request.get(origin + '/api/v1/auth/csrf');
      const teacher = await context.request.post(origin + '/api/v1/auth/login', {
        headers: { 'X-CSRF-Token': (await csrf.json()).csrfToken },
        data: {
          username: fixture.accounts.TEACHER.username,
          password: fixture.accounts.TEACHER.password,
          portal: 'TEACHER',
        },
      });
      assert.equal(teacher.status(), 200);
      replies.length = 0;
      const restored = await ready();
      await page.screenshot({
        path: path.join(folder, 'webgl-teacher-session-blocked.png'),
        fullPage: true,
      });
      assert.equal(restored.user?.role, 'TEACHER');
      assert.ok(
        !replies.some((r) => r.path.endsWith('/topics')),
        'Teacher browser session must not enter student game',
      );
      assert.deepEqual(errors, []);
      fs.writeFileSync(
        path.join(folder, 'webgl-result.json'),
        JSON.stringify(
          {
            passed: true,
            wrongRoleLoginBlocked: ['TEACHER', 'ADMIN'],
            studentLogin: true,
            teacherCookieBootBlocked: true,
            errors,
          },
          null,
          2,
        ),
      );
      console.log('WEBGL_STUDENT_PORTAL_PASS');
    } catch (e) {
      await page
        .screenshot({ path: path.join(folder, 'webgl-failure.png'), fullPage: true })
        .catch(() => {});
      fs.writeFileSync(
        path.join(folder, 'webgl-error.json'),
        JSON.stringify(
          {
            error: String(e),
            replies: replies.map((r) => ({
              path: r.path,
              status: r.status,
              role: r.data.user?.role,
              error: r.data.error?.code,
            })),
          },
          null,
          2,
        ),
      );
      throw e;
    } finally {
      await browser.close();
    }
  } else if (command === 'live') {
    const live = 'http://localhost:3100',
      proof = JSON.parse(fs.readFileSync(path.join(folder, 'player-proof.json'), 'utf8'));
    assert.equal(proof.passed, true);
    const hashes = proof.buildHashes.filter((f) =>
      f.file.startsWith('Builds/RolePortals20261125/WebGL/'),
    );
    for (const f of hashes) {
      const suffix = f.file.slice('Builds/RolePortals20261125/WebGL/'.length),
        r = await fetch(live + '/game/' + suffix);
      assert.equal(r.status, 200);
      if (suffix.endsWith('.wasm'))
        assert.ok(r.headers.get('content-type').includes('application/wasm'));
      const h = createHash('sha256');
      for await (const c of r.body) h.update(c);
      assert.equal(h.digest('hex'), f.sha256);
    }
    for (const name of ['index.html', 'app.js', 'app.css']) {
      const r = await fetch(live + '/cms/' + name);
      assert.equal(r.status, 200);
      assert.equal(
        createHash('sha256')
          .update(Buffer.from(await r.arrayBuffer()))
          .digest('hex'),
        createHash('sha256')
          .update(fs.readFileSync('../CMS/dist/' + name))
          .digest('hex'),
      );
    }
    process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.resolve('.runtime/browsers');
    const { chromium } = createRequire(import.meta.url)(
      'C:/Users/gicha/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright',
    );
    const browser = await chromium.launch({
      headless: true,
      args: ['--enable-unsafe-swiftshader'],
    });
    try {
      const page = await browser.newPage({ viewport: { width: 1280, height: 1000 } });
      await page.goto(live + '/cms/#login/teacher');
      await page.getByRole('heading', { name: 'Chào thầy cô!' }).waitFor();
      await page.screenshot({ path: path.join(folder, 'live-teacher-login.png'), fullPage: true });
      await page.goto(live + '/game/');
      await page.waitForFunction(() => typeof game !== 'undefined' && game, null, {
        timeout: 180000,
      });
      await page.waitForTimeout(1200);
      await page.screenshot({ path: path.join(folder, 'live-game-login.png'), fullPage: true });
      fs.writeFileSync(
        path.join(folder, 'live-smoke.json'),
        JSON.stringify(
          {
            passed: true,
            webglCoreFiles: hashes.length,
            cmsBundleFiles: 3,
            cmsTeacherLogin: true,
            gameBootstrap: true,
          },
          null,
          2,
        ),
      );
      console.log('LIVE_PORTAL_CMS_GAME_HASHES_AND_BOOTSTRAP_PASS');
    } finally {
      await browser.close();
    }
  } else if (command === 'cleanup') {
    const pg = (await import('pg')).default,
      admin = new pg.Client({ connectionString: config.databaseUrl });
    await admin.connect();
    try {
      assert.equal(
        (await admin.query('SELECT 1 FROM pg_database WHERE datname=$1', [fixture.database]))
          .rowCount,
        0,
      );
      let stopped = false;
      try {
        await fetch(origin + '/api/v1/health', { signal: AbortSignal.timeout(1500) });
      } catch {
        stopped = true;
      }
      assert.equal(stopped, true);
      fs.writeFileSync(
        path.join(folder, 'cleanup.json'),
        JSON.stringify(
          { passed: true, database: fixture.database, qa3101Stopped: true, removed: true },
          null,
          2,
        ),
      );
      console.log('PORTAL_QA_CLEANUP_PASS');
    } finally {
      await admin.end();
    }
  } else if (command === 'proof') {
    for (const name of ['cms-result.json', 'webgl-result.json', 'windows-observed.json'])
      assert.equal(JSON.parse(fs.readFileSync(path.join(folder, name), 'utf8')).passed, true, name);
    const root = '../Builds/RolePortals20261125',
      files = [
        root + '/Windows/GameGiaoDuc.exe',
        root + '/Windows/GameGiaoDuc_Data/Managed/Assembly-CSharp.dll',
        root + '/Windows/GameGiaoDuc_Data/globalgamemanagers',
        root + '/WebGL/index.html',
        ...fs.readdirSync(root + '/WebGL/Build').map((n) => root + '/WebGL/Build/' + n),
      ],
      hashes = [];
    for (const f of files) {
      const h = createHash('sha256');
      for await (const c of fs.createReadStream(f)) h.update(c);
      hashes.push({
        file: path.relative(path.resolve('..'), path.resolve(f)).replaceAll('\\', '/'),
        sha256: h.digest('hex'),
      });
    }
    fs.writeFileSync(
      path.join(folder, 'player-proof.json'),
      JSON.stringify({ passed: true, buildHashes: hashes }, null, 2),
    );
    console.log('PORTAL_PLAYER_PROOF_PASS');
  } else throw Error('Use prepare, cms, resume, webgl, proof, live or cleanup');
} finally {
  await db.$disconnect();
}
