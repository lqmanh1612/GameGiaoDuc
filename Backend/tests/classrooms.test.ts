import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { PrismaClient } from '@prisma/client';
import { createApp } from '../src/app.js';

test('ADR-0011 registers immediate teachers and scopes lessons to active class members', async () => {
  const db = new PrismaClient();
  const service = createApp(db);
  const server = service.app.listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${(server.address() as { port: number }).port}/api/v1`;
  const users: string[] = [];
  let classroomId: string | undefined;
  let topicId: string | undefined;
  let levelId: string | undefined;
  let practiceSetId: string | undefined;
  let practiceDraftId: string | undefined;
  let practiceQuestionId: string | undefined;

  function client() {
    let cookie = '',
      csrf = '';
    return {
      async request(path: string, body?: unknown) {
        const response = await fetch(base + path, {
          method: body === undefined ? 'GET' : 'POST',
          headers: { cookie, 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
          body: body === undefined ? undefined : JSON.stringify(body),
        });
        const header = response.headers.get('set-cookie');
        if (header) cookie = header.split(';')[0];
        const data = (await response.json()) as any;
        if (data.csrfToken) csrf = data.csrfToken;
        return { status: response.status, data };
      },
    };
  }

  async function register(role: 'TEACHER' | 'STUDENT') {
    const actor = client();
    const account = {
      username: 'adr11-' + randomUUID(),
      password: randomUUID(),
      displayName: role,
      role,
    };
    assert.equal((await actor.request('/auth/csrf')).status, 200);
    const created = await actor.request('/auth/register', account);
    assert.equal(created.status, 201);
    users.push(created.data.user.id);
    assert.equal(created.data.user.role, role);
    assert.equal(created.data.user.passwordHash, undefined);
    assert.equal((await actor.request('/auth/me')).status, 401);
    assert.equal((await actor.request('/auth/login', accountCredentials(account))).status, 200);
    return { actor, account, id: created.data.user.id as string };
  }

  function accountCredentials(account: { username: string; password: string }) {
    return { username: account.username, password: account.password };
  }

  try {
    const anonymous = client();
    const invalid = {
      username: 'invalid-adr11',
      displayName: 'QA',
      password: randomUUID(),
      role: 'ADMIN',
    };
    assert.equal((await anonymous.request('/auth/register', invalid)).status, 403);
    await anonymous.request('/auth/csrf');
    assert.equal((await anonymous.request('/auth/register', invalid)).status, 400);
    assert.equal(
      (await anonymous.request('/auth/register', { ...invalid, role: 'STUDENT', isActive: true }))
        .status,
      400,
    );
    const teacher = await register('TEACHER');
    const student = await register('STUDENT');
    assert.equal((await anonymous.request('/auth/register', teacher.account)).status, 409);
    assert.equal((await teacher.actor.request('/cms/content')).status, 200);
    assert.equal((await teacher.actor.request('/admin/users')).status, 403);
    assert.equal((await student.actor.request('/cms/content')).status, 403);
    const foreign = await register('TEACHER');
    const outsider = await register('STUDENT');
    assert.equal((await anonymous.request('/auth/register', invalid)).status, 400);
    assert.equal((await anonymous.request('/auth/register', invalid)).status, 429);

    const created = await teacher.actor.request('/classrooms', { name: 'Lớp QA ADR-0011' });
    assert.equal(created.status, 201);
    classroomId = created.data.classroom.id as string;
    const classPath = '/classrooms/' + classroomId;
    const scope = '?classroomId=' + classroomId;
    const firstCode = created.data.joinCode as string;
    assert.match(firstCode, /^[A-HJ-NP-Z2-9]{10}$/);
    assert.equal(
      (await teacher.actor.request('/classrooms')).data.classrooms[0].joinCodeHash,
      undefined,
    );
    assert.equal((await foreign.actor.request(classPath)).status, 404);
    assert.equal((await student.actor.request(classPath)).status, 403);
    assert.equal(
      (await foreign.actor.request(classPath + '/code', { enabled: false })).status,
      404,
    );

    const topic = await teacher.actor.request('/cms/topics', {
      title: 'Chủ đề lớp ADR-0011',
      sortOrder: 1,
    });
    assert.equal(topic.status, 200);
    assert.equal(topic.data.distribution, 'CLASSROOM');
    topicId = topic.data.id as string;
    assert.equal(
      (await teacher.actor.request(classPath + '/topics', { topicId, enabled: true })).status,
      409,
    );
    assert.equal(
      (await teacher.actor.request('/cms/topics/' + topicId + '/publish', {})).status,
      200,
    );
    assert.equal(
      (await teacher.actor.request(classPath + '/topics', { topicId, enabled: true })).status,
      200,
    );

    const authored = await teacher.actor.request('/cms/questions', {
      text: 'QA: 2 + 2 bằng bao nhiêu?',
      explanation: 'Cộng hai số 2.',
      options: [
        { id: 'a', text: '4' },
        { id: 'b', text: '3' },
      ],
      correctOptionId: 'a',
    });
    assert.equal(authored.status, 200);
    practiceQuestionId = authored.data.id as string;
    const questionPath = '/cms/questions/' + practiceQuestionId;
    assert.equal(
      (await teacher.actor.request(questionPath + '/publish', { version: 1 })).status,
      200,
    );
    const setBody = { topicId, title: 'Bộ luyện tập QA', questionIds: [practiceQuestionId] };
    const draft = await teacher.actor.request('/cms/quiz-sets', setBody);
    assert.equal(draft.status, 200);
    practiceDraftId = draft.data.id as string;
    const published = await teacher.actor.request('/cms/quiz-sets', setBody);
    assert.equal(published.status, 200);
    practiceSetId = published.data.id as string;
    const cmsContent = await teacher.actor.request('/cms/content');
    const savedSet = cmsContent.data.quizSets.find(
      (set: { id: string }) => set.id === practiceSetId,
    );
    assert.equal(
      (
        await teacher.actor.request('/cms/quiz-sets/' + practiceSetId + '/publish', {
          expectedHash: savedSet.draftHash,
        })
      ).status,
      200,
    );

    const practice = '/practice/quiz-sets';
    assert.equal((await anonymous.request(practice + scope)).status, 401);
    assert.equal((await teacher.actor.request(practice + scope)).status, 403);
    assert.equal((await student.actor.request(practice)).status, 400);
    assert.deepEqual((await outsider.actor.request(practice + scope)).data.quizSets, []);

    const seed = await db.level.findUniqueOrThrow({
      where: { id: '21000000-0000-4000-8000-000000000001' },
      include: { publishedRevision: true },
    });
    const unit = await db.unit.create({
      data: { topicId, title: 'Chương QA', sortOrder: 1, status: 'PUBLISHED' },
    });
    const level = await db.level.create({
      data: {
        topicId,
        unitId: unit.id,
        title: 'Bài QA',
        sortOrder: 1,
        status: 'PUBLISHED',
        rules: seed.rules!,
      },
    });
    levelId = level.id;
    const revision = await db.levelRevision.create({
      data: {
        levelId,
        revisionNumber: 1,
        quizSetRevisionId: seed.publishedRevision!.quizSetRevisionId,
        gameMode: 'CLASSIC_QUIZ',
        rules: seed.rules!,
      },
    });
    await db.level.update({ where: { id: levelId }, data: { publishedRevisionId: revision.id } });
    const directTopic = '/topics/' + topicId + '/units';
    const directUnit = '/units/' + unit.id + '/levels';
    const start = { levelId, classroomId, requestId: randomUUID() };
    assert.equal((await outsider.actor.request(directTopic + scope)).status, 404);
    assert.equal((await outsider.actor.request(directUnit + scope)).status, 404);
    assert.equal((await outsider.actor.request('/game-sessions', start)).status, 404);
    assert.equal((await outsider.actor.request('/levels' + scope)).data.levels.length, 0);

    const join = await student.actor.request('/classrooms/join', { code: firstCode.toLowerCase() });
    assert.equal(join.status, 200);
    assert.equal(
      (await student.actor.request('/classrooms/join', { code: firstCode })).status,
      200,
    );
    assert.equal((await teacher.actor.request(classPath)).data.memberCount, 1);
    const relogin = client();
    await relogin.request('/auth/csrf');
    assert.equal(
      (await relogin.request('/auth/login', accountCredentials(student.account))).status,
      200,
    );
    assert.equal((await relogin.request('/classrooms')).data.classrooms[0].id, classroomId);
    assert.equal((await relogin.request(directTopic)).status, 404);
    assert.equal((await relogin.request(directTopic + scope)).status, 200);
    assert.equal((await relogin.request(directUnit + scope)).status, 200);
    assert.equal((await relogin.request('/topics' + scope)).data.topics[0].id, topicId);
    assert.equal((await relogin.request('/topics' + scope)).data.topics[0].practiceUrl, undefined);
    assert.deepEqual((await relogin.request(practice + scope)).data.quizSets, [
      {
        id: practiceSetId,
        title: setBody.title,
        topic: { id: topicId, title: topic.data.title },
        teacher: teacher.account.displayName,
        counts: { MULTIPLE_CHOICE: 1, TRUE_FALSE: 0, MATCHING: 0 },
      },
    ]);
    const practiceStart = { classroomId, quizSetId: practiceSetId, mode: 'MONSTER_BRAWL' };
    for (const [mode, count] of [
      ['MONSTER_BRAWL', 3],
      ['KNOWLEDGE_DEFENSE', 9],
    ] as const) {
      const created = await relogin.request('/practice/runs', { ...practiceStart, mode });
      assert.equal(created.status, 200);
      const route = '/practice/runs/' + created.data.id;
      const run = await relogin.request(route);
      assert.equal(run.data.questions.length, count);
      for (const [index, item] of run.data.questions.entries()) {
        assert.equal(item.text, 'QA: 2 + 2 bằng bao nhiêu?');
        assert.equal(item.answerKey, undefined);
        const optionId = item.options.find((option: { text: string }) => option.text === '4').id;
        const answer = { index, optionId };
        const first = await relogin.request(route + '/answers', answer);
        assert.equal(first.data.correct, true);
        assert.deepEqual(await relogin.request(route + '/answers', answer), first);
      }
    }
    assert.equal(
      (await relogin.request('/practice/runs', { ...practiceStart, mode: 'CLASSIC_QUIZ' })).status,
      422,
    );
    assert.equal((await outsider.actor.request('/practice/runs', practiceStart)).status, 404);
    await db.question.update({ where: { id: practiceQuestionId }, data: { status: 'ARCHIVED' } });
    assert.equal((await relogin.request('/practice/runs', practiceStart)).status, 422);
    assert.deepEqual((await relogin.request(practice + scope)).data.quizSets[0].counts, {
      MULTIPLE_CHOICE: 0,
      TRUE_FALSE: 0,
      MATCHING: 0,
    });
    assert.equal(
      (await teacher.actor.request(classPath + '/topics', { topicId, enabled: false })).status,
      200,
    );
    assert.deepEqual((await relogin.request(practice + scope)).data.quizSets, []);
    assert.equal(
      (await teacher.actor.request(classPath + '/topics', { topicId, enabled: true })).status,
      200,
    );
    assert.equal((await relogin.request('/me/progress' + scope)).data.levels[0].id, levelId);
    assert.equal(
      (await relogin.request('/game-sessions', { levelId, requestId: randomUUID() })).status,
      404,
    );

    const secondCode = await teacher.actor.request(classPath + '/code', { enabled: true });
    assert.equal(secondCode.status, 200);
    assert.notEqual(secondCode.data.joinCode, firstCode);
    assert.equal(
      (await outsider.actor.request('/classrooms/join', { code: firstCode })).status,
      404,
    );
    const playing = await relogin.request('/game-sessions', start);
    assert.equal(playing.status, 200);
    assert.equal(
      (await db.gameSession.findUniqueOrThrow({ where: { id: playing.data.id } })).classroomId,
      classroomId,
    );
    assert.equal(
      (await relogin.request('/game-sessions', { ...start, classroomId: randomUUID() })).status,
      409,
    );

    assert.equal(
      (await teacher.actor.request(classPath + '/members/' + student.id + '/remove', {})).status,
      200,
    );
    assert.equal((await relogin.request('/classrooms')).data.classrooms.length, 0);
    assert.equal((await relogin.request(directTopic + scope)).status, 404);
    assert.deepEqual((await relogin.request(practice + scope)).data.quizSets, []);
    assert.equal(
      (await relogin.request('/game-sessions', { ...start, requestId: randomUUID() })).status,
      404,
    );
    assert.equal(
      (await relogin.request('/classrooms/join', { code: secondCode.data.joinCode })).status,
      403,
    );
    const sessionPath = '/game-sessions/' + playing.data.id;
    for (let index = 0; index < playing.data.totalItems; index++) {
      const current = await relogin.request(sessionPath + '/current-item');
      assert.equal(current.status, 200);
      assert.equal(current.data.answerKey, undefined);
      const item = await db.sessionItem.findUniqueOrThrow({ where: { id: current.data.id } });
      const answerKey = item.answerKey as { optionId: string };
      assert.equal(
        (
          await relogin.request(sessionPath + '/submissions', {
            itemId: item.id,
            selectedOptionId: answerKey.optionId,
          })
        ).status,
        200,
      );
    }
    const finished = await relogin.request(sessionPath + '/finish', {});
    assert.equal(finished.status, 200);
    assert.equal(finished.data.correctUnits, playing.data.totalItems);
    const afterRemoval = (await teacher.actor.request(classPath)).data;
    assert.equal(afterRemoval.memberCount, 0);
    assert.equal(afterRemoval.report.completedAttempts, 1);
    assert.equal(afterRemoval.report.averageAccuracy, 100);
    assert.equal(
      (await teacher.actor.request(classPath + '/code', { enabled: false })).status,
      200,
    );
    assert.equal(
      (await outsider.actor.request('/classrooms/join', { code: secondCode.data.joinCode })).status,
      404,
    );
    assert.equal((await teacher.actor.request(classPath + '/close', {})).status, 200);
    assert.equal((await teacher.actor.request(classPath + '/code', { enabled: true })).status, 409);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await service.close();
    const userId = { in: users };
    await db.practiceAnswer.deleteMany({ where: { item: { run: { studentUserId: userId } } } });
    await db.practiceItem.deleteMany({ where: { run: { studentUserId: userId } } });
    await db.practiceRun.deleteMany({ where: { studentUserId: userId } });
    await db.submission.deleteMany({ where: { item: { session: { userId } } } });
    await db.sessionItem.deleteMany({ where: { session: { userId } } });
    await db.gameSession.deleteMany({ where: { userId } });
    await db.userLevelProgress.deleteMany({ where: { userId } });
    await db.userModeBest.deleteMany({ where: { userId } });
    if (classroomId) {
      await db.classEnrollment.deleteMany({ where: { classroomId } });
      await db.classTopic.deleteMany({ where: { classroomId } });
      await db.classroom.delete({ where: { id: classroomId } });
    }
    if (levelId) {
      await db.level.update({ where: { id: levelId }, data: { publishedRevisionId: null } });
      await db.levelRevision.deleteMany({ where: { levelId } });
      await db.level.delete({ where: { id: levelId } });
    }
    for (const setId of [practiceSetId, practiceDraftId]) {
      if (!setId) continue;
      await db.quizSet.update({ where: { id: setId }, data: { publishedRevisionId: null } });
      await db.quizSetRevisionItem.deleteMany({ where: { quizSetRevision: { quizSetId: setId } } });
      await db.quizSetRevision.deleteMany({ where: { quizSetId: setId } });
      await db.quizSetItem.deleteMany({ where: { quizSetId: setId } });
      await db.quizSet.delete({ where: { id: setId } });
    }
    if (practiceQuestionId) {
      await db.questionDraft.deleteMany({ where: { questionId: practiceQuestionId } });
      await db.questionRevision.deleteMany({ where: { questionId: practiceQuestionId } });
      await db.question.delete({ where: { id: practiceQuestionId } });
    }
    if (topicId) {
      await db.unitDraft.deleteMany({ where: { unit: { topicId } } });
      await db.unit.deleteMany({ where: { topicId } });
      await db.topicDraft.deleteMany({ where: { topic: { id: topicId } } });
      await db.topic.delete({ where: { id: topicId } });
    }
    await db.authSession.deleteMany({
      where: { OR: users.map((value) => ({ sess: { path: ['userId'], equals: value } })) },
    });
    await db.user.deleteMany({ where: { id: userId } });
    await db.$disconnect();
  }
});
