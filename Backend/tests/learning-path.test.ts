import '../src/config.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { PrismaClient, type Level } from '@prisma/client';
import { createApp } from '../src/app.js';

test('GDD v2: 5/10 fails, 6/10 unlocks across Unit, replay preserves best, pinned revisions and auth expiry', async () => {
  const db = new PrismaClient();
  const service = createApp(db);
  const server = service.app.listen(0, '127.0.0.1');
  await new Promise<void>((r) => server.once('listening', r));
  const base = `http://127.0.0.1:${(server.address() as { port: number }).port}/api/v1`;
  let cookie = '',
    csrf = '';
  const username = 'lp-' + randomUUID(),
    password = randomUUID();
  const user = await db.user.create({
    data: { username, passwordHash: await bcrypt.hash(password, 4), displayName: 'LP Test' },
  });
  const seed = await db.level.findUniqueOrThrow({
    where: { id: '21000000-0000-4000-8000-000000000001' },
    include: { publishedRevision: true },
  });
  const topic = await db.topic.create({
    data: {
      ownerUserId: '00000000-0000-4000-8000-000000000001',
      title: 'LP test fixture',
      distribution: 'CURRICULUM',
      status: 'PUBLISHED',
    },
  });
  const units = await Promise.all(
    [1, 2, 3].map((sortOrder) =>
      db.unit.create({
        data: { topicId: topic.id, title: 'Unit ' + sortOrder, sortOrder, status: 'PUBLISHED' },
      }),
    ),
  );
  const levels: Level[] = [];
  for (let i = 0; i < 2; i++) {
    const level = await db.level.create({
      data: {
        topicId: topic.id,
        unitId: units[i].id,
        title: 'Fixture ' + i,
        sortOrder: 1,
        status: 'PUBLISHED',
        rules: seed.rules!,
      },
    });
    const rev = await db.levelRevision.create({
      data: {
        levelId: level.id,
        revisionNumber: 1,
        gameMode: 'CLASSIC_QUIZ',
        quizSetRevisionId: seed.publishedRevision!.quizSetRevisionId,
        rules: seed.rules!,
      },
    });
    levels.push(
      await db.level.update({ where: { id: level.id }, data: { publishedRevisionId: rev.id } }),
    );
  }
  async function request(path: string, body?: unknown) {
    const response = await fetch(base + path, {
      method: body === undefined ? 'GET' : 'POST',
      headers: { Cookie: cookie, 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const set = response.headers.get('set-cookie');
    if (set) cookie = set.split(';')[0];
    return { status: response.status, body: (await response.json()) as any };
  }
  async function login() {
    csrf = (await request('/auth/csrf')).body.csrfToken;
    const r = await request('/auth/login', { username, password });
    assert.equal(r.status, 200);
    csrf = r.body.csrfToken;
    assert.equal(r.body.user.role, 'STUDENT');
  }
  const path = async () => (await request(`/topics/${topic.id}/units`)).body;
  async function play(correctCount: number) {
    const start = await request('/game-sessions', {
      levelId: levels[0].id,
      requestId: randomUUID(),
    });
    assert.equal(start.status, 200);
    assert.equal(start.body.gameMode, 'CLASSIC_QUIZ');
    const id = start.body.id;
    const seen = new Set();
    const pinned = await db.gameSession.findUniqueOrThrow({ where: { id } });
    assert.equal(pinned.levelRevisionId, levels[0].publishedRevisionId);
    for (let i = 0; i < 10; i++) {
      const current = (await request(`/game-sessions/${id}/current-item`)).body;
      assert.equal(current.explanation, undefined);
      assert.equal(current.answerKey, undefined);
      assert.equal(seen.has(current.id), false);
      seen.add(current.id);
      const item = await db.sessionItem.findUniqueOrThrow({ where: { id: current.id } });
      const key = (item.answerKey as any).optionId;
      const selected = i < correctCount ? key : current.options.find((o: any) => o.id !== key).id;
      const reply = await request(`/game-sessions/${id}/submissions`, {
        itemId: item.id,
        selectedOptionId: selected,
      });
      assert.equal(reply.status, 200);
      assert.ok(reply.body.correctAnswer);
      assert.ok(reply.body.explanation);
      assert.equal((await request(`/game-sessions/${id}`)).body.lastItemId, item.id);
    }
    const result = await request(`/game-sessions/${id}/finish`, {});
    assert.equal(result.status, 200);
    return result.body;
  }
  try {
    await login();
    assert.equal((await path()).units[2].levels.length, 0);
    assert.equal((await path()).units[1].levels[0].isUnlocked, false);
    assert.equal(
      (await request('/game-sessions', { levelId: levels[1].id, requestId: randomUUID() })).status,
      403,
    );
    assert.equal(
      (
        await request('/game-sessions', {
          levelId: levels[0].id,
          requestId: randomUUID(),
          mode: 'CLASSIC_QUIZ',
        })
      ).status,
      400,
    );
    const fail = await play(5);
    assert.equal(fail.accuracy, 50);
    assert.equal(fail.stars, 0);
    assert.ok(fail.score > 500);
    assert.equal((await path()).units[1].levels[0].isUnlocked, false);
    const pass = await play(6);
    assert.equal(pass.accuracy, 60);
    assert.equal(pass.stars, 1);
    assert.equal((await path()).units[1].levels[0].isUnlocked, true);
    await play(2);
    assert.equal((await path()).units[0].levels[0].bestStars, 1);
    assert.equal((await path()).units[1].levels[0].isUnlocked, true);
    const pinnedStart = await request('/game-sessions', {
      levelId: levels[1].id,
      requestId: randomUUID(),
    });
    assert.equal(pinnedStart.status, 200);
    const beforePublish = await db.gameSession.findUniqueOrThrow({
      where: { id: pinnedStart.body.id },
      include: { items: true },
    });
    const revision2 = await db.levelRevision.create({
      data: {
        levelId: levels[1].id,
        revisionNumber: 2,
        gameMode: 'CLASSIC_QUIZ',
        quizSetRevisionId: seed.publishedRevision!.quizSetRevisionId,
        rules: { ...(seed.rules as any), count: 11 },
      },
    });
    await db.level.update({
      where: { id: levels[1].id },
      data: { publishedRevisionId: revision2.id },
    });
    const afterPublish = await db.gameSession.findUniqueOrThrow({
      where: { id: pinnedStart.body.id },
      include: { items: true },
    });
    assert.deepEqual(afterPublish, beforePublish); // New publication cannot rewrite active content, answer keys or rules.
    assert.equal(
      (await request(`/game-sessions/${pinnedStart.body.id}/current-item`)).body.totalItems,
      10,
    );
    assert.equal(
      (await request('/game-sessions', { levelId: levels[1].id, requestId: randomUUID() })).status,
      422,
    );
    const unsupported = await db.levelRevision.create({
      data: {
        levelId: levels[1].id,
        revisionNumber: 3,
        gameMode: 'UNKNOWN_MODE',
        quizSetRevisionId: seed.publishedRevision!.quizSetRevisionId,
        rules: seed.rules!,
      },
    });
    await db.level.update({
      where: { id: levels[1].id },
      data: { publishedRevisionId: unsupported.id },
    });
    const disabled = (await path()).units[1].levels[0];
    assert.equal(disabled.available, false);
    assert.equal(disabled.state, 'DISABLED');
    assert.ok(disabled.reason);
    assert.equal(
      (await request('/game-sessions', { levelId: levels[1].id, requestId: randomUUID() })).status,
      409,
    );
    await db.level.update({ where: { id: levels[1].id }, data: { status: 'DRAFT' } });
    assert.equal((await path()).units[1].levels.length, 0);
    const sessions = await db.authSession.findMany({
      where: { sess: { path: ['userId'], equals: user.id } },
    });
    assert.ok(sessions.length > 0);
    for (const s of sessions)
      await db.authSession.update({
        where: { sid: s.sid },
        data: { sess: { ...(s.sess as any), createdAt: Date.now() - 8 * 3600000 - 1000 } },
      });
    assert.equal((await request('/auth/me')).status, 401); // Absolute session expiry; transport still cookie.
    await login();
    await db.authSession.updateMany({
      where: { sess: { path: ['userId'], equals: user.id } },
      data: { expire: new Date(Date.now() - 1000) },
    });
    assert.equal((await request('/auth/me')).status, 401); // Idle expiry in PostgreSQL session store.
    await login();
    assert.equal((await request('/auth/logout', {})).status, 200);
    assert.equal((await request('/auth/me')).status, 401);
  } finally {
    await new Promise<void>((r) => server.close(() => r()));
    await service.close();
    await db.submission.deleteMany({ where: { item: { session: { userId: user.id } } } });
    await db.sessionItem.deleteMany({ where: { session: { userId: user.id } } });
    await db.gameSession.deleteMany({ where: { userId: user.id } });
    await db.userLevelProgress.deleteMany({ where: { userId: user.id } });
    await db.userModeBest.deleteMany({ where: { userId: user.id } });
    await db.level.updateMany({
      where: { topicId: topic.id },
      data: { publishedRevisionId: null },
    });
    await db.levelRevision.deleteMany({ where: { level: { topicId: topic.id } } });
    await db.level.deleteMany({ where: { topicId: topic.id } });
    await db.unitDraft.deleteMany({ where: { unit: { topicId: topic.id } } });
    await db.unit.deleteMany({ where: { topicId: topic.id } });
    await db.topicDraft.deleteMany({ where: { topic: { id: topic.id } } });
    await db.topic.delete({ where: { id: topic.id } });
    await db.user.delete({ where: { id: user.id } });
    await db.$disconnect();
  }
});
