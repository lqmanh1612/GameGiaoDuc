import '../src/config.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { request as httpRequest } from 'node:http';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { createApp } from '../src/app.js';
import type { Board, Pair } from '../src/matching.js';
test('Matching CMS validation, opaque snapshots, weighted accuracy, grace, replay and complete-body receipt', async () => {
  const db = new PrismaClient(),
    service = createApp(db),
    server = service.app.listen(0, '127.0.0.1');
  await new Promise<void>((r) => server.once('listening', r));
  const base = `http://127.0.0.1:${(server.address() as any).port}/api/v1`,
    users: string[] = [];
  async function agent(role: string) {
    const password = randomUUID(),
      u = await db.user.create({
        data: {
          username: 'matching-' + randomUUID(),
          displayName: role,
          role,
          passwordHash: await bcrypt.hash(password, 4),
        },
      });
    users.push(u.id);
    let cookie = '',
      csrf = '';
    function headers() {
      return { Cookie: cookie, 'Content-Type': 'application/json', 'X-CSRF-Token': csrf };
    }
    async function req(route: string, body?: unknown) {
      const r = await fetch(base + route, {
        method: body === undefined ? 'GET' : 'POST',
        headers: headers(),
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      if (r.headers.get('set-cookie')) cookie = r.headers.get('set-cookie')!.split(';')[0];
      return { status: r.status, body: (await r.json()) as any };
    }
    csrf = (await req('/auth/csrf')).body.csrfToken;
    const login = await req('/auth/login', { username: u.username, password });
    csrf = login.body.csrfToken;
    assert.equal(login.status, 200);
    return { req, headers };
  }
  try {
    const teacher = await agent('TEACHER'),
      student = await agent('STUDENT'),
      other = await agent('STUDENT');
    const topic = (
        await teacher.req('/cms/topics', {
          title: 'Matching integration ' + randomUUID(),
          sortOrder: 9997,
        })
      ).body,
      unit = (
        await teacher.req('/cms/units', { topicId: topic.id, title: 'Matching', sortOrder: 1 })
      ).body;
    await db.topic.update({ where: { id: topic.id }, data: { distribution: 'CURRICULUM' } });
    await teacher.req('/cms/topics/' + topic.id + '/publish', {});
    await teacher.req('/cms/units/' + unit.id + '/publish', {});
    const bodies = [4, 3, 5, 6, 4].map((size, i) => ({
      type: 'MATCHING',
      text: 'Board ' + i,
      explanation: 'Explain ' + i,
      left: Array.from({ length: size }, (_, j) => ({ id: 'l' + j, text: 'Left ' + j })),
      right: Array.from({ length: size }, (_, j) => ({ id: 'r' + j, text: 'Right ' + j })),
      pairs: Array.from({ length: size }, (_, j) => ({ leftId: 'l' + j, rightId: 'r' + j })),
    }));
    const invalid = (
      await teacher.req('/cms/questions', {
        ...bodies[0],
        right: bodies[0].right.map((c) => ({ ...c, text: 'Duplicate' })),
      })
    ).body;
    assert.equal(
      (await teacher.req('/cms/questions/' + invalid.id + '/publish', { version: 1 })).status,
      422,
    );
    assert.equal(await db.questionRevision.count({ where: { questionId: invalid.id } }), 0);
    const questions: any[] = [];
    for (const body of bodies) {
      const q = (await teacher.req('/cms/questions', body)).body;
      questions.push(q);
      assert.equal(
        (await teacher.req('/cms/questions/' + q.id + '/publish', { version: 1 })).status,
        200,
      );
    }
    const setCreated = (
      await teacher.req('/cms/quiz-sets', {
        topicId: topic.id,
        title: 'Boards',
        questionIds: questions.slice(0, 4).map((q) => q.id),
      })
    ).body;
    const setData = async () =>
      (await teacher.req('/cms/content')).body.quizSets.find((s: any) => s.id === setCreated.id);
    let set = await setData();
    let qsr = (
      await teacher.req('/cms/quiz-sets/' + set.id + '/publish', { expectedHash: set.draftHash })
    ).body;
    const fields = {
      unitId: unit.id,
      title: 'Matching lesson',
      description: '',
      sortOrder: 1,
      quizSetRevisionId: qsr.id,
      gameMode: 'MATCHING_PAIRS',
    };
    const level = (await teacher.req('/cms/levels', fields)).body;
    const missing = await teacher.req('/cms/levels/' + level.id + '/publish', { version: 1 });
    assert.equal(missing.status, 422);
    assert.ok(missing.body.error.details.some((s: string) => s.includes('Thiếu 1')));
    assert.equal(await db.levelRevision.count({ where: { levelId: level.id } }), 0);
    await teacher.req('/cms/quiz-sets/' + set.id + '/items', {
      expectedHash: set.draftHash,
      questionIds: questions.map((q) => q.id),
    });
    set = await setData();
    qsr = (
      await teacher.req('/cms/quiz-sets/' + set.id + '/publish', { expectedHash: set.draftHash })
    ).body;
    await teacher.req('/cms/levels/' + level.id + '/draft', {
      ...fields,
      quizSetRevisionId: qsr.id,
      version: 1,
    });
    assert.equal(
      (await teacher.req('/cms/levels/' + level.id + '/publish', { version: 2 })).status,
      200,
    );
    const classicIds: string[] = [];
    for (let i = 0; i < 10; i++) {
      const q = (
        await teacher.req('/cms/questions', {
          type: 'MULTIPLE_CHOICE',
          text: 'Classic after Matching ' + i,
          explanation: '',
          options: [
            { id: 'a', text: 'A' },
            { id: 'b', text: 'B' },
          ],
          correctOptionId: 'a',
        })
      ).body;
      classicIds.push(q.id);
      assert.equal(
        (await teacher.req('/cms/questions/' + q.id + '/publish', { version: 1 })).status,
        200,
      );
    }
    const classicSet = (
      await teacher.req('/cms/quiz-sets', {
        topicId: topic.id,
        title: 'Classic successor',
        questionIds: classicIds,
      })
    ).body;
    const classicDraft = (await teacher.req('/cms/content')).body.quizSets.find(
      (s: any) => s.id === classicSet.id,
    );
    const classicRevision = (
      await teacher.req('/cms/quiz-sets/' + classicSet.id + '/publish', {
        expectedHash: classicDraft.draftHash,
      })
    ).body;
    const next = (
      await teacher.req('/cms/levels', {
        ...fields,
        title: 'Next Classic',
        sortOrder: 2,
        gameMode: 'CLASSIC_QUIZ',
        quizSetRevisionId: classicRevision.id,
      })
    ).body;
    assert.equal(
      (await teacher.req('/cms/levels/' + next.id + '/publish', { version: 1 })).status,
      200,
    );
    assert.equal(
      (await student.req('/game-sessions', { levelId: next.id, requestId: randomUUID() })).status,
      403,
    );
    const start = await student.req('/game-sessions', {
      levelId: level.id,
      requestId: randomUUID(),
    });
    assert.equal(start.status, 200);
    assert.equal(start.body.totalItems, 5);
    assert.equal(start.body.gameMode, 'MATCHING_PAIRS');
    const sid = start.body.id;
    const initial = await db.gameSession.findUniqueOrThrow({
      where: { id: sid },
      include: { items: { orderBy: { sequence: 'asc' } } },
    });
    assert.equal(initial.totalUnits, 22);
    assert.equal((initial.rulesSnapshot as any).version, 2);
    const first = (await student.req('/game-sessions/' + sid + '/current-item')).body;
    assert.equal(first.status, 'BOARD');
    assert.equal(first.totalItems, 5);
    assert.equal(first.totalPairs, 4);
    assert.equal(first.answerKey, undefined);
    assert.equal(first.explanation, undefined);
    assert.equal(first.options, undefined);
    assert.ok(first.left.every((c: any) => !bodies[0].left.some((d) => d.id === c.id)));
    assert.equal((await other.req('/game-sessions/' + sid + '/current-item')).status, 404);
    const firstKey = (initial.items[0].answerKey as unknown as { pairs: Pair[] }).pairs;
    const invalidPost = await student.req('/game-sessions/' + sid + '/submissions', {
      itemId: first.id,
      pairs: [firstKey[0], firstKey[0]],
    });
    assert.equal(invalidPost.status, 400);
    assert.equal(await db.submission.count({ where: { itemId: first.id } }), 0);
    await db.sessionItem.update({
      where: { id: first.id },
      data: { deadlineAt: new Date(Date.now() - 100) },
    });
    const partial = firstKey.slice(0, 3);
    const duplicate = await Promise.all([
      student.req('/game-sessions/' + sid + '/submissions', { itemId: first.id, pairs: partial }),
      student.req('/game-sessions/' + sid + '/submissions', {
        itemId: first.id,
        pairs: [...partial].reverse(),
      }),
    ]);
    assert.ok(duplicate.every((r) => r.status === 200));
    assert.deepEqual(duplicate[0].body, duplicate[1].body);
    assert.equal(duplicate[0].body.correctPairs, 3);
    assert.equal(duplicate[0].body.totalPairs, 4);
    assert.equal(duplicate[0].body.awardedScore, 300);
    assert.equal(duplicate[0].body.speedBonus, 0);
    assert.equal(duplicate[0].body.timedOut, true);
    assert.equal(await db.submission.count({ where: { itemId: first.id } }), 1);
    assert.equal(
      (await student.req('/game-sessions/' + sid + '/submissions', { itemId: first.id, pairs: [] }))
        .status,
      409,
    );
    // Publishing new keys/revision cannot alter the existing opaque board snapshots.
    const originalItems = initial.items.map((i) => ({
      presentation: i.presentation,
      answerKey: i.answerKey,
    }));
    const changedPairs = [...bodies[0].pairs];
    [changedPairs[0], changedPairs[1]] = [
      { ...changedPairs[0], rightId: changedPairs[1].rightId },
      { ...changedPairs[1], rightId: changedPairs[0].rightId },
    ];
    await teacher.req('/cms/questions/' + questions[0].id + '/draft', {
      ...bodies[0],
      pairs: changedPairs,
      version: 2,
    });
    await teacher.req('/cms/questions/' + questions[0].id + '/publish', { version: 3 });
    set = await setData();
    const newSet = (
      await teacher.req('/cms/quiz-sets/' + set.id + '/publish', { expectedHash: set.draftHash })
    ).body;
    await teacher.req('/cms/levels/' + level.id + '/draft', {
      ...fields,
      quizSetRevisionId: newSet.id,
      version: 3,
    });
    await teacher.req('/cms/levels/' + level.id + '/publish', { version: 4 });
    assert.deepEqual(
      (
        await db.sessionItem.findMany({ where: { sessionId: sid }, orderBy: { sequence: 'asc' } })
      ).map((i) => ({ presentation: i.presentation, answerKey: i.answerKey })),
      originalItems,
    );
    for (let i = 1; i < 5; i++) {
      const current = (await student.req('/game-sessions/' + sid + '/current-item')).body;
      assert.equal(current.sequence, i + 1);
      const item = initial.items[i],
        pairs = (item.answerKey as unknown as { pairs: Pair[] }).pairs;
      if (i === 4)
        await db.sessionItem.update({
          where: { id: item.id },
          data: { deadlineAt: new Date(Date.now() - 5000) },
        });
      const r = await student.req('/game-sessions/' + sid + '/submissions', {
        itemId: item.id,
        pairs: i === 1 ? [] : pairs,
      });
      assert.equal(r.status, 200);
      if (i === 1 || i === 4) assert.equal(r.body.correctPairs, 0);
      else assert.equal(r.body.correctPairs, (item.presentation as unknown as Board).left.length);
      if (i === 4) {
        assert.equal(r.body.acceptedWithinGrace, false);
        assert.equal(r.body.awardedScore, 0);
      }
    }
    const finish = (await student.req('/game-sessions/' + sid + '/finish', {})).body;
    assert.equal(finish.correctUnits, 14);
    assert.equal(finish.totalUnits, 22);
    assert.equal(finish.accuracy, (100 * 14) / 22);
    assert.equal(finish.stars, 1);
    assert.deepEqual((await student.req('/game-sessions/' + sid + '/finish', {})).body, finish);
    assert.equal(await db.submission.count({ where: { item: { sessionId: sid } } }), 5);
    const successor = await student.req('/game-sessions', {
      levelId: next.id,
      requestId: randomUUID(),
    });
    assert.equal(successor.status, 200);
    assert.equal(successor.body.gameMode, 'CLASSIC_QUIZ');
    assert.equal(successor.body.totalItems, 10);
    const successorItem = (
      await student.req('/game-sessions/' + successor.body.id + '/current-item')
    ).body;
    assert.equal(successorItem.status, 'QUESTION');
    assert.equal(successorItem.options.length, 2);
    assert.equal(successorItem.allowedSeconds, 15);
    // A header sent before deadline cannot reserve a receipt time for a late JSON body.
    const slow = (
      await student.req('/game-sessions', { levelId: level.id, requestId: randomUUID() })
    ).body;
    const slowItem = (await student.req('/game-sessions/' + slow.id + '/current-item')).body;
    const slowPrivate = await db.sessionItem.findUniqueOrThrow({ where: { id: slowItem.id } });
    const payload = JSON.stringify({
      itemId: slowItem.id,
      pairs: (slowPrivate.answerKey as any).pairs,
    });
    await db.sessionItem.update({
      where: { id: slowItem.id },
      data: { deadlineAt: new Date(Date.now() + 100) },
    });
    const slowResponse = await new Promise<{ status: number; body: any }>((resolve, reject) => {
      const req = httpRequest(
        base + '/game-sessions/' + slow.id + '/submissions',
        {
          method: 'POST',
          headers: { ...student.headers(), 'Content-Length': Buffer.byteLength(payload) },
        },
        (res) => {
          let text = '';
          res.on('data', (c) => (text += c));
          res.on('end', () => resolve({ status: res.statusCode!, body: JSON.parse(text) }));
        },
      );
      req.on('error', reject);
      req.flushHeaders();
      setTimeout(() => req.end(payload), 2500);
    });
    assert.equal(slowResponse.status, 200);
    assert.equal(slowResponse.body.correctPairs, 0);
    assert.equal(slowResponse.body.acceptedWithinGrace, false);
    await teacher.req('/cms/quiz-sets/' + set.id + '/archive', {});
    assert.equal(
      (await student.req('/game-sessions', { levelId: level.id, requestId: randomUUID() })).status,
      409,
    );
    assert.ok((await student.req('/history')).body.results.some((r: any) => r.sessionId === sid));
  } finally {
    await new Promise<void>((r) => server.close(() => r()));
    await service.close();
    await db.submission.deleteMany({ where: { item: { session: { userId: { in: users } } } } });
    await db.sessionItem.deleteMany({ where: { session: { userId: { in: users } } } });
    await db.gameSession.deleteMany({ where: { userId: { in: users } } });
    await db.userLevelProgress.deleteMany({ where: { userId: { in: users } } });
    await db.userModeBest.deleteMany({ where: { userId: { in: users } } });
    const owned = { topic: { ownerUserId: { in: users } } };
    await db.levelDraft.deleteMany({ where: { level: owned } });
    await db.level.updateMany({ where: owned, data: { publishedRevisionId: null } });
    await db.levelRevision.deleteMany({ where: { level: owned } });
    await db.level.deleteMany({ where: owned });
    await db.unitDraft.deleteMany({ where: { unit: { topic: { ownerUserId: { in: users } } } } });
    await db.unit.deleteMany({ where: { topic: { ownerUserId: { in: users } } } });
    await db.quizSet.updateMany({
      where: { ownerUserId: { in: users } },
      data: { publishedRevisionId: null },
    });
    await db.quizSetRevisionItem.deleteMany({
      where: { quizSetRevision: { quizSet: { ownerUserId: { in: users } } } },
    });
    await db.quizSetRevision.deleteMany({ where: { quizSet: { ownerUserId: { in: users } } } });
    await db.quizSetItem.deleteMany({ where: { quizSet: { ownerUserId: { in: users } } } });
    await db.quizSet.deleteMany({ where: { ownerUserId: { in: users } } });
    await db.questionDraft.deleteMany({ where: { question: { ownerUserId: { in: users } } } });
    await db.questionRevision.deleteMany({ where: { question: { ownerUserId: { in: users } } } });
    await db.question.deleteMany({ where: { ownerUserId: { in: users } } });
    await db.topicDraft.deleteMany({ where: { topic: { ownerUserId: { in: users } } } });
    await db.topic.deleteMany({ where: { ownerUserId: { in: users } } });
    await db.user.deleteMany({ where: { id: { in: users } } });
    await db.$disconnect();
  }
});
