import '../src/config.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { createApp } from '../src/app.js';
test('ADR0015 durable five-mode practice, concurrency, restart, scoped reports and untouched official progress', async () => {
  const db = new PrismaClient();
  let service = createApp(db),
    server = service.app.listen(0, '127.0.0.1'),
    base = '';
  async function listen() {
    await new Promise<void>((resolve) => server.once('listening', resolve));
    base = `http://127.0.0.1:${(server.address() as { port: number }).port}/api/v1`;
  }
  async function stop() {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await service.close();
  }
  await listen();
  const users: string[] = [];
  let classroomId = '',
    setId = '',
    topicId = '';
  function client() {
    let cookie = '',
      csrf = '';
    return async (path: string, body?: unknown) => {
      const r = await fetch(base + path, {
        method: body === undefined ? 'GET' : 'POST',
        headers: { Cookie: cookie, 'X-CSRF-Token': csrf, 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const c = r.headers.get('set-cookie');
      if (c) cookie = c.split(';')[0];
      const value = await r.json();
      if (value.csrfToken) csrf = value.csrfToken;
      return { status: r.status, value };
    };
  }
  try {
    const password = randomUUID(),
      passwordHash = await bcrypt.hash(password, 12);
    async function actor(role: string) {
      const user = await db.user.create({
        data: {
          username: 'practice-history-' + randomUUID(),
          displayName: role,
          role,
          passwordHash,
        },
      });
      users.push(user.id);
      const api = client();
      await api('/auth/csrf');
      assert.equal((await api('/auth/login', { username: user.username, password })).status, 200);
      return { id: user.id, api };
    }
    const teacher = await actor('TEACHER'),
      student = await actor('STUDENT'),
      foreign = await actor('TEACHER'),
      outsider = await actor('STUDENT');
    const room = await db.classroom.create({
      data: {
        name: 'History QA',
        ownerUserId: teacher.id,
        enrollments: { create: { studentUserId: student.id } },
      },
    });
    classroomId = room.id;
    const topic = await db.topic.create({
      data: {
        title: 'History QA',
        ownerUserId: teacher.id,
        status: 'PUBLISHED',
        classTopics: { create: { classroomId } },
      },
    });
    topicId = topic.id;
    const set = await db.quizSet.create({
      data: { title: 'Durable set', ownerUserId: teacher.id, topicId, status: 'PUBLISHED' },
    });
    setId = set.id;
    const revisionIds: string[] = [];
    for (const [type, count] of [
      ['MULTIPLE_CHOICE', 10],
      ['TRUE_FALSE', 10],
      ['MATCHING', 5],
    ] as const) {
      for (let i = 0; i < count; i++) {
        const options =
          type === 'TRUE_FALSE'
            ? [
                { id: 'true', text: 'Đúng' },
                { id: 'false', text: 'Sai' },
              ]
            : [
                { id: 'a', text: '4' },
                { id: 'b', text: '3' },
              ];
        const left = [0, 1, 2].map((i) => ({ id: 'l' + i, text: 'L' + i })),
          right = [0, 1, 2].map((i) => ({ id: 'r' + i, text: 'R' + i }));
        const q = await db.question.create({
          data: { type, ownerUserId: teacher.id, status: 'PUBLISHED', currentRevision: 1 },
        });
        const revision = await db.questionRevision.create({
          data: {
            questionId: q.id,
            revisionNumber: 1,
            content:
              type === 'MATCHING'
                ? { text: 'Board ' + i, left, right, explanation: 'QA' }
                : { text: 'Question ' + i, options, explanation: 'QA' },
            answerKey:
              type === 'MATCHING'
                ? { pairs: left.map((l, i) => ({ leftId: l.id, rightId: right[i].id })) }
                : { optionId: options[0].id },
          },
        });
        revisionIds.push(revision.id);
      }
    }
    const rev = await db.quizSetRevision.create({
      data: {
        quizSetId: setId,
        revisionNumber: 1,
        items: {
          create: revisionIds.map((id, i) => ({ questionRevisionId: id, sortOrder: i + 1 })),
        },
      },
    });
    await db.quizSet.update({ where: { id: setId }, data: { publishedRevisionId: rev.id } });
    const own = student.api,
      foreignApi = outsider.api,
      start = { classroomId, quizSetId: setId, mode: 'CLASSIC_QUIZ', requestId: randomUUID() };
    assert.equal((await foreignApi('/practice/runs', start)).status, 404);
    const created = await Promise.all([own('/practice/runs', start), own('/practice/runs', start)]);
    assert.ok(created.every((r) => r.status === 200));
    assert.equal(created[0].value.id, created[1].value.id);
    let firstId = created[0].value.id;
    assert.equal((await own('/practice/runs', { ...start, mode: 'TRUE_FALSE' })).status, 409);
    const modes = [
      'CLASSIC_QUIZ',
      'TRUE_FALSE',
      'MATCHING_PAIRS',
      'KNOWLEDGE_DEFENSE',
      'MONSTER_BRAWL',
    ];
    for (const mode of modes) {
      const runId =
        mode === 'CLASSIC_QUIZ'
          ? firstId
          : (await own('/practice/runs', { ...start, mode, requestId: randomUUID() })).value.id;
      const route = '/practice/runs/' + runId;
      const loaded = await own(route);
      assert.equal(loaded.status, 200);
      assert.ok(!JSON.stringify(loaded.value.questions).includes('answerKey'));
      assert.equal((await foreignApi(route)).status, 404);
      for (let index = 0; index < loaded.value.questions.length; index++) {
        const stored = await db.practiceItem.findUniqueOrThrow({
          where: { runId_index: { runId, index } },
        });
        const key = stored.answerKey as any;
        const answer =
          mode === 'MATCHING_PAIRS'
            ? { index, pairs: key.pairs }
            : { index, optionId: key.optionId };
        const duplicate = await Promise.all([
          own(route + '/answers', answer),
          own(route + '/answers', answer),
        ]);
        assert.ok(duplicate.every((r) => r.status === 200));
        assert.deepEqual(duplicate[0].value, duplicate[1].value);
        assert.equal(duplicate[0].value.correct, true);
        if (index === 0 && mode === 'CLASSIC_QUIZ') {
          const other = loaded.value.questions[0].options.find(
            (o: any) => o.id !== key.optionId,
          ).id;
          assert.equal((await own(route + '/answers', { index, optionId: other })).status, 409);
          const before = await own(route);
          await stop();
          service = createApp(db);
          server = service.app.listen(0, '127.0.0.1');
          await listen();
          assert.deepEqual((await own(route)).value, before.value);
        }
      }
      assert.equal((await own(route)).value.status, 'ANSWERED');
      const finish = await own(route + '/finish', { outcome: 'WON' });
      assert.equal(finish.status, 200);
      assert.equal(finish.value.outcomeVerified, false);
      assert.deepEqual(await own(route + '/finish', { outcome: 'WON' }), finish);
      assert.equal((await own(route + '/finish', { outcome: 'LOST' })).status, 409);
    }
    const history = await own('/practice/history'),
      report = await teacher.api('/practice/reports?quizSetId=' + setId);
    assert.equal(history.value.runs.length, 5);
    assert.equal(report.value.summary.completedAnswerRuns, 5);
    assert.equal(report.value.summary.correctUnits, 47);
    assert.equal(report.value.summary.totalUnits, 47);
    assert.equal(report.value.summary.accuracy, 100);
    assert.equal(report.value.insights.bySet[0].correctUnits, 47);
    assert.equal(report.value.insights.bySet[0].learners, 1);
    assert.deepEqual(report.value.insights.learnerIds, [student.id]);
    assert.deepEqual((await foreign.api('/practice/reports')).value.insights.bySet, []);
    assert.equal((await foreign.api('/practice/reports')).value.runs.length, 0);
    assert.equal((await own('/practice/reports')).status, 403);
    assert.ok(!JSON.stringify(report.value).includes('answerKey'));
    assert.equal((await own('/practice/history?limit=101')).status, 400);
    assert.equal(await db.gameSession.count({ where: { userId: student.id } }), 0);
    assert.equal(await db.userLevelProgress.count({ where: { userId: student.id } }), 0);
    const expiring = (await own('/practice/runs', { ...start, requestId: randomUUID() })).value.id;
    await db.practiceRun.update({ where: { id: expiring }, data: { expiresAt: new Date(0) } });
    const stale = await own('/practice/runs/' + expiring);
    assert.equal(stale.value.status, 'EXPIRED');
    const optionId = stale.value.questions[0].options[0].id;
    assert.equal(
      (await own('/practice/runs/' + expiring + '/answers', { index: 0, optionId })).status,
      409,
    );
    const replaced = (await own('/practice/runs', { ...start, requestId: randomUUID() })).value.id;
    const fresh = (await own('/practice/runs', { ...start, requestId: randomUUID() })).value.id;
    assert.equal((await own('/practice/runs/' + replaced)).value.status, 'ABANDONED');
    await db.classEnrollment.update({
      where: { classroomId_studentUserId: { classroomId, studentUserId: student.id } },
      data: { isActive: false },
    });
    assert.equal((await own('/practice/runs/' + fresh)).status, 403);
    assert.equal((await own('/practice/history')).status, 200);
  } finally {
    await stop();
    const studentUserId = { in: users };
    await db.practiceAnswer.deleteMany({ where: { item: { run: { studentUserId } } } });
    await db.practiceItem.deleteMany({ where: { run: { studentUserId } } });
    await db.practiceRun.deleteMany({ where: { studentUserId } });
    if (classroomId) {
      await db.classEnrollment.deleteMany({ where: { classroomId } });
      await db.classTopic.deleteMany({ where: { classroomId } });
      await db.classroom.delete({ where: { id: classroomId } });
    }
    if (setId) {
      await db.quizSet.update({ where: { id: setId }, data: { publishedRevisionId: null } });
      await db.quizSetRevisionItem.deleteMany({ where: { quizSetRevision: { quizSetId: setId } } });
      await db.quizSetRevision.deleteMany({ where: { quizSetId: setId } });
      await db.quizSet.delete({ where: { id: setId } });
    }
    await db.questionRevision.deleteMany({ where: { question: { ownerUserId: { in: users } } } });
    await db.question.deleteMany({ where: { ownerUserId: { in: users } } });
    if (topicId) await db.topic.delete({ where: { id: topicId } });
    await db.authSession.deleteMany({
      where: { OR: users.map((value) => ({ sess: { path: ['userId'], equals: value } })) },
    });
    await db.user.deleteMany({ where: { id: { in: users } } });
    await db.$disconnect();
  }
});
