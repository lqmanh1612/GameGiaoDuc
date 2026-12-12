// Final release acceptance: operate exclusively on a disposable localhost QA DB.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { randomUUID, createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { config } from '../src/config.ts';
const folder = path.resolve('../production/qa/evidence/final-builds-20261124');
fs.mkdirSync(folder, { recursive: true });
const privateFile = path.resolve('.runtime/final-builds-20261124.json'),
  origin = 'http://localhost:3101';
const command = process.argv[2],
  fixture =
    command === 'prepare'
      ? { database: process.argv[3] }
      : JSON.parse(fs.readFileSync(privateFile, 'utf8'));
assert.match(fixture.database, /^gameduc_adr0011_ui_[a-f0-9]{32}$/);
const url = new URL(config.databaseUrl);
assert.ok(['127.0.0.1', 'localhost'].includes(url.hostname));
url.pathname = '/' + fixture.database;
const db = new PrismaClient({ datasourceUrl: url.href });
const sha = (b) => createHash('sha256').update(b).digest('hex');
async function client(credential) {
  let cookie = '',
    csrf = '';
  return async (route, body) => {
    const r = await fetch(origin + '/api/v1' + route, {
      method: body === undefined ? 'GET' : 'POST',
      headers: { Cookie: cookie, 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    for (const c of r.headers.getSetCookie()) cookie = c.split(';')[0];
    const data = await r.json();
    assert.equal(r.status, 200, route + ' ' + data.error?.code);
    if (data.csrfToken) csrf = data.csrfToken;
    return data;
  };
}
async function authenticated(credential) {
  const api = await client();
  await api('/auth/csrf');
  await api('/auth/login', credential);
  return api;
}
async function browser() {
  process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.resolve('.runtime/browsers');
  const { chromium } = createRequire(import.meta.url)(
    process.env.PLAYWRIGHT_MODULE ||
      'C:/Users/gicha/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright',
  );
  return chromium.launch({ headless: true, args: ['--enable-unsafe-swiftshader'] });
}
async function snapshot(name) {
  const sessions = await db.gameSession.findMany({
    where: { userId: fixture.studentId },
    orderBy: { startedAt: 'asc' },
    include: { items: { include: { submission: true } } },
  });
  const progress = await db.userLevelProgress.findMany({
    where: { userId: fixture.studentId },
    orderBy: { levelId: 'asc' },
  });
  const best = await db.userModeBest.findMany({
    where: { userId: fixture.studentId },
    orderBy: { levelId: 'asc' },
  });
  const result = {
    observedAt: new Date().toISOString(),
    sessions: sessions.map((s) => ({
      id: s.id,
      levelId: s.levelId,
      mode: s.mode,
      status: s.status,
      score: s.totalScore,
      accuracy: s.accuracy,
      stars: s.earnedStars,
      correctUnits: s.correctUnits,
      totalUnits: s.totalUnits,
      submissions: s.items.filter((i) => i.submission).length,
    })),
    progress,
    best,
  };
  fs.writeFileSync(path.join(folder, name + '.json'), JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result.sessions));
  return result;
}
try {
  if (command === 'prepare') {
    assert.ok(
      !fs.existsSync(privateFile),
      'Keep the existing acceptance fixture; do not overwrite it.',
    );
    fixture.admin = { username: 'qa-admin-' + randomUUID().slice(0, 8), password: randomUUID() };
    fixture.student = { username: 'qa-final-24nov', password: 'Final-QA-' + randomUUID() };
    for (const [role, c] of [
      ['ADMIN', fixture.admin],
      ['STUDENT', fixture.student],
    ]) {
      const u = await db.user.create({
        data: {
          ...{ username: c.username },
          passwordHash: await bcrypt.hash(c.password, 4),
          displayName: 'QA bản cuối ' + role,
          role,
        },
      });
      if (role === 'STUDENT') fixture.studentId = u.id;
    }
    const api = await authenticated(fixture.admin);
    const topic = await api('/cms/topics', { title: 'Kiểm chứng bản cuối 24/11', sortOrder: 1 });
    fixture.topicId = topic.id;
    await api('/cms/topics/' + topic.id + '/publish', {});
    const unit = await api('/cms/units', {
      topicId: topic.id,
      title: 'Classic → Đúng Sai → Ghép cặp',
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
          tf = type === 'TRUE_FALSE';
        const left = ['Một', 'Hai', 'Ba'].map((text, j) => ({ id: 'l' + j, text })),
          right = ['1', '2', '3'].map((text, j) => ({ id: 'r' + j, text }));
        const q = await api('/cms/questions', {
          type,
          text: matching
            ? 'Ghép số ' + (i + 1)
            : tf
              ? 'Hai cộng hai bằng bốn. Mục ' + (i + 1)
              : 'Hai cộng hai bằng bao nhiêu? Mục ' + (i + 1),
          explanation: 'Nội dung QA từ CMS.',
          ...(matching
            ? { left, right, pairs: left.map((l, j) => ({ leftId: l.id, rightId: right[j].id })) }
            : {
                options: tf
                  ? [
                      { id: 'true', text: 'Đúng' },
                      { id: 'false', text: 'Sai' },
                    ]
                  : [
                      { id: 'a', text: '4' },
                      { id: 'b', text: '3' },
                    ],
                correctOptionId: tf ? 'true' : 'a',
              }),
        });
        await api('/cms/questions/' + q.id + '/publish', { version: 1 });
        ids.push(q.id);
      }
    const set = await api('/cms/quiz-sets', {
      topicId: topic.id,
      title: 'Bộ QA ba chế độ',
      questionIds: ids,
    });
    const content = await api('/cms/content');
    const revision = await api('/cms/quiz-sets/' + set.id + '/publish', {
      expectedHash: content.quizSets.find((s) => s.id === set.id).draftHash,
    });
    fixture.levels = [];
    for (const [i, gameMode] of ['CLASSIC_QUIZ', 'TRUE_FALSE', 'MATCHING_PAIRS'].entries()) {
      const title = ['QA Classic', 'QA Đúng Sai', 'QA Ghép cặp'][i],
        level = await api('/cms/levels', {
          unitId: unit.id,
          title,
          description: 'Nội dung được xuất bản sau build để kiểm chứng API động.',
          sortOrder: i + 1,
          gameMode,
          quizSetRevisionId: revision.id,
        });
      fixture.levels.push({ id: level.id, title, mode: gameMode });
    }
    fs.writeFileSync(privateFile, JSON.stringify(fixture, null, 2));
    const student = await authenticated(fixture.student);
    const before = await student('/topics/' + topic.id + '/units');
    assert.equal(before.units.flatMap((u) => u.levels).length, 0);
    fs.writeFileSync(
      path.join(folder, 'before-publication.json'),
      JSON.stringify(
        { observedAt: new Date().toISOString(), visibleLevels: 0, contentCreatedAfterBuild: true },
        null,
        2,
      ),
    );
    const files = [
      '../Builds/DirectCurriculum20261123/Windows/GameGiaoDuc.exe',
      '../Builds/DirectCurriculum20261123/Windows/GameGiaoDuc_Data/Managed/Assembly-CSharp.dll',
      '../Builds/DirectCurriculum20261123/Windows/GameGiaoDuc_Data/globalgamemanagers',
      ...[
        'index.html',
        ...fs.readdirSync('../Builds/ReleaseWebGL/Build').map((n) => 'Build/' + n),
      ].map((n) => '../Builds/ReleaseWebGL/' + n),
    ];
    fs.writeFileSync(
      path.join(folder, 'build-hashes.json'),
      JSON.stringify(
        files.map((file) => ({
          file,
          sha256: sha(fs.readFileSync(file)),
          lastWriteTime: fs.statSync(file).mtime.toISOString(),
        })),
        null,
        2,
      ),
    );
    console.log(
      'FINAL_FIXTURE_READY private credentials stored; all three Levels remain unpublished',
    );
  } else if (command === 'publish') {
    const b = await browser();
    try {
      const c = await b.newContext({ viewport: { width: 1366, height: 1000 } });
      const api = await authenticated(fixture.admin); // separate requests below establish the browser cookie
      const csrf = (await c.request.get(origin + '/api/v1/auth/csrf').then((r) => r.json()))
        .csrfToken;
      assert.equal(
        (
          await c.request.post(origin + '/api/v1/auth/login', {
            headers: { 'X-CSRF-Token': csrf },
            data: fixture.admin,
          })
        ).status(),
        200,
      );
      const p = await c.newPage();
      await p.goto(origin + '/cms/');
      await p.getByRole('button', { name: 'Quản lý nâng cao', exact: true }).click();
      for (const level of fixture.levels) {
        const row = p.locator('article').filter({ hasText: level.title });
        await row.getByRole('button', { name: 'Chỉnh bài học', exact: true }).click();
        await p.getByLabel('Tên bài học', { exact: true }).waitFor();
        const published = p.waitForResponse(
          (r) =>
            r.url().endsWith('/cms/levels/' + level.id + '/publish') &&
            r.request().method() === 'POST',
        );
        await p.getByRole('button', { name: 'Xuất bản bài học', exact: true }).click();
        assert.equal((await published).status(), 200);
        await p.getByRole('status').filter({ hasText: 'Đã xuất bản bài học.' }).waitFor();
      }
      await p.screenshot({ path: path.join(folder, 'cms-published.png'), fullPage: true });
      const student = await authenticated(fixture.student);
      const after = await student('/topics/' + fixture.topicId + '/units');
      assert.deepEqual(
        after.units.flatMap((u) => u.levels).map((l) => l.isUnlocked),
        [true, false, false],
      );
      fs.writeFileSync(
        path.join(folder, 'after-publication.json'),
        JSON.stringify(
          {
            observedAt: new Date().toISOString(),
            actualCmsUiPublication: true,
            levels: after.units.flatMap((u) => u.levels),
          },
          null,
          2,
        ),
      );
      console.log('CMS_UI_PUBLISH_3_MODES_PASS');
    } finally {
      await b.close();
    }
  } else if (command === 'snapshot') {
    await snapshot(process.argv[3] || 'snapshot');
  } else if (command === 'expire') {
    const n = await db.authSession.deleteMany({
      where: { sess: { path: ['userId'], equals: fixture.studentId } },
    });
    console.log('QA_STUDENT_SESSIONS_REVOKED ' + n.count);
  } else if (command === 'finalize') {
    const state = await snapshot('final-database');
    assert.equal(state.sessions.length, 7);
    assert.ok(state.sessions.every((s) => s.status === 'COMPLETED'));
    assert.equal(
      state.sessions.reduce((n, s) => n + s.submissions, 0),
      60,
    );
    const replay = state.sessions.at(-1);
    assert.equal(replay.score, 130);
    assert.equal(replay.accuracy, 10);
    assert.equal(replay.stars, 0);
    assert.equal(state.progress.length, 3);
    assert.ok(state.progress.every((p) => p.isUnlocked && p.bestStars === 3));
    assert.equal(state.best.find((b) => b.mode === 'CLASSIC_QUIZ').bestScore, 1610);
    const one = JSON.parse(
      fs.readFileSync(path.join(folder, 'windows-reconciled.json'), 'utf8'),
    ).sessions.at(-1);
    assert.equal(one.submissions, 1);
    assert.equal(one.score, 130);
    const admin = await authenticated(fixture.admin),
      reports = await admin('/reports');
    const correct = state.sessions.reduce((n, s) => n + s.correctUnits, 0),
      total = state.sessions.reduce((n, s) => n + s.totalUnits, 0);
    assert.equal(reports.summary.completedAttempts, 7);
    assert.equal(reports.summary.passedAttempts, 6);
    assert.equal(reports.summary.distinctLearners, 1);
    assert.equal(reports.summary.correctUnits, correct);
    assert.equal(reports.summary.totalUnits, total);
    assert.equal(reports.summary.weightedAccuracy, (100 * correct) / total);
    for (const row of reports.byMode) {
      const sessions = state.sessions.filter((s) => s.mode === row.mode);
      assert.equal(row.completedAttempts, sessions.length);
      assert.equal(
        row.correctUnits,
        sessions.reduce((n, s) => n + s.correctUnits, 0),
      );
    }
    const matching = await db.submission.findMany({
      where: {
        item: { session: { id: state.sessions.find((s) => s.mode === 'MATCHING_PAIRS').id } },
      },
      orderBy: { submittedAt: 'asc' },
    });
    assert.ok(
      matching.some(
        (s) => s.feedback.timedOut && s.correctUnits === 3 && s.feedback.speedBonus === 0,
      ),
    );
    const hashes = JSON.parse(fs.readFileSync(path.join(folder, 'build-hashes.json'), 'utf8'));
    for (const entry of hashes)
      assert.equal(sha(fs.readFileSync(entry.file)), entry.sha256, 'Build changed: ' + entry.file);
    const b = await browser();
    let webglLogout = false;
    try {
      const c = await b.newContext({ viewport: { width: 1366, height: 1000 } }),
        token = (await c.request.get(origin + '/api/v1/auth/csrf').then((r) => r.json())).csrfToken;
      assert.equal(
        (
          await c.request.post(origin + '/api/v1/auth/login', {
            headers: { 'X-CSRF-Token': token },
            data: fixture.admin,
          })
        ).status(),
        200,
      );
      const p = await c.newPage();
      await p.goto(origin + '/cms/');
      await p
        .getByRole('navigation', { name: 'Quản lý nội dung' })
        .getByRole('button', { name: 'Báo cáo', exact: true })
        .click();
      await p.getByRole('heading', { name: 'Báo cáo học tập', exact: true }).waitFor();
      await p.screenshot({ path: path.join(folder, 'dashboard-final.png'), fullPage: true });
      const s = await b.newContext({ viewport: { width: 1280, height: 1000 } }),
        csrf = (await s.request.get(origin + '/api/v1/auth/csrf').then((r) => r.json())).csrfToken;
      assert.equal(
        (
          await s.request.post(origin + '/api/v1/auth/login', {
            headers: { 'X-CSRF-Token': csrf },
            data: fixture.student,
          })
        ).status(),
        200,
      );
      const game = await s.newPage(),
        boot = game.waitForResponse(
          (r) => r.url().endsWith('/api/v1/topics') && r.status() === 200,
        );
      await game.goto(origin + '/game/');
      await game.waitForFunction(
        () => typeof window.game !== 'undefined' || (typeof game !== 'undefined' && game),
        null,
        { timeout: 180000 },
      );
      await boot;
      await new Promise((r) => setTimeout(r, 1200));
      const box = await game.locator('canvas').boundingBox(),
        logout = game.waitForResponse(
          (r) => r.url().endsWith('/auth/logout') && r.request().method() === 'POST',
        );
      await game.mouse.click(box.x + (1148 * box.width) / 1280, box.y + (136 * box.width) / 1280);
      assert.equal((await logout).status(), 200);
      assert.equal((await s.request.get(origin + '/api/v1/auth/me')).status(), 401);
      await game.screenshot({ path: path.join(folder, 'webgl-08-logout.png'), fullPage: true });
      webglLogout = true;
    } finally {
      await b.close();
    }
    const proof = {
      passed: true,
      observedAt: new Date().toISOString(),
      sameAccountTwoPlatforms: true,
      actualCmsPublication: true,
      completedSessions: 7,
      storedSubmissions: 60,
      correctUnits: correct,
      totalUnits: total,
      passedAttempts: 6,
      lowerReplayPreservesBest: true,
      windowsReconcileOneSubmission: true,
      matchingDeadlineKeepsPairsWithZeroSpeed: true,
      webglLogout,
      frozenBuildHashesUnchanged: hashes.length,
      summary: reports.summary,
      byMode: reports.byMode,
    };
    fs.writeFileSync(path.join(folder, 'final-proof.json'), JSON.stringify(proof, null, 2));
    console.log('FINAL_BUILD_DATABASE_REPORTS_HASHES_LOGOUT_PASS');
  } else throw new Error('Unknown command');
} finally {
  await db.$disconnect();
}
