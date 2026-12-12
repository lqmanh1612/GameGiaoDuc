import '../src/config.js';
import fs from 'node:fs';
import { randomUUID } from 'node:crypto';
import assert from 'node:assert/strict';
const file = '.runtime/mvp-acceptance.json';
if (fs.existsSync(file)) throw Error('Fixture exists; reuse it, do not recreate.');
const local = JSON.parse(fs.readFileSync('.runtime/config.json', 'utf8'));
const base = 'http://localhost:3100/api/v1';
async function client(username: string, password: string) {
  let cookie = '',
    csrf = '';
  async function req(route: string, body?: unknown) {
    const r = await fetch(base + route, {
      method: body === undefined ? 'GET' : 'POST',
      headers: { Cookie: cookie, 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const set = r.headers.getSetCookie();
    if (set.length) cookie = set.at(-1)!.split(';')[0];
    const data = (await r.json()) as any;
    assert.equal(r.status, 200, 'HTTP ' + r.status + ' ' + route + ' ' + data.error?.code);
    return data;
  }
  csrf = (await req('/auth/csrf')).csrfToken;
  csrf = (await req('/auth/login', { username, password })).csrfToken;
  return req;
}
const teacher = await client(local.TEACHER_USERNAME, local.TEACHER_PASSWORD),
  admin = await client(local.ADMIN_USERNAME, local.ADMIN_PASSWORD);
const content = await teacher('/cms/content'),
  selected: any[] = [];
for (const [type, count] of [
  ['MULTIPLE_CHOICE', 10],
  ['TRUE_FALSE', 10],
  ['MATCHING', 5],
] as const) {
  const candidates = content.questions.filter(
    (q: any) =>
      q.type === type &&
      q.status === 'PUBLISHED' &&
      q.revisions[0] &&
      (type === 'MATCHING' ||
        q.revisions[0].answerKey.optionId === q.revisions[0].content.options[0].id),
  );
  assert.ok(candidates.length >= count, 'Not enough published first-answer-correct ' + type);
  selected.push(...candidates.slice(0, count));
}
const stamp = Date.now(),
  topic = await teacher('/cms/topics', { title: 'MVP acceptance ' + stamp, sortOrder: 9004 });
await teacher('/cms/topics/' + topic.id + '/publish', {});
const unit = await teacher('/cms/units', {
  topicId: topic.id,
  title: 'Ba minigame trên cùng lộ trình',
  sortOrder: 1,
});
await teacher('/cms/units/' + unit.id + '/publish', {});
const set = await teacher('/cms/quiz-sets', {
  topicId: topic.id,
  title: 'MVP three-mode ' + stamp,
  questionIds: selected.map((q) => q.id),
});
const row = (await teacher('/cms/content')).quizSets.find((s: any) => s.id === set.id);
const revision = await teacher('/cms/quiz-sets/' + set.id + '/publish', {
  expectedHash: row.draftHash,
});
const levels: any[] = [];
for (const [index, mode] of ['CLASSIC_QUIZ', 'TRUE_FALSE', 'MATCHING_PAIRS'].entries()) {
  const l = await teacher('/cms/levels', {
    unitId: unit.id,
    title: ['Classic đầu tiên', 'Đúng Sai tiếp theo', 'Ghép cặp cuối cùng'][index],
    description: 'Nghiệm thu kỹ thuật, nội dung cần giáo viên thẩm định.',
    sortOrder: index + 1,
    quizSetRevisionId: revision.id,
    gameMode: mode,
  });
  await teacher('/cms/levels/' + l.id + '/publish', { version: 1 });
  levels.push({ id: l.id, mode });
}
const username = 'mvpqa-' + stamp,
  password = randomUUID();
await admin('/admin/users', {
  username,
  displayName: 'Học sinh nghiệm thu MVP',
  password,
  role: 'STUDENT',
});
const matchingAnswers = selected
  .filter((q) => q.type === 'MATCHING')
  .flatMap((q) =>
    q.revisions[0].answerKey.pairs.map((p: any) => ({
      boardText: q.revisions[0].content.text,
      leftText: q.revisions[0].content.left.find((c: any) => c.id === p.leftId).text,
      rightText: q.revisions[0].content.right.find((c: any) => c.id === p.rightId).text,
    })),
  );
fs.writeFileSync(
  file,
  JSON.stringify(
    {
      DEMO_USERNAME: username,
      DEMO_PASSWORD: password,
      topicId: topic.id,
      levels,
      matchingAnswers,
      expiryWaitSeconds: 25,
    },
    null,
    2,
  ),
);
fs.mkdirSync('../production/qa/evidence/mvp-acceptance', { recursive: true });
fs.writeFileSync(
  '../production/qa/evidence/mvp-acceptance/content.json',
  JSON.stringify(
    {
      observedAt: new Date().toISOString(),
      topicId: topic.id,
      unitId: unit.id,
      quizSetRevisionId: revision.id,
      levels,
      questions: 25,
      createdAfterExistingGameBuilds: true,
    },
    null,
    2,
  ),
);
console.log('MVP_ACCEPTANCE_FIXTURE_READY credentials only in private runtime file.');
