// Extra curriculum fixtures created only in the named disposable QA database.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { config } from '../src/config.ts';
const database = process.argv[2];
assert.match(database, /^gameduc_adr0011_ui_[a-f0-9]{32}$/);
const source = new URL(config.databaseUrl);
assert.ok(!config.production && ['127.0.0.1', 'localhost'].includes(source.hostname));
source.pathname = '/' + database;
const db = new PrismaClient({ datasourceUrl: source.href });
const f = JSON.parse(fs.readFileSync('.runtime/unified-student-fixture.json', 'utf8'));
assert.equal(f.endpoint, 'http://localhost:3101/api/v1');
const { request } = createRequire(import.meta.url)(
  process.env.PLAYWRIGHT_MODULE ||
    'C:/Users/gicha/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright',
);
const contexts = [];
async function client(credentials) {
  const ctx = await request.newContext();
  contexts.push(ctx);
  let csrf = (await ctx.get(f.endpoint + '/auth/csrf').then((r) => r.json())).csrfToken;
  const api = async (route, data) => {
    const r =
      data === undefined
        ? await ctx.get(f.endpoint + route)
        : await ctx.post(f.endpoint + route, { headers: { 'X-CSRF-Token': csrf }, data });
    const body = await r.json();
    assert.ok(r.ok(), route + ' ' + JSON.stringify(body.error || ''));
    if (body.csrfToken) csrf = body.csrfToken;
    return body;
  };
  await api('/auth/login', credentials);
  return api;
}
try {
  f.database = database;
  f.admin = { username: 'unified-admin-' + randomUUID().slice(0, 8), password: randomUUID() };
  await db.user.create({
    data: {
      username: f.admin.username,
      displayName: 'QA Admin',
      role: 'ADMIN',
      passwordHash: await bcrypt.hash(f.admin.password, 4),
    },
  });
  const admin = await client({ ...f.admin, portal: 'ADMIN' }),
    teacher = await client({ ...f.teacher, portal: 'TEACHER' }),
    student = await client({ username: f.username, password: f.password, portal: 'STUDENT' });
  f.studentId = (await student('/auth/me')).user.id;
  const content = await teacher('/cms/content'),
    questionIds = content.questions.map((q) => q.id);
  const topic = await admin('/cms/topics', {
    title: 'QA — Giáo trình từ CMS sau build',
    sortOrder: 1,
  });
  f.topicId = topic.id;
  await admin('/cms/topics/' + topic.id + '/publish', {});
  const unit = await admin('/cms/units', {
    topicId: topic.id,
    title: 'Cùng khám phá ba dạng câu hỏi',
    sortOrder: 1,
  });
  await admin('/cms/units/' + unit.id + '/publish', {});
  const set = await admin('/cms/quiz-sets', {
    topicId: topic.id,
    title: 'Bộ giáo trình động QA',
    questionIds,
  });
  const draft = (await admin('/cms/content')).quizSets.find((s) => s.id === set.id);
  const revision = await admin('/cms/quiz-sets/' + set.id + '/publish', {
    expectedHash: draft.draftHash,
  });
  f.levels = [];
  for (const [index, gameMode] of ['CLASSIC_QUIZ', 'TRUE_FALSE', 'MATCHING_PAIRS'].entries()) {
    const level = await admin('/cms/levels', {
      unitId: unit.id,
      title: ['QA Classic', 'QA Đúng Sai', 'QA Ghép cặp'][index],
      description: 'Nội dung từ REST API, xuất bản sau khi build client.',
      sortOrder: index + 1,
      gameMode,
      quizSetRevisionId: revision.id,
    });
    await admin('/cms/levels/' + level.id + '/publish', { version: 1 });
    f.levels.push({ id: level.id, mode: gameMode });
  }
  await student('/classrooms/join', { code: f.classCode });
  fs.writeFileSync('.runtime/unified-student-fixture.json', JSON.stringify(f), { mode: 0o600 });
  console.log('UNIFIED_CURRICULUM_FIXTURE_READY');
} finally {
  for (const ctx of contexts) await ctx.dispose();
  await db.$disconnect();
}
