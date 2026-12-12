// Fixtures for the disposable ADR0011 QA service only. Credentials stay ignored.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { request } = require(
  process.env.PLAYWRIGHT_MODULE ||
    'C:/Users/gicha/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright',
);
const origin = 'http://localhost:3101';
async function actor(role) {
  const context = await request.newContext({ baseURL: origin });
  let csrf;
  const api = async (route, data, status = 200) => {
    csrf ??= (await context.get('/api/v1/auth/csrf').then((r) => r.json())).csrfToken;
    const r =
      data === undefined
        ? await context.get('/api/v1' + route)
        : await context.post('/api/v1' + route, { headers: { 'X-CSRF-Token': csrf }, data });
    const body = await r.json();
    assert.equal(r.status(), status, route + ' ' + JSON.stringify(body.error || ''));
    if (body.csrfToken) csrf = body.csrfToken;
    return body;
  };
  const credentials = {
    username: 'unified-' + role.toLowerCase() + '-' + randomUUID().slice(0, 8),
    password: randomUUID(),
  };
  await api('/auth/register', { ...credentials, role, displayName: 'QA ' + role }, 201);
  await api('/auth/login', { ...credentials, portal: role });
  return { api, credentials, context };
}
const teacher = await actor('TEACHER'),
  student = await actor('STUDENT');
try {
  const topic = await teacher.api('/cms/topics', { title: 'QA — Bộ ôn tập của lớp', sortOrder: 1 });
  await teacher.api('/cms/topics/' + topic.id + '/publish', {});
  const { classroom, joinCode } = await teacher.api(
    '/classrooms',
    { name: 'Lớp khám phá QA' },
    201,
  );
  const questionIds = [];
  for (const [type, count] of [
    ['MULTIPLE_CHOICE', 10],
    ['TRUE_FALSE', 10],
    ['MATCHING', 5],
  ])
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
      const left = ['Một', 'Hai', 'Ba'].map((text, j) => ({ id: 'l' + j, text })),
        right = ['1', '2', '3'].map((text, j) => ({ id: 'r' + j, text }));
      const fields =
        type === 'MATCHING'
          ? { left, right, pairs: left.map((r, j) => ({ leftId: r.id, rightId: right[j].id })) }
          : { options, correctOptionId: type === 'TRUE_FALSE' ? 'true' : 'a' };
      const q = await teacher.api('/cms/questions', {
        type,
        text:
          type === 'MATCHING'
            ? 'Ghép chữ với số — ' + (i + 1)
            : type === 'TRUE_FALSE'
              ? '2 + 2 bằng 4. Mục ' + (i + 1)
              : '2 + 2 bằng bao nhiêu? Mục ' + (i + 1),
        explanation: Array(8)
          .fill('Hai cộng hai bằng bốn. Đọc kỹ từng lựa chọn rồi so sánh với phép cộng.')
          .join(' '),
        ...fields,
      });
      await teacher.api('/cms/questions/' + q.id + '/publish', { version: 1 });
      questionIds.push(q.id);
    }
  const set = await teacher.api('/cms/quiz-sets', {
    topicId: topic.id,
    title: 'Khám phá kiến thức cùng cú',
    questionIds,
  });
  const content = await teacher.api('/cms/content');
  await teacher.api('/cms/quiz-sets/' + set.id + '/publish', {
    expectedHash: content.quizSets.find((s) => s.id === set.id).draftHash,
  });
  await teacher.api('/classrooms/' + classroom.id + '/topics', {
    topicId: topic.id,
    enabled: true,
  });
  fs.mkdirSync('.runtime', { recursive: true });
  fs.writeFileSync(
    '.runtime/unified-student-fixture.json',
    JSON.stringify({
      endpoint: origin + '/api/v1',
      ...student.credentials,
      teacher: teacher.credentials,
      classroomId: classroom.id,
      quizSetId: set.id,
      classCode: joinCode,
    }),
    { mode: 0o600 },
  );
  console.log('UNIFIED_STUDENT_FIXTURE_READY');
} finally {
  await teacher.context.dispose();
  await student.context.dispose();
}
