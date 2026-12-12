import '../src/config.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { createApp } from '../src/app.js';
test('CMS Teacher content chain, ownership, draft isolation, immutable sessions and optimistic publish', async () => {
  const db = new PrismaClient();
  const service = createApp(db);
  const server = service.app.listen(0, '127.0.0.1');
  await new Promise<void>((r) => server.once('listening', r));
  const base = `http://127.0.0.1:${(server.address() as any).port}/api/v1`;
  const users: any[] = [];
  const password = randomUUID();
  async function agent(role: string) {
    const u = await db.user.create({
      data: {
        username: 'cms-' + randomUUID(),
        displayName: role,
        role,
        passwordHash: await bcrypt.hash(password, 4),
      },
    });
    users.push(u);
    let cookie = '',
      csrf = '';
    async function req(route: string, body?: unknown) {
      const r = await fetch(base + route, {
        method: body === undefined ? 'GET' : 'POST',
        headers: { Cookie: cookie, 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const set = r.headers.get('set-cookie');
      if (set) cookie = set.split(';')[0];
      return { status: r.status, body: (await r.json()) as any };
    }
    csrf = (await req('/auth/csrf')).body.csrfToken;
    const logged = await req('/auth/login', { username: u.username, password });
    assert.equal(logged.status, 200);
    csrf = logged.body.csrfToken;
    return { u, req };
  }
  try {
    const teacher = await agent('TEACHER'),
      other = await agent('TEACHER'),
      student = await agent('STUDENT');
    assert.equal((await student.req('/cms/content')).status, 403);
    const duplicate = (
      await teacher.req('/cms/questions', {
        text: 'Duplicate options rejected',
        explanation: '',
        options: [
          { id: 'a', text: ' Có ' },
          { id: 'b', text: 'có' },
        ],
        correctOptionId: 'a',
      })
    ).body;
    const duplicatePublish = await teacher.req('/cms/questions/' + duplicate.id + '/publish', {
      version: 1,
    });
    assert.equal(duplicatePublish.status, 422);
    assert.ok(duplicatePublish.body.error.details.includes('Nội dung đáp án phải khác nhau.'));
    assert.equal(await db.questionRevision.count({ where: { questionId: duplicate.id } }), 0);
    const t = (
      await teacher.req('/cms/topics', {
        title: 'CMS integration ' + randomUUID(),
        sortOrder: 9999,
      })
    ).body;
    const unit = (await teacher.req('/cms/units', { topicId: t.id, title: 'Unit', sortOrder: 1 }))
      .body;
    assert.equal((await other.req('/cms/topics/' + t.id + '/publish', {})).status, 403);
    assert.equal(
      (await other.req('/cms/units', { topicId: t.id, title: 'Forbidden', sortOrder: 2 })).status,
      403,
    );
    assert.ok(!(await student.req('/topics')).body.topics.some((x: any) => x.id === t.id));
    const questions: any[] = [];
    for (let i = 0; i < 10; i++) {
      const q = await teacher.req('/cms/questions', {
        text: 'Question ' + i,
        explanation: 'Explanation',
        options: [
          { id: 'a', text: 'A' },
          { id: 'b', text: 'B' },
        ],
        correctOptionId: 'a',
      });
      assert.equal(q.status, 200);
      questions.push(q.body);
      assert.equal(
        (await teacher.req('/cms/questions/' + q.body.id + '/publish', { version: 1 })).status,
        200,
      );
    }
    assert.equal(
      (await other.req('/cms/questions/' + questions[0].id + '/open-draft', {})).status,
      403,
    );
    assert.equal(
      (await teacher.req('/cms/questions/' + questions[0].id + '/publish', { version: 1 })).status,
      409,
    );
    const short = (
      await teacher.req('/cms/quiz-sets', {
        topicId: t.id,
        title: 'Set',
        questionIds: questions.slice(0, 5).map((q) => q.id),
      })
    ).body;
    let content = (await teacher.req('/cms/content')).body;
    let set = content.quizSets.find((s: any) => s.id === short.id);
    const shortPublished = await teacher.req('/cms/quiz-sets/' + set.id + '/publish', {
      expectedHash: set.draftHash,
    });
    assert.equal(shortPublished.status, 200);
    const shortLevel = (
      await teacher.req('/cms/levels', {
        unitId: unit.id,
        title: 'Insufficient Classic',
        description: '',
        sortOrder: 99,
        quizSetRevisionId: shortPublished.body.id,
      })
    ).body;
    const missing = await teacher.req('/cms/levels/' + shortLevel.id + '/publish', { version: 1 });
    assert.equal(missing.status, 422);
    assert.ok(missing.body.error.details.some((s: string) => s.includes('5')));
    assert.equal(await db.levelRevision.count({ where: { levelId: shortLevel.id } }), 0);
    assert.equal(
      (
        await other.req('/cms/quiz-sets/' + set.id + '/items', {
          expectedHash: set.draftHash,
          questionIds: [],
        })
      ).status,
      403,
    );
    assert.equal(
      (
        await teacher.req('/cms/quiz-sets/' + set.id + '/items', {
          expectedHash: set.draftHash,
          questionIds: questions.map((q) => q.id),
        })
      ).status,
      200,
    );
    content = (await teacher.req('/cms/content')).body;
    set = content.quizSets.find((s: any) => s.id === short.id);
    const set1 = await teacher.req('/cms/quiz-sets/' + set.id + '/publish', {
      expectedHash: set.draftHash,
    });
    assert.equal(set1.status, 200);
    const same = await teacher.req('/cms/quiz-sets/' + set.id + '/publish', {
      expectedHash: set.draftHash,
    });
    assert.equal(same.body.id, set1.body.id);
    const fields = {
      unitId: unit.id,
      title: 'Published title',
      description: 'Goal',
      sortOrder: 1,
      quizSetRevisionId: set1.body.id,
    };
    const l = (await teacher.req('/cms/levels', fields)).body;
    assert.ok(l.draft);
    assert.equal(
      (await teacher.req('/cms/levels/' + l.id + '/publish', { version: 1 })).status,
      422,
    );
    assert.equal(await db.levelRevision.count({ where: { levelId: l.id } }), 0);
    await db.topic.update({ where: { id: t.id }, data: { distribution: 'CURRICULUM' } });
    await teacher.req('/cms/topics/' + t.id + '/publish', {});
    await teacher.req('/cms/units/' + unit.id + '/publish', {});
    assert.equal((await student.req('/topics/' + t.id + '/units')).body.units[0].levels.length, 0);
    const preview = await teacher.req('/cms/levels/' + l.id + '/preview');
    assert.equal(preview.body.problems.length, 0);
    assert.equal(preview.body.questions.length, 10);
    assert.equal(
      (await teacher.req('/cms/levels/' + l.id + '/publish', { version: 1 })).status,
      200,
    );
    const path = (await student.req('/topics/' + t.id + '/units')).body;
    assert.equal(path.units[0].levels[0].title, fields.title);
    const start = await student.req('/game-sessions', { levelId: l.id, requestId: randomUUID() });
    assert.equal(start.status, 200);
    const before = await db.gameSession.findUniqueOrThrow({
      where: { id: start.body.id },
      include: { items: true },
    });
    const update = {
      text: 'Edited question',
      explanation: 'New explanation',
      options: [
        { id: 'a', text: 'Old' },
        { id: 'b', text: 'New' },
      ],
      correctOptionId: 'b',
      version: 2,
    };
    assert.equal(
      (await teacher.req('/cms/questions/' + questions[0].id + '/draft', update)).status,
      200,
    );
    assert.equal(
      (await teacher.req('/cms/questions/' + questions[0].id + '/draft', update)).status,
      409,
    );
    assert.equal(
      (await teacher.req('/cms/questions/' + questions[0].id + '/publish', { version: 3 })).status,
      200,
    );
    const set2 = await teacher.req('/cms/quiz-sets/' + set.id + '/publish', {
      expectedHash: set.draftHash,
    });
    assert.equal(set2.status, 200);
    assert.notEqual(set2.body.id, set1.body.id);
    assert.equal(
      (
        await teacher.req('/cms/levels/' + l.id + '/draft', {
          ...fields,
          title: 'Draft title',
          quizSetRevisionId: set2.body.id,
          version: 2,
        })
      ).status,
      200,
    );
    assert.equal(
      (await student.req('/topics/' + t.id + '/units')).body.units[0].levels[0].title,
      'Published title',
    );
    const concurrent = await Promise.all([
      teacher.req('/cms/levels/' + l.id + '/publish', { version: 3 }),
      teacher.req('/cms/levels/' + l.id + '/publish', { version: 3 }),
    ]);
    assert.deepEqual(concurrent.map((r) => r.status).sort(), [200, 409]);
    assert.deepEqual(
      await db.gameSession.findUniqueOrThrow({
        where: { id: start.body.id },
        include: { items: true },
      }),
      before,
    );
    const updatedStart = await student.req('/game-sessions', {
      levelId: l.id,
      requestId: randomUUID(),
    });
    assert.equal(updatedStart.status, 200);
    const updated = await db.gameSession.findUniqueOrThrow({ where: { id: updatedStart.body.id } });
    assert.equal(updated.quizSetRevisionId, set2.body.id);
    for (let i = 0; i < 10; i++) {
      const item = (await student.req('/game-sessions/' + start.body.id + '/current-item')).body;
      assert.equal(item.explanation, undefined);
      assert.equal(
        (
          await student.req('/game-sessions/' + start.body.id + '/submissions', {
            itemId: item.id,
            selectedOptionId: 'a',
          })
        ).status,
        200,
      );
    }
    const result = await student.req('/game-sessions/' + start.body.id + '/finish', {});
    assert.equal(result.body.correctUnits, 10);
    assert.equal((await teacher.req('/cms/quiz-sets/' + set.id + '/archive', {})).status, 200);
    assert.equal(
      (await student.req('/game-sessions', { levelId: l.id, requestId: randomUUID() })).status,
      409,
    );
    assert.ok(
      (await student.req('/history')).body.results.some((s: any) => s.sessionId === start.body.id),
    );
    const restored = await teacher.req('/cms/quiz-sets/' + set.id + '/publish', {
      expectedHash: set.draftHash,
    });
    assert.equal(restored.status, 200);
    assert.equal(restored.body.id, set2.body.id);
    assert.equal(
      (await db.quizSet.findUniqueOrThrow({ where: { id: set.id } })).status,
      'PUBLISHED',
    );
  } finally {
    await new Promise<void>((r) => server.close(() => r()));
    await service.close();
    const ids = users.map((u) => u.id);
    await db.submission.deleteMany({ where: { item: { session: { userId: { in: ids } } } } });
    await db.sessionItem.deleteMany({ where: { session: { userId: { in: ids } } } });
    await db.gameSession.deleteMany({ where: { userId: { in: ids } } });
    await db.userLevelProgress.deleteMany({ where: { userId: { in: ids } } });
    await db.userModeBest.deleteMany({ where: { userId: { in: ids } } });
    const owned = { topic: { ownerUserId: { in: ids } } };
    await db.levelDraft.deleteMany({ where: { level: owned } });
    await db.level.updateMany({ where: owned, data: { publishedRevisionId: null } });
    await db.levelRevision.deleteMany({ where: { level: owned } });
    await db.level.deleteMany({ where: owned });
    await db.unitDraft.deleteMany({ where: { unit: { topic: { ownerUserId: { in: ids } } } } });
    await db.unit.deleteMany({ where: { topic: { ownerUserId: { in: ids } } } });
    await db.quizSet.updateMany({
      where: { ownerUserId: { in: ids } },
      data: { publishedRevisionId: null },
    });
    await db.quizSetRevisionItem.deleteMany({
      where: { quizSetRevision: { quizSet: { ownerUserId: { in: ids } } } },
    });
    await db.quizSetRevision.deleteMany({ where: { quizSet: { ownerUserId: { in: ids } } } });
    await db.quizSetItem.deleteMany({ where: { quizSet: { ownerUserId: { in: ids } } } });
    await db.quizSet.deleteMany({ where: { ownerUserId: { in: ids } } });
    await db.questionDraft.deleteMany({ where: { question: { ownerUserId: { in: ids } } } });
    await db.questionRevision.deleteMany({ where: { question: { ownerUserId: { in: ids } } } });
    await db.question.deleteMany({ where: { ownerUserId: { in: ids } } });
    await db.topicDraft.deleteMany({ where: { topic: { ownerUserId: { in: ids } } } });
    await db.topic.deleteMany({ where: { ownerUserId: { in: ids } } });
    await db.user.deleteMany({ where: { id: { in: ids } } });
    await db.$disconnect();
  }
});
