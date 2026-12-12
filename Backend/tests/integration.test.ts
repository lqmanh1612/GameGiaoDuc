import '../src/config.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { createApp } from '../src/app.js';
import type { Server } from 'node:http';

test('PostgreSQL: auth, private snapshots, concurrent replay, deadline, finish, restart persistence', async () => {
  const db = new PrismaClient();
  let service = createApp(db);
  let server: Server;
  let base = '';
  async function listen() {
    server = await new Promise<Server>((resolve) => {
      const s = service.app.listen(0, '127.0.0.1', () => resolve(s));
    });
    base = `http://127.0.0.1:${(server.address() as { port: number }).port}/api/v1`;
  }
  async function stop() {
    await new Promise<void>((resolve, reject) => server.close((e) => (e ? reject(e) : resolve())));
    await service.close();
  }
  let cookie = '',
    csrf = '';
  async function request(path: string, body?: unknown, headers: Record<string, string> = {}) {
    const r = await fetch(base + path, {
      method: body === undefined ? 'GET' : 'POST',
      headers: {
        Cookie: cookie,
        'Content-Type': 'application/json',
        'X-CSRF-Token': csrf,
        ...headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const set = r.headers.get('set-cookie');
    if (set) cookie = set.split(';')[0];
    return { status: r.status, body: (await r.json()) as any };
  }
  const username = 'test-' + randomUUID();
  const password = randomUUID();
  const user = await db.user.create({
    data: {
      username,
      passwordHash: await bcrypt.hash(password, 4),
      displayName: 'Integration test',
    },
  });
  await listen();
  try {
    assert.equal((await request('/levels')).status, 401);
    csrf = (await request('/auth/csrf')).body.csrfToken;
    const anonymous = cookie;
    assert.equal(
      (await request('/auth/login', { username, password }, { 'X-CSRF-Token': 'bad' })).status,
      403,
    );
    assert.equal((await request('/auth/login', { username, password: 'wrong' })).status, 401);
    const login = await request('/auth/login', { username, password });
    assert.equal(login.status, 200);
    csrf = login.body.csrfToken;
    assert.notEqual(cookie, anonymous);
    const levelId = '20000000-0000-4000-8000-000000000001';
    const body = { levelId, requestId: randomUUID() };
    const created = await request('/game-sessions', body);
    assert.equal(created.status, 200);
    const id = created.body.id;
    assert.equal((await request('/game-sessions', body)).body.id, id);
    const unrelated = await db.user.create({
      data: { username: 'other-' + randomUUID(), passwordHash: 'unused', displayName: 'Other' },
    });
    const alien = await db.gameSession.create({
      data: {
        userId: unrelated.id,
        levelId,
        mode: 'CLASSIC_QUIZ',
        rulesSnapshot: {},
        totalUnits: 1,
        createKey: randomUUID(),
      },
    });
    assert.equal((await request(`/game-sessions/${alien.id}/current-item`)).status, 404);
    await db.gameSession.delete({ where: { id: alien.id } });
    await db.user.delete({ where: { id: unrelated.id } });
    let firstScore = 0;
    for (let i = 0; i < 3; i++) {
      const item = (await request(`/game-sessions/${id}/current-item`)).body;
      assert.equal(item.status, 'QUESTION');
      assert.equal(item.answerKey, undefined);
      assert.equal(item.correctOption, undefined);
      assert.equal(
        (await request(`/game-sessions/${id}/current-item`)).body.deadlineAt,
        item.deadlineAt,
      );
      const privateItem = await db.sessionItem.findUniqueOrThrow({ where: { id: item.id } });
      const key = (privateItem.answerKey as any).optionId;
      if (i === 2)
        await db.sessionItem.update({
          where: { id: item.id },
          data: { deadlineAt: new Date(Date.now() - 100) },
        });
      const answer = {
        itemId: item.id,
        selectedOptionId: i === 1 ? item.options.find((o: any) => o.id !== key).id : key,
      };
      const responses = await Promise.all([
        request(`/game-sessions/${id}/submissions`, answer),
        request(`/game-sessions/${id}/submissions`, answer),
      ]);
      assert.equal(responses[0].status, 200);
      assert.deepEqual(responses[0].body, responses[1].body);
      assert.equal(await db.submission.count({ where: { itemId: item.id } }), 1);
      assert.equal(
        (await request(`/game-sessions/${id}/submissions`, { ...answer, selectedOptionId: null }))
          .status,
        409,
      );
      if (i === 0) {
        firstScore = responses[0].body.awardedScore;
        assert.ok(firstScore >= 100 && firstScore <= 150);
      } else assert.equal(responses[0].body.awardedScore, 0);
      if (i === 2) assert.equal(responses[0].body.timedOut, true);
    }
    const finish = await request(`/game-sessions/${id}/finish`, {});
    assert.equal(finish.status, 200);
    assert.equal(finish.body.score, firstScore);
    assert.equal(finish.body.correctUnits, 1);
    assert.equal(finish.body.stars, 0);
    assert.deepEqual((await request(`/game-sessions/${id}/finish`, {})).body, finish.body);
    await stop();
    service = createApp(db);
    await listen();
    assert.equal((await request('/auth/me')).status, 200); // Auth session itself survived service restart.
    assert.equal((await request('/history')).body.results[0].sessionId, id);
    await request('/auth/logout', {});
    assert.equal((await request('/history')).status, 401);
    csrf = (await request('/auth/csrf')).body.csrfToken;
    csrf = (await request('/auth/login', { username, password })).body.csrfToken;
    assert.equal((await request('/history')).body.results[0].score, firstScore);
    // A published second level starts locked, then unlocks only after a passing run.
    const source = await db.level.findUniqueOrThrow({ where: { id: levelId } });
    const nextLevel = await db.level.create({
      data: {
        topicId: source.topicId,
        unitId: source.unitId,
        title: 'Integration-only next level',
        sortOrder: 99999,
        status: 'PUBLISHED',
        rules: source.rules!,
      },
    });
    const revision = await db.levelRevision.create({
      data: {
        levelId: nextLevel.id,
        revisionNumber: 1,
        quizSetRevisionId: source.publishedRevisionId!,
        gameMode: 'CLASSIC_QUIZ',
        rules: source.rules!,
      },
    });
    await db.level.update({
      where: { id: nextLevel.id },
      data: { publishedRevisionId: revision.id },
    });
    try {
      assert.equal(
        (await request('/levels')).body.levels.find((l: any) => l.id === nextLevel.id).isUnlocked,
        false,
      );
      assert.equal(
        (await request('/game-sessions', { levelId: nextLevel.id, requestId: randomUUID() }))
          .status,
        403,
      );
      const passId = (await request('/game-sessions', { ...body, requestId: randomUUID() })).body
        .id;
      for (let i = 0; i < 3; i++) {
        const current = (await request(`/game-sessions/${passId}/current-item`)).body;
        const privateCurrent = await db.sessionItem.findUniqueOrThrow({
          where: { id: current.id },
        });
        const reply = await request(`/game-sessions/${passId}/submissions`, {
          itemId: current.id,
          selectedOptionId: (privateCurrent.answerKey as any).optionId,
        });
        assert.equal(reply.body.correct, true);
        assert.equal(reply.body.comboBonus, i * 10);
      }
      const finished = await Promise.all([
        request(`/game-sessions/${passId}/finish`, {}),
        request(`/game-sessions/${passId}/finish`, {}),
      ]);
      assert.deepEqual(finished[0].body, finished[1].body);
      assert.equal(finished[0].body.stars, 3);
      assert.equal(
        (await request('/levels')).body.levels.find((l: any) => l.id === nextLevel.id).isUnlocked,
        true,
      );
      assert.equal(
        (await request('/levels')).body.levels.find((l: any) => l.id === levelId).bestStars,
        3,
      );
      assert.equal(
        (await request('/game-sessions', {}, { Origin: 'https://untrusted.example' })).status,
        403,
      );
    } finally {
      await db.userLevelProgress.deleteMany({ where: { levelId: nextLevel.id } });
      await db.level.update({ where: { id: nextLevel.id }, data: { publishedRevisionId: null } });
      await db.levelRevision.delete({ where: { id: revision.id } });
      await db.level.delete({ where: { id: nextLevel.id } });
    }
    await db.user.update({ where: { id: user.id }, data: { isActive: false } });
    assert.equal((await request('/history')).status, 401);
  } finally {
    await stop();
    // Cleanup is scoped to this test learner; never remove demo or user sessions.
    await db.submission.deleteMany({ where: { item: { session: { userId: user.id } } } });
    await db.sessionItem.deleteMany({ where: { session: { userId: user.id } } });
    await db.gameSession.deleteMany({ where: { userId: user.id } });
    await db.userLevelProgress.deleteMany({ where: { userId: user.id } });
    await db.userModeBest.deleteMany({ where: { userId: user.id } });
    await db.user.delete({ where: { id: user.id } });
    await db.$disconnect();
  }
});
