import '../src/config.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { createApp } from '../src/app.js';
test('True/False mixed publication, per-mode count, boolean input, replay, timeout and mode-revision isolation', async () => {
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
          username: 'tf-' + randomUUID(),
          displayName: role,
          role,
          passwordHash: await bcrypt.hash(password, 4),
        },
      });
    users.push(u.id);
    let cookie = '',
      csrf = '';
    async function req(route: string, body?: unknown) {
      const r = await fetch(base + route, {
        method: body === undefined ? 'GET' : 'POST',
        headers: { Cookie: cookie, 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      if (r.headers.get('set-cookie')) cookie = r.headers.get('set-cookie')!.split(';')[0];
      return { status: r.status, body: (await r.json()) as any };
    }
    csrf = (await req('/auth/csrf')).body.csrfToken;
    const login = await req('/auth/login', { username: u.username, password });
    csrf = login.body.csrfToken;
    assert.equal(login.status, 200);
    return { req };
  }
  try {
    const teacher = await agent('TEACHER'),
      student = await agent('STUDENT');
    const topic = (
      await teacher.req('/cms/topics', { title: 'TF integration ' + randomUUID(), sortOrder: 9998 })
    ).body;
    const unit = (
      await teacher.req('/cms/units', { topicId: topic.id, title: 'Mixed path', sortOrder: 1 })
    ).body;
    await db.topic.update({ where: { id: topic.id }, data: { distribution: 'CURRICULUM' } });
    await teacher.req('/cms/topics/' + topic.id + '/publish', {});
    await teacher.req('/cms/units/' + unit.id + '/publish', {});
    const tfBody = {
      type: 'TRUE_FALSE',
      text: 'Một phần hai bằng hai phần tư.',
      explanation: 'Hai phân số bằng nhau.',
      options: [
        { id: 'true', text: 'Đúng' },
        { id: 'false', text: 'Sai' },
      ],
      correctOptionId: 'true',
    };
    const invalid = (
      await teacher.req('/cms/questions', {
        ...tfBody,
        options: [
          { id: 'a', text: 'Đúng' },
          { id: 'b', text: 'Sai' },
        ],
        correctOptionId: 'a',
      })
    ).body;
    assert.equal(
      (await teacher.req('/cms/questions/' + invalid.id + '/publish', { version: 1 })).status,
      422,
    );
    const tf: any[] = [],
      mcq: any[] = [];
    for (let i = 0; i < 10; i++) {
      const q = (await teacher.req('/cms/questions', { ...tfBody, text: tfBody.text + ' ' + i }))
        .body;
      tf.push(q);
      assert.equal(
        (await teacher.req('/cms/questions/' + q.id + '/publish', { version: 1 })).status,
        200,
      );
      const m = (
        await teacher.req('/cms/questions', {
          text: 'MCQ ' + i,
          explanation: '',
          options: [
            { id: 'a', text: 'A' },
            { id: 'b', text: 'B' },
          ],
          correctOptionId: 'a',
        })
      ).body;
      mcq.push(m);
      await teacher.req('/cms/questions/' + m.id + '/publish', { version: 1 });
    }
    assert.equal(
      (
        await teacher.req('/cms/questions/' + tf[0].id + '/draft', {
          ...tfBody,
          type: 'MULTIPLE_CHOICE',
          version: 2,
        })
      ).status,
      409,
    );
    const createdSet = (
      await teacher.req('/cms/quiz-sets', {
        topicId: topic.id,
        title: 'Mixed types',
        questionIds: [...tf.slice(0, 9), ...mcq].map((q) => q.id),
      })
    ).body;
    async function setData() {
      return (await teacher.req('/cms/content')).body.quizSets.find(
        (s: any) => s.id === createdSet.id,
      );
    }
    let set = await setData();
    let revision = (
      await teacher.req('/cms/quiz-sets/' + set.id + '/publish', { expectedHash: set.draftHash })
    ).body;
    const fields = {
      unitId: unit.id,
      title: 'TF lesson',
      description: '',
      sortOrder: 2,
      quizSetRevisionId: revision.id,
      gameMode: 'TRUE_FALSE',
    };
    const level = (await teacher.req('/cms/levels', fields)).body;
    const missing = await teacher.req('/cms/levels/' + level.id + '/publish', { version: 1 });
    assert.equal(missing.status, 422);
    assert.ok(missing.body.error.details.some((p: string) => p.includes('Thiếu 1')));
    assert.equal(await db.levelRevision.count({ where: { levelId: level.id } }), 0);
    const classic = (
      await teacher.req('/cms/levels', {
        ...fields,
        title: 'Classic first',
        gameMode: 'CLASSIC_QUIZ',
        sortOrder: 1,
      })
    ).body;
    assert.equal(
      (await teacher.req('/cms/levels/' + classic.id + '/publish', { version: 1 })).status,
      200,
    );
    await teacher.req('/cms/quiz-sets/' + set.id + '/items', {
      expectedHash: set.draftHash,
      questionIds: [...tf, ...mcq].map((q) => q.id),
    });
    set = await setData();
    revision = (
      await teacher.req('/cms/quiz-sets/' + set.id + '/publish', { expectedHash: set.draftHash })
    ).body;
    await teacher.req('/cms/levels/' + level.id + '/draft', {
      ...fields,
      quizSetRevisionId: revision.id,
      version: 1,
    });
    assert.equal(
      (await teacher.req('/cms/levels/' + level.id + '/publish', { version: 2 })).status,
      200,
    );
    assert.equal(
      (await student.req('/game-sessions', { levelId: level.id, requestId: randomUUID() })).status,
      403,
    );
    const classicSession = (
      await student.req('/game-sessions', { levelId: classic.id, requestId: randomUUID() })
    ).body;
    for (let i = 0; i < 10; i++) {
      const item = (await student.req('/game-sessions/' + classicSession.id + '/current-item'))
        .body;
      await student.req('/game-sessions/' + classicSession.id + '/submissions', {
        itemId: item.id,
        selectedOptionId: i < 6 ? 'a' : 'b',
      });
    }
    assert.equal(
      (await student.req('/game-sessions/' + classicSession.id + '/finish', {})).body.stars,
      1,
    );
    const start = await student.req('/game-sessions', {
      levelId: level.id,
      requestId: randomUUID(),
    });
    assert.equal(start.status, 200);
    assert.equal(start.body.gameMode, 'TRUE_FALSE');
    const pinned = await db.gameSession.findUniqueOrThrow({
      where: { id: start.body.id },
      include: { items: { include: { revision: { include: { question: true } } } } },
    });
    assert.equal(pinned.items.length, 10);
    assert.ok(pinned.items.every((i) => i.revision.question.type === 'TRUE_FALSE'));
    const first = (await student.req('/game-sessions/' + start.body.id + '/current-item')).body;
    assert.deepEqual(first.options, tfBody.options);
    assert.equal(first.answerKey, undefined);
    assert.equal(first.explanation, undefined);
    assert.equal(
      (
        await student.req('/game-sessions/' + start.body.id + '/submissions', {
          itemId: first.id,
          selectedOptionId: 'a',
        })
      ).status,
      400,
    );
    assert.equal(await db.submission.count({ where: { itemId: first.id } }), 0);
    const same = await Promise.all([
      student.req('/game-sessions/' + start.body.id + '/submissions', {
        itemId: first.id,
        selectedOptionId: 'true',
      }),
      student.req('/game-sessions/' + start.body.id + '/submissions', {
        itemId: first.id,
        selectedOptionId: 'true',
      }),
    ]);
    assert.ok(same.every((r) => r.status === 200 && r.body.correct));
    assert.deepEqual(same[0].body, same[1].body);
    assert.equal(await db.submission.count({ where: { itemId: first.id } }), 1);
    assert.equal(
      (
        await student.req('/game-sessions/' + start.body.id + '/submissions', {
          itemId: first.id,
          selectedOptionId: 'false',
        })
      ).status,
      409,
    );
    const before = await db.gameSession.findUniqueOrThrow({
      where: { id: start.body.id },
      include: { items: true },
    });
    await teacher.req('/cms/questions/' + tf[1].id + '/draft', {
      ...tfBody,
      correctOptionId: 'false',
      version: 2,
    });
    await teacher.req('/cms/questions/' + tf[1].id + '/publish', { version: 3 });
    set = await setData();
    const changed = (
      await teacher.req('/cms/quiz-sets/' + set.id + '/publish', { expectedHash: set.draftHash })
    ).body;
    assert.notEqual(changed.id, revision.id);
    await teacher.req('/cms/levels/' + level.id + '/draft', {
      ...fields,
      gameMode: 'CLASSIC_QUIZ',
      quizSetRevisionId: changed.id,
      version: 3,
    });
    assert.equal(
      (await teacher.req('/cms/levels/' + level.id + '/publish', { version: 4 })).status,
      200,
    );
    assert.deepEqual(
      await db.gameSession.findUniqueOrThrow({
        where: { id: start.body.id },
        include: { items: true },
      }),
      before,
    );
    const changedSession = (
      await student.req('/game-sessions', { levelId: level.id, requestId: randomUUID() })
    ).body;
    assert.equal(changedSession.gameMode, 'CLASSIC_QUIZ');
    for (let i = 1; i < 10; i++) {
      const item = (await student.req('/game-sessions/' + start.body.id + '/current-item')).body;
      if (i === 2)
        await db.sessionItem.update({
          where: { id: item.id },
          data: { deadlineAt: new Date(Date.now() - 100) },
        });
      const r = await student.req('/game-sessions/' + start.body.id + '/submissions', {
        itemId: item.id,
        selectedOptionId: i === 1 ? 'false' : 'true',
      });
      assert.equal(r.status, 200);
      if (i === 1) assert.equal(r.body.correct, false);
      if (i === 2) {
        assert.equal(r.body.timedOut, true);
        assert.equal(r.body.awardedScore, 0);
        assert.equal(r.body.streak, 0);
      }
    }
    const finish = await student.req('/game-sessions/' + start.body.id + '/finish', {});
    assert.equal(finish.body.correctUnits, 8);
    assert.equal(finish.body.accuracy, 80);
    assert.equal(finish.body.stars, 2);
    assert.deepEqual(
      (await student.req('/game-sessions/' + start.body.id + '/finish', {})).body,
      finish.body,
    );
    assert.equal(await db.submission.count({ where: { item: { sessionId: start.body.id } } }), 10);
    assert.equal(
      (
        await db.userLevelProgress.findFirstOrThrow({
          where: { levelId: level.id, userId: { in: users } },
        })
      ).bestStars,
      2,
    );
    const nextLevel = (
      await teacher.req('/cms/levels', {
        ...fields,
        title: 'New TF revision',
        sortOrder: 3,
        quizSetRevisionId: changed.id,
      })
    ).body;
    assert.equal(
      (await teacher.req('/cms/levels/' + nextLevel.id + '/publish', { version: 1 })).status,
      200,
    );
    const nextSession = (
      await student.req('/game-sessions', { levelId: nextLevel.id, requestId: randomUUID() })
    ).body;
    for (const choice of ['true', 'false']) {
      const item = (await student.req('/game-sessions/' + nextSession.id + '/current-item')).body;
      const accepted = await student.req('/game-sessions/' + nextSession.id + '/submissions', {
        itemId: item.id,
        selectedOptionId: choice,
      });
      assert.equal(accepted.status, 200);
      assert.equal(accepted.body.correct, true);
      assert.ok(accepted.body.awardedScore > 0);
    }
    assert.equal(
      (await student.req('/game-sessions/' + nextSession.id + '/abandon', {})).body.status,
      'ABANDONED',
    );
    assert.equal(await db.userLevelProgress.count({ where: { levelId: nextLevel.id } }), 0);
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
