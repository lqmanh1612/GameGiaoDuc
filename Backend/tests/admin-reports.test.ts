import '../src/config.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { createApp } from '../src/app.js';
test('Admin policy, scoped real 3-learner/3-mode reports, moderation and preserved history', async () => {
  const db = new PrismaClient(),
    service = createApp(db),
    server = service.app.listen(0, '127.0.0.1');
  await new Promise<void>((r) => server.once('listening', r));
  const base = `http://127.0.0.1:${(server.address() as any).port}/api/v1`,
    ids: string[] = [],
    password = randomUUID();
  async function agent(role: string) {
    const u = await db.user.create({
      data: {
        username: 'adminqa-' + randomUUID(),
        displayName: role,
        role,
        passwordHash: await bcrypt.hash(password, 4),
      },
    });
    ids.push(u.id);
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
    async function login() {
      csrf = (await req('/auth/csrf')).body.csrfToken;
      const r = await req('/auth/login', { username: u.username, password });
      if (r.status === 200) csrf = r.body.csrfToken;
      return r;
    }
    assert.equal((await login()).status, 200);
    return { u, req, login };
  }
  try {
    const teacher = await agent('TEACHER'),
      foreign = await agent('TEACHER'),
      admin = await agent('ADMIN'),
      secondAdmin = await agent('ADMIN'),
      students = await Promise.all([agent('STUDENT'), agent('STUDENT'), agent('STUDENT')]);
    assert.equal((await students[0].req('/reports')).status, 403);
    assert.equal((await teacher.req('/admin/users')).status, 403);
    assert.equal((await students[0].req('/admin/moderation', {})).status, 403);
    const empty = (await foreign.req('/reports')).body;
    assert.equal(empty.summary.completedAttempts, 0);
    assert.equal(empty.summary.meanAccuracy, null);
    assert.equal(empty.system, undefined);
    const levels: any[] = [],
      questionIds: string[] = [],
      setIds: string[] = [];
    for (const [index, mode] of ['CLASSIC_QUIZ', 'TRUE_FALSE', 'MATCHING_PAIRS'].entries()) {
      const topic = (
        await teacher.req('/cms/topics', {
          title: 'Report ' + mode + randomUUID(),
          sortOrder: 9900 + index,
        })
      ).body;
      await db.topic.update({ where: { id: topic.id }, data: { distribution: 'CURRICULUM' } });
      assert.equal((await admin.req('/cms/topics/' + topic.id + '/publish', {})).status, 200);
      assert.equal(
        (await db.topic.findUniqueOrThrow({ where: { id: topic.id } })).ownerUserId,
        teacher.u.id,
      );
      assert.equal((await foreign.req('/cms/topics/' + topic.id + '/publish', {})).status, 403);
      const unit = (
        await teacher.req('/cms/units', { topicId: topic.id, title: mode, sortOrder: 1 })
      ).body;
      assert.equal((await admin.req('/cms/units/' + unit.id + '/publish', {})).status, 200);
      const questions: string[] = [];
      for (let i = 0; i < (mode === 'MATCHING_PAIRS' ? 5 : 10); i++) {
        const body =
          mode === 'MATCHING_PAIRS'
            ? {
                type: 'MATCHING',
                text: 'Board ' + i,
                explanation: 'Private explanation',
                left: [0, 1, 2, 3].map((n) => ({ id: 'l' + n, text: 'L' + n })),
                right: [0, 1, 2, 3].map((n) => ({ id: 'r' + n, text: 'R' + n })),
                pairs: [0, 1, 2, 3].map((n) => ({ leftId: 'l' + n, rightId: 'r' + n })),
              }
            : {
                type: mode === 'TRUE_FALSE' ? 'TRUE_FALSE' : 'MULTIPLE_CHOICE',
                text: 'Question ' + i,
                explanation: 'Private explanation',
                options:
                  mode === 'TRUE_FALSE'
                    ? [
                        { id: 'true', text: 'Đúng' },
                        { id: 'false', text: 'Sai' },
                      ]
                    : [
                        { id: 'a', text: 'A' },
                        { id: 'b', text: 'B' },
                      ],
                correctOptionId: mode === 'TRUE_FALSE' ? 'true' : 'a',
              };
        const q = await teacher.req('/cms/questions', body);
        assert.equal(q.status, 200);
        questions.push(q.body.id);
        questionIds.push(q.body.id);
        assert.equal(
          (await admin.req('/cms/questions/' + q.body.id + '/publish', { version: 1 })).status,
          200,
        );
      }
      const set = (
        await teacher.req('/cms/quiz-sets', {
          topicId: topic.id,
          title: mode,
          questionIds: questions,
        })
      ).body;
      setIds.push(set.id);
      const current = (await admin.req('/cms/content')).body.quizSets.find(
        (s: any) => s.id === set.id,
      );
      const published = await admin.req('/cms/quiz-sets/' + set.id + '/publish', {
        expectedHash: current.draftHash,
      });
      assert.equal(published.status, 200);
      const level = (
        await teacher.req('/cms/levels', {
          unitId: unit.id,
          title: mode,
          description: 'Report fixture',
          sortOrder: 1,
          quizSetRevisionId: published.body.id,
          gameMode: mode,
        })
      ).body;
      assert.equal(
        (await admin.req('/cms/levels/' + level.id + '/publish', { version: 1 })).status,
        200,
      );
      levels.push(level);
    }
    const counts = [
      [10, 6, 5],
      [9, 8, 7],
      [20, 20, 10],
    ];
    async function play(
      student: (typeof students)[number],
      level: any,
      wanted: number,
      existingId?: string,
    ) {
      const started = existingId
        ? { status: 200, body: { id: existingId } }
        : await student.req('/game-sessions', { levelId: level.id, requestId: randomUUID() });
      assert.equal(started.status, 200);
      const sid = started.body.id;
      let remaining = wanted;
      for (;;) {
        const current = (await student.req('/game-sessions/' + sid + '/current-item')).body;
        if (current.status === 'READY_TO_FINISH') break;
        const item = await db.sessionItem.findUniqueOrThrow({ where: { id: current.id } });
        let body: any;
        if (current.status === 'BOARD') {
          const pairs = (item.answerKey as any).pairs;
          body = { itemId: current.id, pairs: pairs.slice(0, Math.min(remaining, pairs.length)) };
          remaining -= body.pairs.length;
        } else {
          body = {
            itemId: current.id,
            selectedOptionId:
              remaining > 0
                ? (item.answerKey as any).optionId
                : current.options.find((o: any) => o.id !== (item.answerKey as any).optionId).id,
          };
          if (remaining > 0) remaining--;
        }
        assert.equal(
          (await student.req('/game-sessions/' + sid + '/submissions', body)).status,
          200,
        );
      }
      const finish = await student.req('/game-sessions/' + sid + '/finish', {});
      assert.equal(finish.status, 200);
      assert.equal(finish.body.correctUnits, wanted);
      return sid;
    }
    for (let l = 0; l < 3; l++)
      for (let s = 0; s < 3; s++) await play(students[s], levels[l], counts[l][s]);
    const report = (await teacher.req('/reports')).body;
    assert.equal(report.scope, 'OWN_CONTENT');
    assert.equal(report.summary.distinctLearners, 3);
    assert.equal(report.summary.completedAttempts, 9);
    assert.equal(report.summary.passedAttempts, 7);
    assert.equal(report.summary.correctUnits, 95);
    assert.equal(report.summary.totalUnits, 120);
    assert.equal(report.summary.weightedAccuracy, (100 * 95) / 120);
    assert.ok(Math.abs(report.summary.meanAccuracy - 700 / 9) < 1e-9);
    assert.equal(report.byMode.length, 3);
    assert.equal(report.byLevel.length, 3);
    assert.equal(report.byQuizSetRevision.length, 3);
    assert.equal(report.published.levels, 3);
    assert.equal(report.difficultQuestions.length, 0);
    assert.equal(report.system, undefined);
    assert.ok(
      !JSON.stringify(report).includes('answerKey') &&
        !JSON.stringify(report).includes('Private explanation'),
    );
    assert.equal((await foreign.req('/reports')).body.summary.completedAttempts, 0);
    const global = (await admin.req('/reports')).body;
    assert.ok(global.summary.completedAttempts >= 9);
    assert.ok(global.system.accounts >= ids.length);
    assert.equal(global.system.apiErrors.scope, 'PROCESS_LIFETIME');
    // Only a question revision with >=5 completed attempts appears as difficult.
    await play(students[0], levels[0], 0);
    await play(students[1], levels[0], 0);
    const difficult = (await teacher.req('/reports')).body.difficultQuestions;
    assert.equal(difficult.length, 10);
    assert.ok(difficult.every((q: any) => q.attempts === 5));
    const active = (
      await students[0].req('/game-sessions', { levelId: levels[0].id, requestId: randomUUID() })
    ).body;
    await students[0].req('/game-sessions/' + active.id + '/current-item');
    assert.equal((await admin.req('/moderation', {})).status, 404);
    const archived = await admin.req('/admin/moderation', {
      kind: 'Question',
      id: questionIds[0],
      expectedStatus: 'PUBLISHED',
    });
    assert.equal(archived.status, 200);
    assert.equal(
      (await students[0].req('/game-sessions', { levelId: levels[0].id, requestId: randomUUID() }))
        .status,
      409,
    );
    assert.equal(
      (
        await admin.req('/admin/moderation', {
          kind: 'Question',
          id: questionIds[0],
          expectedStatus: 'PUBLISHED',
        })
      ).status,
      409,
    );
    const preserved = await play(students[0], levels[0], 10, active.id);
    assert.ok(
      (await students[0].req('/history')).body.results.some((s: any) => s.sessionId === preserved),
    );
    assert.equal(
      (await teacher.req('/cms/questions/' + questionIds[0] + '/publish', { version: 2 })).status,
      200,
    );
    for (const roleActor of [teacher, students[0]])
      assert.equal(
        (
          await roleActor.req('/admin/users', {
            username: 'forged',
            displayName: 'x',
            password,
            role: 'ADMIN',
          })
        ).status,
        403,
      );
    const created = await admin.req('/admin/users', {
      username: 'created-' + randomUUID(),
      displayName: 'Created',
      password,
      role: 'STUDENT',
    });
    assert.equal(created.status, 200);
    ids.push(created.body.user.id);
    assert.ok(!('passwordHash' in created.body.user));
    assert.equal(
      (
        await admin.req('/admin/users', {
          username: created.body.user.username,
          displayName: 'Dup',
          password,
          role: 'STUDENT',
        })
      ).status,
      409,
    );
    assert.equal(
      (
        await admin.req('/admin/users', {
          username: 'bad',
          displayName: 'Bad',
          password: '短'.repeat(30),
          role: 'STUDENT',
        })
      ).status,
      400,
    );
    const target = students[2];
    assert.equal(
      (
        await admin.req('/admin/users/' + target.u.id, {
          role: 'TEACHER',
          isActive: true,
          expectedRole: 'STUDENT',
          expectedActive: true,
        })
      ).status,
      200,
    );
    assert.equal((await target.req('/auth/me')).status, 401);
    assert.equal((await target.login()).status, 200);
    assert.equal(
      (
        await admin.req('/admin/users/' + target.u.id, {
          role: 'STUDENT',
          isActive: true,
          expectedRole: 'STUDENT',
          expectedActive: true,
        })
      ).status,
      409,
    );
    assert.equal(
      (
        await admin.req('/admin/users/' + target.u.id, {
          role: 'TEACHER',
          isActive: false,
          expectedRole: 'TEACHER',
          expectedActive: true,
        })
      ).status,
      200,
    );
    assert.equal((await target.req('/auth/me')).status, 401);
    assert.equal((await target.login()).status, 401);
    assert.equal(
      (
        await admin.req('/admin/users/' + target.u.id, {
          role: 'TEACHER',
          isActive: true,
          expectedRole: 'TEACHER',
          expectedActive: false,
        })
      ).status,
      200,
    );
    assert.equal((await target.req('/auth/me')).status, 401);
    assert.equal((await target.login()).status, 200);
    assert.equal(
      (
        await admin.req('/admin/users/' + admin.u.id, {
          role: 'STUDENT',
          isActive: false,
          expectedRole: 'ADMIN',
          expectedActive: true,
        })
      ).status,
      409,
    );
    const concurrent = await Promise.all([
      admin.req('/admin/users/' + secondAdmin.u.id, {
        role: 'TEACHER',
        isActive: true,
        expectedRole: 'ADMIN',
        expectedActive: true,
      }),
      secondAdmin.req('/admin/users/' + admin.u.id, {
        role: 'TEACHER',
        isActive: true,
        expectedRole: 'ADMIN',
        expectedActive: true,
      }),
    ]);
    assert.equal(concurrent.filter((r) => r.status === 200).length, 1);
    assert.equal(concurrent.filter((r) => [401, 403].includes(r.status)).length, 1);
    assert.equal(
      await db.user.count({
        where: { id: { in: [admin.u.id, secondAdmin.u.id] }, role: 'ADMIN', isActive: true },
      }),
      1,
    );
  } finally {
    await new Promise<void>((r) => server.close(() => r()));
    await service.close();
    const users = { in: ids };
    await db.submission.deleteMany({ where: { item: { session: { userId: users } } } });
    await db.sessionItem.deleteMany({ where: { session: { userId: users } } });
    await db.gameSession.deleteMany({ where: { userId: users } });
    await db.userLevelProgress.deleteMany({ where: { userId: users } });
    await db.userModeBest.deleteMany({ where: { userId: users } });
    const owned = { topic: { ownerUserId: users } };
    await db.levelDraft.deleteMany({ where: { level: owned } });
    await db.level.updateMany({ where: owned, data: { publishedRevisionId: null } });
    await db.levelRevision.deleteMany({ where: { level: owned } });
    await db.level.deleteMany({ where: owned });
    await db.unitDraft.deleteMany({ where: { unit: { topic: { ownerUserId: users } } } });
    await db.unit.deleteMany({ where: { topic: { ownerUserId: users } } });
    await db.quizSet.updateMany({
      where: { ownerUserId: users },
      data: { publishedRevisionId: null },
    });
    await db.quizSetRevisionItem.deleteMany({
      where: { quizSetRevision: { quizSet: { ownerUserId: users } } },
    });
    await db.quizSetRevision.deleteMany({ where: { quizSet: { ownerUserId: users } } });
    await db.quizSetItem.deleteMany({ where: { quizSet: { ownerUserId: users } } });
    await db.quizSet.deleteMany({ where: { ownerUserId: users } });
    await db.questionDraft.deleteMany({ where: { question: { ownerUserId: users } } });
    await db.questionRevision.deleteMany({ where: { question: { ownerUserId: users } } });
    await db.question.deleteMany({ where: { ownerUserId: users } });
    await db.topicDraft.deleteMany({ where: { topic: { ownerUserId: users } } });
    await db.topic.deleteMany({ where: { ownerUserId: users } });
    await db.authSession.deleteMany({
      where: { OR: ids.map((value) => ({ sess: { path: ['userId'], equals: value } })) },
    });
    await db.user.deleteMany({ where: { id: users } });
    await db.$disconnect();
  }
});
