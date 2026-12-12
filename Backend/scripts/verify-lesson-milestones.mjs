// Opt-in acceptance against disposable QA data only; never the application DB.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { randomUUID, createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { setTimeout as wait } from 'node:timers/promises';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { config } from '../src/config.ts';
const command = process.argv[2],
  file = path.resolve('.runtime/lesson-milestones.json'),
  folder = path.resolve('../production/qa/evidence/lesson-milestones'),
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
async function auth(credentials) {
  let cookie = '',
    csrf = '';
  const api = async (route, body) => {
    const r = await fetch(origin + '/api/v1' + route, {
      method: body === undefined ? 'GET' : 'POST',
      headers: { Cookie: cookie, 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    for (const c of r.headers.getSetCookie()) cookie = c.split(';')[0];
    const data = await r.json();
    assert.equal(r.status, 200, route + ': ' + JSON.stringify(data));
    if (data.csrfToken) csrf = data.csrfToken;
    return data;
  };
  await api('/auth/csrf');
  await api('/auth/login', credentials);
  return api;
}
try {
  if (command === 'prepare') {
    assert.ok(!fs.existsSync(file), 'Preserve existing fixture');
    fixture.admin = {
      username: 'milestone-admin-' + randomUUID().slice(0, 6),
      password: randomUUID(),
    };
    fixture.students = {};
    for (const platform of ['windows', 'webgl']) {
      const c = { username: 'milestone-' + platform, password: 'Milestone-QA-' + randomUUID() };
      const u = await db.user.create({
        data: {
          username: c.username,
          passwordHash: await bcrypt.hash(c.password, 4),
          displayName: 'Bạn học thử',
          role: 'STUDENT',
        },
      });
      fixture.students[platform] = { ...c, id: u.id };
    }
    await db.user.create({
      data: {
        ...{
          username: fixture.admin.username,
          passwordHash: await bcrypt.hash(fixture.admin.password, 4),
        },
        displayName: 'QA Admin',
        role: 'ADMIN',
      },
    });
    const api = await auth(fixture.admin),
      topic = await api('/cms/topics', { title: 'Cùng cú chinh phục từng bước', sortOrder: 1 });
    fixture.topicId = topic.id;
    await api('/cms/topics/' + topic.id + '/publish', {});
    const unit = await api('/cms/units', {
      topicId: topic.id,
      title: 'Mỗi bước đều đáng tự hào',
      sortOrder: 1,
    });
    await api('/cms/units/' + unit.id + '/publish', {});
    const ids = [];
    for (const [type, count] of [
      ['MULTIPLE_CHOICE', 10],
      ['TRUE_FALSE', 10],
      ['MATCHING', 5],
    ])
      for (let i = 0; i < count; i++) {
        const matching = type === 'MATCHING',
          tf = type === 'TRUE_FALSE',
          left = ['Một', 'Hai', 'Ba'].map((text, j) => ({ id: 'l' + j, text })),
          right = ['1', '2', '3'].map((text, j) => ({ id: 'r' + j, text }));
        const q = await api('/cms/questions', {
          type,
          text: matching
            ? 'Ghép mỗi số với cách viết tương ứng.'
            : tf
              ? 'Hai phần tư bằng một phần hai.'
              : 'Phân số nào bằng một nửa chiếc bánh?',
          explanation:
            'Hai phần tư bằng một phần hai. Khi chia cả tử số và mẫu số cho 2, ta được 1/2.',
          ...(matching
            ? { left, right, pairs: left.map((l, j) => ({ leftId: l.id, rightId: right[j].id })) }
            : {
                options: tf
                  ? [
                      { id: 'true', text: 'Đúng' },
                      { id: 'false', text: 'Sai' },
                    ]
                  : [
                      { id: 'a', text: 'Một phần hai (1/2)' },
                      { id: 'b', text: 'Một phần ba (1/3)' },
                      { id: 'c', text: 'Một phần tư (1/4)' },
                      { id: 'd', text: 'Ba phần tư (3/4)' },
                    ],
                correctOptionId: tf ? 'true' : 'a',
              }),
        });
        await api('/cms/questions/' + q.id + '/publish', { version: 1 });
        ids.push(q.id);
      }
    const set = await api('/cms/quiz-sets', {
        topicId: topic.id,
        title: 'Bộ mẫu kiểm chứng lời động viên',
        questionIds: ids,
      }),
      content = await api('/cms/content'),
      revision = await api('/cms/quiz-sets/' + set.id + '/publish', {
        expectedHash: content.quizSets.find((s) => s.id === set.id).draftHash,
      });
    fixture.levels = [];
    for (const [i, gameMode] of ['CLASSIC_QUIZ', 'TRUE_FALSE', 'MATCHING_PAIRS'].entries()) {
      const title = ['Khám phá phân số', 'Nhận biết đúng sai', 'Ghép số cùng cú'][i],
        l = await api('/cms/levels', {
          unitId: unit.id,
          title,
          description: 'Nội dung kiểm thử tải từ API.',
          sortOrder: i + 1,
          gameMode,
          quizSetRevisionId: revision.id,
        });
      await api('/cms/levels/' + l.id + '/publish', { version: l.draft.version });
      fixture.levels.push({ id: l.id, title, mode: gameMode });
    }
    fs.writeFileSync(file, JSON.stringify(fixture, null, 2));
    console.log('MILESTONE_FIXTURE_READY credentials retained privately in Backend/.runtime');
  } else if (command === 'webgl') {
    process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.resolve('.runtime/browsers');
    const { chromium } = createRequire(import.meta.url)(
      process.env.PLAYWRIGHT_MODULE ||
        'C:/Users/gicha/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright',
    );
    const browser = await chromium.launch({
        headless: true,
        args: ['--enable-unsafe-swiftshader'],
      }),
      context = await browser.newContext({ viewport: { width: 1280, height: 1000 } }),
      page = await context.newPage(),
      replies = [],
      requests = [],
      errors = [],
      results = [],
      milestones = [],
      faults = [];
    page.on('request', (r) => {
      if (r.url().includes('/api/v1/'))
        requests.push({ path: new URL(r.url()).pathname, method: r.method() });
    });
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
    page.on('console', (m) => {
      if (/NullReferenceException|MissingReferenceException/.test(m.text())) errors.push(m.text());
    });
    async function read(route, from, status = 200) {
      const until = Date.now() + 35000;
      while (true) {
        const found = replies
          .slice(from)
          .find((r) => r.path === '/api/v1' + route && r.status === status);
        if (found) return found.data;
        assert.ok(Date.now() < until, 'No response ' + route);
        await wait(70);
      }
    }
    async function click(x, y, double = false) {
      const b = await page.locator('canvas').boundingBox();
      await page.mouse.click(b.x + (x * b.width) / 1280, b.y + (y * b.width) / 1280, {
        clickCount: double ? 2 : 1,
        delay: double ? 30 : 0,
      });
      await wait(180);
    }
    async function perform(route, action) {
      const from = replies.length;
      await action();
      const data = await read(route, from);
      await wait(200);
      return data;
    }
    const shot = (name) =>
      page.screenshot({ path: path.join(folder, 'webgl-' + name + '.png'), fullPage: true });
    try {
      await page.goto(origin + '/game/');
      await page.waitForFunction(() => typeof game !== 'undefined' && game, null, {
        timeout: 180000,
      });
      await read('/auth/me', 0, 401);
      await wait(900);
      await click(300, 565);
      await page.keyboard.type(fixture.students.webgl.username);
      await click(300, 661);
      await page.keyboard.type(fixture.students.webgl.password);
      let topics = await perform('/topics', () => click(300, 737));
      for (const [index, level] of fixture.levels.entries()) {
        if (index) topics = await perform('/topics', () => click(650, 56));
        const ti = topics.topics.findIndex((t) => t.id === fixture.topicId);
        assert.ok(ti >= 0 && ti < 6);
        await perform('/topics/' + fixture.topicId + '/units', () =>
          click(337 + (ti % 2) * 600, 310 + Math.floor(ti / 2) * 176),
        );
        await click(index === 0 ? 342 : index === 1 ? 497 : 652, index === 1 ? 492 : 382);
        const from = replies.length,
          session = await perform('/game-sessions', () => click(640, 509));
        let item = await read('/game-sessions/' + session.id + '/current-item', from);
        assert.equal(session.gameMode, level.mode);
        for (let n = 0; n < session.totalItems; n++) {
          const matching = level.mode === 'MATCHING_PAIRS',
            wrong = !matching && n === (index === 0 ? 0 : 1);
          const choose = async () => {
            if (matching) {
              for (const [left, card] of item.left.entries()) {
                const right = item.right.findIndex(
                  (r) => r.text === { Một: '1', Hai: '2', Ba: '3' }[card.text],
                );
                assert.ok(right >= 0);
                await click(278, 334 + 52 * left);
                await click(1002, 334 + 52 * right);
              }
              await click(1040, 661);
            } else {
              const answer =
                  level.mode === 'TRUE_FALSE'
                    ? wrong
                      ? 'Sai'
                      : 'Đúng'
                    : wrong
                      ? 'Một phần ba (1/3)'
                      : 'Một phần hai (1/2)',
                option = item.options.findIndex((o) => o.text === answer);
              assert.ok(option >= 0);
              await click(339 + (option % 2) * 602, 508 + Math.floor(option / 2) * 86);
            }
          };
          let feedback;
          if (index === 0 && n === 3) {
            let dropped = false;
            await page.route(
              '**/api/v1/game-sessions/*/submissions',
              async (route) => {
                const response = await route.fetch();
                assert.equal(response.status(), 200);
                await response.body();
                await route.abort('failed');
                dropped = true;
              },
              { times: 1 },
            );
            await choose();
            const until = Date.now() + 15000;
            while (!dropped) {
              assert.ok(Date.now() < until);
              await wait(100);
            }
            await wait(900);
            await shot('reconcile-before-streak');
            const state = await perform('/game-sessions/' + session.id, () => click(492, 443));
            feedback = state.feedback;
            assert.equal(await db.submission.count({ where: { itemId: item.id } }), 1);
            faults.push('lost committed third-correct response reconciled once');
          } else feedback = await perform('/game-sessions/' + session.id + '/submissions', choose);
          assert.equal(feedback.correct, !wrong);
          const expected =
            index === 0
              ? n === 3
                ? 'streak'
                : n === 4
                  ? 'halfway'
                  : null
              : index === 1
                ? n === 4
                  ? 'combined'
                  : null
                : n === 2
                  ? 'combined-matching'
                  : null;
          if (expected) {
            const before = requests.length;
            await click(1043, 592, true);
            await wait(300);
            await shot(expected + '-' + level.mode);
            assert.equal(
              requests.length,
              before,
              'Feedback Continue must not fetch next item before interlude dismissal',
            );
            const next = await db.sessionItem.findUniqueOrThrow({
              where: { sessionId_sequence: { sessionId: session.id, sequence: n + 2 } },
            });
            assert.equal(next.startedAt, null);
            assert.equal(next.deadlineAt, null);
            if (index === 0 && n === 3) {
              await wait(16500);
              assert.equal(
                requests.length,
                before,
                'Dwelling longer than question time must not consume next timer',
              );
            }
            const requestStart = requests.length;
            const nextFault = index === 0 && n === 4;
            if (nextFault) {
              await page.route(
                '**/api/v1/game-sessions/*/current-item',
                (route) => route.abort('failed'),
                { times: 1 },
              );
              await click(640, 631);
              await wait(1000);
              await shot('next-item-network-error');
              item = await perform('/game-sessions/' + session.id + '/current-item', () =>
                click(492, 443),
              );
              faults.push('next-item fetch retried without repeating dismissed milestone');
            } else
              item = await perform('/game-sessions/' + session.id + '/current-item', () =>
                click(640, 631, true),
              );
            assert.ok(
              (new Date(item.deadlineAt) - new Date(item.serverTime)) / 1000 >=
                item.allowedSeconds - 1,
            );
            assert.equal(
              requests.slice(requestStart).filter((r) => r.path.endsWith('/current-item')).length,
              nextFault ? 2 : 1,
              'One item fetch, or exactly one retry for injected fault',
            );
            milestones.push({
              mode: level.mode,
              sequence: n + 1,
              kind: expected,
              nextTimerUntouched: true,
              doubleClickGuard: !nextFault,
            });
          } else if (n < session.totalItems - 1)
            item = await perform('/game-sessions/' + session.id + '/current-item', () =>
              click(1043, 592),
            );
          else await perform('/game-sessions/' + session.id + '/finish', () => click(1043, 592));
        }
        await wait(400);
        await shot('result-' + level.mode);
        const saved = await db.gameSession.findUniqueOrThrow({
          where: { id: session.id },
          include: { items: { include: { submission: true } } },
        });
        assert.equal(saved.status, 'COMPLETED');
        assert.equal(saved.accuracy, index < 2 ? 90 : 100);
        assert.ok(saved.items.every((i) => i.submission));
        results.push({
          id: saved.id,
          mode: saved.mode,
          score: saved.totalScore,
          accuracy: saved.accuracy,
          stars: saved.earnedStars,
        });
      }
      assert.deepEqual(errors, []);
      fs.writeFileSync(
        path.join(folder, 'webgl-result.json'),
        JSON.stringify(
          {
            passed: true,
            actualWebGLCanvas: true,
            results,
            milestones,
            faults,
            dwellSeconds: 16.5,
            errors,
          },
          null,
          2,
        ),
      );
      console.log('MILESTONE_WEBGL_THREE_MODES_PASS');
    } catch (e) {
      await shot('failure').catch(() => {});
      fs.writeFileSync(
        path.join(folder, 'webgl-failure.json'),
        JSON.stringify(
          {
            error: String(e),
            replies: replies.map(({ path, status }) => ({ path, status })),
            errors,
          },
          null,
          2,
        ),
      );
      throw e;
    } finally {
      await browser.close();
    }
  } else if (command === 'snapshot') {
    const sessions = await db.gameSession.findMany({
      where: { userId: { in: Object.values(fixture.students).map((s) => s.id) } },
      orderBy: { startedAt: 'asc' },
      include: { items: { include: { submission: true } } },
    });
    const safe = sessions.map((s) => ({
      id: s.id,
      platform: Object.entries(fixture.students).find(([, u]) => u.id === s.userId)[0],
      mode: s.mode,
      status: s.status,
      score: s.totalScore,
      accuracy: s.accuracy,
      stars: s.earnedStars,
      items: s.items.map((i) => ({
        sequence: i.sequence,
        started: !!i.startedAt,
        submitted: !!i.submission,
        correct: i.submission?.feedback?.correct,
      })),
    }));
    fs.writeFileSync(path.join(folder, 'database-snapshot.json'), JSON.stringify(safe, null, 2));
    console.log(JSON.stringify(safe));
  } else if (command === 'cleanup') {
    const pg = (await import('pg')).default,
      admin = new pg.Client({ connectionString: config.databaseUrl });
    await admin.connect();
    try {
      const absent =
        (await admin.query('SELECT 1 FROM pg_database WHERE datname=$1', [fixture.database]))
          .rowCount === 0;
      assert.equal(absent, true, 'Stop the scoped QA server through its stdin first');
      let stopped = false;
      try {
        await fetch(origin + '/api/v1/auth/csrf', { signal: AbortSignal.timeout(1500) });
      } catch {
        stopped = true;
      }
      assert.equal(stopped, true);
      fs.writeFileSync(
        path.join(folder, 'cleanup.json'),
        JSON.stringify(
          { passed: true, database: fixture.database, removed: true, qa3101Stopped: true },
          null,
          2,
        ),
      );
      console.log('MILESTONE_QA_DATABASE_REMOVED_AND_SERVER_STOPPED');
    } finally {
      await admin.end();
    }
  } else if (command === 'live') {
    const live = 'http://localhost:3100',
      proof = JSON.parse(fs.readFileSync(path.join(folder, 'player-proof.json'), 'utf8'));
    assert.equal(proof.passed, true);
    const hashes = proof.buildHashes.filter((f) =>
      f.file.startsWith('Builds/LessonMilestones20261124/WebGL/'),
    );
    for (const file of hashes) {
      const suffix = file.file.slice('Builds/LessonMilestones20261124/WebGL/'.length),
        r = await fetch(live + '/game/' + suffix);
      assert.equal(r.status, 200);
      if (suffix.endsWith('.wasm'))
        assert.ok(r.headers.get('content-type').includes('application/wasm'));
      const h = createHash('sha256');
      for await (const chunk of r.body) h.update(chunk);
      assert.equal(h.digest('hex'), file.sha256);
    }
    process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.resolve('.runtime/browsers');
    const { chromium } = createRequire(import.meta.url)(
      process.env.PLAYWRIGHT_MODULE ||
        'C:/Users/gicha/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright',
    );
    const browser = await chromium.launch({
      headless: true,
      args: ['--enable-unsafe-swiftshader'],
    });
    try {
      const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }),
        errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => {
        if (/NullReferenceException|MissingReferenceException/.test(m.text()))
          errors.push(m.text());
      });
      const me = page.waitForResponse((r) => r.url().endsWith('/api/v1/auth/me'), {
        timeout: 180000,
      });
      await page.goto(live + '/game/?ui=milestones-20261125');
      await page.waitForFunction(() => typeof game !== 'undefined' && game, null, {
        timeout: 180000,
      });
      assert.equal((await me).status(), 401);
      await wait(700);
      assert.deepEqual(errors, []);
      await page.screenshot({ path: path.join(folder, 'live-bootstrap.png'), fullPage: true });
      fs.writeFileSync(
        path.join(folder, 'live-smoke.json'),
        JSON.stringify(
          {
            passed: true,
            url: live + '/game/',
            verifiedCoreFiles: hashes.length,
            viewport: '1280x720',
            errors,
          },
          null,
          2,
        ),
      );
      console.log('MILESTONE_LIVE_HASHES_AND_BOOTSTRAP_PASS');
    } finally {
      await browser.close();
    }
  } else if (command === 'proof') {
    const web = JSON.parse(fs.readFileSync(path.join(folder, 'webgl-result.json'), 'utf8'));
    assert.equal(web.passed, true);
    const sessions = await db.gameSession.findMany({
        where: { userId: { in: Object.values(fixture.students).map((s) => s.id) } },
        include: { items: { include: { submission: true } } },
      }),
      completed = sessions.filter((s) => s.status === 'COMPLETED');
    const native = JSON.parse(fs.readFileSync(path.join(folder, 'windows-observed.json'), 'utf8'));
    assert.equal(native.passed, true);
    const nativeSession = completed.find(
      (s) => s.userId === fixture.students.windows.id && s.mode === 'CLASSIC_QUIZ',
    );
    assert.ok(nativeSession, 'Native Classic completion required');
    assert.equal(nativeSession.totalScore, native.score);
    assert.equal(nativeSession.accuracy, native.accuracy);
    assert.equal(nativeSession.earnedStars, native.stars);
    for (const s of completed) {
      assert.ok(s.items.every((i) => i.submission));
      assert.equal(
        s.totalScore,
        s.items.reduce((n, i) => n + i.submission.awardedScore, 0),
        'No presentation rewards added',
      );
    }
    const root = '../Builds/LessonMilestones20261124',
      files = [
        root + '/Windows/GameGiaoDuc.exe',
        root + '/Windows/GameGiaoDuc_Data/Managed/Assembly-CSharp.dll',
        root + '/Windows/GameGiaoDuc_Data/globalgamemanagers',
        root + '/WebGL/index.html',
        ...fs.readdirSync(root + '/WebGL/Build').map((n) => root + '/WebGL/Build/' + n),
      ],
      hashes = [];
    for (const file of files) {
      const hash = createHash('sha256');
      for await (const chunk of fs.createReadStream(file)) hash.update(chunk);
      hashes.push({
        file: path.relative(path.resolve('..'), path.resolve(file)).replaceAll('\\', '/'),
        sha256: hash.digest('hex'),
      });
    }
    fs.writeFileSync(
      path.join(folder, 'player-proof.json'),
      JSON.stringify(
        {
          passed: true,
          completed: completed.map((s) => ({
            id: s.id,
            mode: s.mode,
            platform: s.userId === fixture.students.windows.id ? 'windows' : 'webgl',
            score: s.totalScore,
            accuracy: s.accuracy,
            stars: s.earnedStars,
          })),
          noExtraRewards: true,
          webglMilestones: web.milestones,
          buildHashes: hashes,
        },
        null,
        2,
      ),
    );
    console.log('MILESTONE_BUILD_AND_DATABASE_PROOF_PASS');
  } else throw new Error('Use prepare, webgl, snapshot, proof, live or cleanup');
} finally {
  await db.$disconnect();
}
