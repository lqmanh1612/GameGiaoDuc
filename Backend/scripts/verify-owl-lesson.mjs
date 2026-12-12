// Scoped presentation acceptance. Never points at the application database.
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
  file = path.resolve('.runtime/owl-lesson-ui.json'),
  folder = path.resolve('../production/qa/evidence/owl-lesson-ui'),
  origin = 'http://localhost:3101';
const fixture =
  command === 'prepare' ? { database: process.argv[3] } : JSON.parse(fs.readFileSync(file, 'utf8'));
assert.match(fixture.database, /^gameduc_adr0011_ui_[a-f0-9]{32}$/);
const url = new URL(config.databaseUrl);
assert.ok(['localhost', '127.0.0.1'].includes(url.hostname));
url.pathname = '/' + fixture.database;
const db = new PrismaClient({ datasourceUrl: url.href });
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
    assert.ok(!fs.existsSync(file), 'Do not replace an existing QA fixture');
    fixture.admin = { username: 'owl-admin-' + randomUUID().slice(0, 6), password: randomUUID() };
    fixture.student = { username: 'owl-ui-student', password: 'Owl-QA-' + randomUUID() };
    for (const [role, c] of [
      ['ADMIN', fixture.admin],
      ['STUDENT', fixture.student],
    ]) {
      const u = await db.user.create({
        data: {
          username: c.username,
          passwordHash: await bcrypt.hash(c.password, 4),
          displayName: 'Bạn học thử',
          role,
        },
      });
      if (role === 'STUDENT') fixture.studentId = u.id;
    }
    const api = await auth(fixture.admin),
      topic = await api('/cms/topics', { title: 'Cùng cú khám phá phân số', sortOrder: 1 });
    fixture.topicId = topic.id;
    await api('/cms/topics/' + topic.id + '/publish', {});
    const unit = await api('/cms/units', {
      topicId: topic.id,
      title: 'Ba cách học cùng cú',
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
        title: 'Bộ mẫu UI cùng cú',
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
          description: 'Nội dung mẫu được tải từ API, phục vụ kiểm thử giao diện.',
          sortOrder: i + 1,
          gameMode,
          quizSetRevisionId: revision.id,
        });
      await api('/cms/levels/' + l.id + '/publish', { version: l.draft.version });
      fixture.levels.push({ id: l.id, title, mode: gameMode });
    }
    fs.writeFileSync(file, JSON.stringify(fixture, null, 2));
    console.log('OWL_UI_FIXTURE_READY credentials retained privately in Backend/.runtime');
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
      errors = [],
      results = [];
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
        await wait(100);
      }
    }
    async function click(x, y) {
      const b = await page.locator('canvas').boundingBox();
      await page.mouse.click(b.x + (x * b.width) / 1280, b.y + (y * b.width) / 1280);
      await wait(250);
    }
    async function perform(route, action) {
      const from = replies.length;
      await action();
      const data = await read(route, from);
      await wait(250);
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
      await wait(1200);
      await shot('login');
      await click(300, 565);
      await page.keyboard.type(fixture.student.username);
      await click(300, 661);
      await page.keyboard.type(fixture.student.password);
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
            wrong = !matching && n === 0;
          if (!n) {
            await wait(500);
            await shot('question-' + level.mode);
          }
          const feedback = await perform(
            '/game-sessions/' + session.id + '/submissions',
            async () => {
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
            },
          );
          assert.equal(feedback.correct, !wrong);
          if (n < 2) {
            await wait(350);
            await shot((wrong ? 'incorrect-' : 'correct-') + level.mode);
          }
          if (n < session.totalItems - 1)
            item = await perform('/game-sessions/' + session.id + '/current-item', () =>
              click(1043, 592),
            );
          else await perform('/game-sessions/' + session.id + '/finish', () => click(1043, 592));
        }
        await wait(700);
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
            source: 'QA CMS REST fixtures',
            results,
            errors,
          },
          null,
          2,
        ),
      );
      console.log('OWL_WEBGL_THREE_MODES_PASS');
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
      where: { userId: fixture.studentId },
      orderBy: { startedAt: 'asc' },
      include: { items: { include: { submission: true } } },
    });
    fs.writeFileSync(
      path.join(folder, process.argv[3] || 'player-snapshot.json'),
      JSON.stringify(
        sessions.map((s) => ({
          id: s.id,
          mode: s.mode,
          status: s.status,
          score: s.totalScore,
          accuracy: s.accuracy,
          stars: s.earnedStars,
          submissions: s.items.filter((i) => i.submission).length,
        })),
        null,
        2,
      ),
    );
    console.log('OWL_QA_SNAPSHOT_SAVED');
  } else if (command === 'finalize') {
    const web = JSON.parse(fs.readFileSync(path.join(folder, 'webgl-result.json'), 'utf8'));
    assert.equal(web.passed, true);
    assert.deepEqual(web.errors, []);
    const sessions = await db.gameSession.findMany({
        where: { userId: fixture.studentId },
        orderBy: { startedAt: 'asc' },
        include: { items: { include: { submission: true } } },
      }),
      completed = sessions.filter((s) => s.status === 'COMPLETED');
    assert.equal(completed.length, 6);
    assert.equal(
      completed.reduce((n, s) => n + s.items.filter((i) => i.submission).length, 0),
      50,
    );
    const native = completed.filter((s) => !web.results.some((w) => w.id === s.id));
    assert.equal(native.length, 3);
    for (const [mode, score, accuracy, stars] of [
      ['CLASSIC_QUIZ', 1494, 90, 3],
      ['TRUE_FALSE', 1495, 90, 3],
      ['MATCHING_PAIRS', 1501, (100 * 13) / 15, 2],
    ]) {
      const s = native.find((s) => s.mode === mode);
      assert.ok(s);
      assert.equal(s.totalScore, score);
      assert.ok(Math.abs(s.accuracy - accuracy) < 0.001);
      assert.equal(s.earnedStars, stars);
    }
    const matching = native.find((s) => s.mode === 'MATCHING_PAIRS'),
      timeouts = matching.items.map((i) => i.submission.feedback).filter((f) => f.timedOut);
    assert.ok(timeouts.length >= 1);
    assert.ok(timeouts.every((f) => f.speedBonus === 0));
    assert.ok(timeouts.some((f) => f.correctPairs > 0 && f.awardedScore > 0));
    const progress = await db.userLevelProgress.findMany({
        where: { userId: fixture.studentId, levelId: { in: fixture.levels.map((l) => l.id) } },
      }),
      best = await db.userModeBest.findMany({ where: { userId: fixture.studentId } });
    assert.equal(progress.length, 3);
    assert.ok(progress.every((p) => p.bestStars === 3 && p.isUnlocked));
    for (const w of web.results)
      assert.equal(
        best.find(
          (b) => b.levelId === completed.find((s) => s.id === w.id).levelId && b.mode === w.mode,
        ).bestScore,
        w.score,
      );
    const build = '../Builds/OwlLesson20261124',
      files = [
        build + '/Windows/GameGiaoDuc.exe',
        build + '/Windows/GameGiaoDuc_Data/Managed/Assembly-CSharp.dll',
        build + '/Windows/GameGiaoDuc_Data/globalgamemanagers',
        build + '/WebGL/index.html',
        ...fs.readdirSync(build + '/WebGL/Build').map((n) => build + '/WebGL/Build/' + n),
      ];
    const hashes = [];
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
          completedSessions: 6,
          completedSubmissions: 50,
          windows: native.map((s) => ({
            id: s.id,
            mode: s.mode,
            score: s.totalScore,
            accuracy: s.accuracy,
            stars: s.earnedStars,
          })),
          webgl: web.results,
          matchingTimeouts: timeouts,
          sharedBestPreserved: true,
          progress,
          otherRuns: sessions
            .filter((s) => s.status !== 'COMPLETED')
            .map((s) => ({ id: s.id, status: s.status, score: s.totalScore })),
          buildHashes: hashes,
          nativeEvidence:
            'Observed manually with Sky; windows-*.png screenshots. Database assertions automated here.',
        },
        null,
        2,
      ),
    );
    console.log('OWL_TWO_PLAYERS_DATABASE_PROOF_PASS');
  } else throw new Error('Use prepare, webgl, snapshot or finalize');
} finally {
  await db.$disconnect();
}
