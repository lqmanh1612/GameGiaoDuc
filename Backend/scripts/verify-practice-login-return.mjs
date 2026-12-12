// Browser regression against a disposable QA database only.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const origin = 'http://localhost:3101';
const dbUrl = new URL(process.env.ENTRY_QA_DATABASE_URL);
assert.ok(['localhost', '127.0.0.1'].includes(dbUrl.hostname));
assert.match(dbUrl.pathname, /^\/gameduc_adr0011_ui_[a-f0-9]{32}$/);
const db = new PrismaClient({ datasourceUrl: dbUrl.href });
const folder = path.resolve('../production/qa/evidence/practice-login-return');
fs.mkdirSync(folder, { recursive: true });
process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.resolve('.runtime/browsers');
const { chromium } = createRequire(import.meta.url)(
  process.env.PLAYWRIGHT_MODULE ||
    'C:/Users/gicha/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright',
);
const browser = await chromium.launch({ headless: true, args: ['--enable-unsafe-swiftshader'] });
const contexts = [],
  errors = [],
  checks = [];
const password = 'Return-QA-' + randomUUID();
async function context() {
  const c = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  contexts.push(c);
  return c;
}
function access(c) {
  let csrf;
  return async (route, data, status = 200) => {
    if (data !== undefined && !csrf)
      csrf = (await c.request.get(origin + '/api/v1/auth/csrf').then((r) => r.json())).csrfToken;
    const response =
      data === undefined
        ? await c.request.get(origin + '/api/v1' + route)
        : await c.request.post(origin + '/api/v1' + route, {
            headers: { 'X-CSRF-Token': csrf },
            data,
          });
    assert.equal(response.status(), status, route);
    const result = await response.json();
    if (result.csrfToken) csrf = result.csrfToken;
    return result;
  };
}
async function page(c) {
  const p = await c.newPage();
  p.on('pageerror', (e) => errors.push(e.message));
  return p;
}
async function login(p, username) {
  await p.getByLabel('Tên đăng nhập', { exact: true }).fill(username);
  await p.getByLabel('Mật khẩu', { exact: true }).fill(password);
  await p.locator('#cms-login button:not([type=button])').click();
}
const signInUrl = (next) =>
  origin + '/cms/?portal=student&next=' + encodeURIComponent(next) + '#login/student';
try {
  const teacherContext = await context(),
    teacher = access(teacherContext),
    teacherName = 'return-teacher-' + randomUUID();
  await teacher(
    '/auth/register',
    { username: teacherName, password, displayName: 'Giáo viên QA', role: 'TEACHER' },
    201,
  );
  await teacher('/auth/login', { username: teacherName, password });
  const topic = await teacher('/cms/topics', { title: 'Đăng nhập trở lại', sortOrder: 1 });
  await teacher('/cms/topics/' + topic.id + '/publish', {});
  const { classroom, joinCode } = await teacher('/classrooms', { name: 'Lớp QA đăng nhập' }, 201);
  const questionIds = [];
  for (let i = 0; i < 10; i++) {
    const q = await teacher('/cms/questions', {
      type: 'MULTIPLE_CHOICE',
      text: '2 + 2 bằng bao nhiêu? ' + (i + 1),
      explanation: 'Hai cộng hai bằng bốn.',
      options: [
        { id: 'a', text: '4' },
        { id: 'b', text: '3' },
      ],
      correctOptionId: 'a',
    });
    await teacher('/cms/questions/' + q.id + '/publish', { version: 1 });
    questionIds.push(q.id);
  }
  const set = await teacher('/cms/quiz-sets', {
    topicId: topic.id,
    title: 'Bộ trở lại sau đăng nhập',
    questionIds,
  });
  const content = await teacher('/cms/content');
  await teacher('/cms/quiz-sets/' + set.id + '/publish', {
    expectedHash: content.quizSets.find((s) => s.id === set.id).draftHash,
  });
  await teacher('/classrooms/' + classroom.id + '/topics', { topicId: topic.id, enabled: true });
  const setupContext = await context(),
    setup = access(setupContext),
    studentName = 'return-student-' + randomUUID();
  await setup(
    '/auth/register',
    { username: studentName, password, displayName: 'Học sinh QA', role: 'STUDENT' },
    201,
  );
  const student = (await setup('/auth/login', { username: studentName, password })).user;
  await setup('/classrooms/join', { code: joinCode });
  const run = await setup('/practice/runs', {
    classroomId: classroom.id,
    quizSetId: set.id,
    mode: 'CLASSIC_QUIZ',
    requestId: randomUUID(),
  });
  const before = await setup('/practice/runs/' + run.id);
  await setup('/practice/runs/' + run.id + '/answers', {
    index: 0,
    optionId: before.questions[0].options.find((o) => o.text === '4').id,
  });

  const studentContext = await context(),
    p = await page(studentContext);
  const setPath = '/practice/?classroomId=' + classroom.id + '&quizSetId=' + set.id;
  await p.goto(origin + setPath);
  await p.waitForURL('**/cms/**');
  assert.equal(new URL(p.url()).searchParams.get('next'), setPath);
  await p.getByLabel('Tên đăng nhập', { exact: true }).fill(studentName);
  await p.getByLabel('Mật khẩu', { exact: true }).fill('wrong-password');
  await p.locator('#cms-login button:not([type=button])').click();
  await p.getByRole('alert').filter({ hasText: 'chưa đúng' }).waitFor();
  assert.equal(new URL(p.url()).searchParams.get('next'), setPath);
  await login(p, studentName);
  await p.waitForURL(origin + setPath, { timeout: 10000 });
  await p.getByRole('heading', { name: set.title, exact: true }).waitFor();
  await p.getByRole('button', { name: 'Chơi Classic Quiz', exact: true }).waitFor();
  await p.screenshot({ path: path.join(folder, 'returned-set.png'), fullPage: true });
  checks.push('Unauthenticated set -> failed login -> successful login returns to same set');

  await p.goto(origin + '/practice/?run=' + run.id);
  await p.getByRole('heading', { name: 'Câu 2/10', exact: true }).waitFor();
  await db.authSession.deleteMany({ where: { sess: { path: ['userId'], equals: student.id } } });
  await p.getByRole('button', { name: '4', exact: true }).click();
  await p.getByRole('button', { name: 'Đăng nhập lại', exact: true }).click();
  await p.waitForURL('**/cms/**');
  await login(p, studentName);
  await p.waitForURL(origin + '/practice/?run=' + run.id);
  await p.getByRole('heading', { name: 'Câu 2/10', exact: true }).waitFor();
  assert.equal(await db.practiceRun.count({ where: { studentUserId: student.id } }), 1);
  assert.equal(await db.practiceAnswer.count({ where: { item: { runId: run.id } } }), 1);
  await p.screenshot({ path: path.join(folder, 'resumed-run.png'), fullPage: true });
  checks.push('Expired session returns to same run/question with no duplicate run/answer');

  await p.goto(signInUrl('/practice/?run=' + run.id + '&view=results'));
  await p.waitForURL(origin + '/practice/?run=' + run.id + '&view=results');
  await p.getByRole('heading', { name: set.title, exact: true }).waitFor();
  checks.push('Existing session preserves results/review URL');
  await p.goto(signInUrl(setPath).replace('#login/student', '#student/settings'));
  await p.getByRole('heading', { name: 'Tài khoản của bạn', exact: true }).waitFor();
  await p.getByRole('main').getByRole('button', { name: 'Đăng xuất', exact: true }).click();
  await login(p, studentName);
  await p.waitForURL(origin + '/game/', { waitUntil: 'commit' });
  checks.push(
    'Settings stays explicit; logout clears return destination; ordinary login opens curriculum',
  );

  for (const next of [
    'https://example.com/practice/',
    '//example.com/practice/',
    '/cms/',
    '/api/v1/auth/logout',
    '/practice/../cms/',
    '/practice/%2e%2e/cms/',
    '/\\example.com/practice/',
    '/practice/\n',
  ]) {
    await p.goto(signInUrl(next));
    await p.waitForURL(origin + '/game/', { waitUntil: 'commit' });
  }
  checks.push(
    'External, non-practice, traversal and control-character destinations fall back to curriculum',
  );
  const teacherPage = await page(teacherContext);
  await teacherPage.goto(signInUrl(setPath));
  await teacherPage.getByRole('heading', { name: 'My Sets', exact: true }).waitFor();
  assert.equal(new URL(teacherPage.url()).pathname, '/cms/');
  const adminName = 'return-admin-' + randomUUID();
  await db.user.create({
    data: {
      username: adminName,
      passwordHash: await bcrypt.hash(password, 4),
      displayName: 'Admin QA',
      role: 'ADMIN',
    },
  });
  const adminContext = await context(),
    admin = access(adminContext);
  await admin('/auth/login', { username: adminName, password });
  const adminPage = await page(adminContext);
  await adminPage.goto(signInUrl(setPath));
  await adminPage
    .getByRole('heading', { name: 'Hành trình tri thức · CMS', exact: true })
    .waitFor();
  assert.equal(new URL(adminPage.url()).pathname, '/cms/');
  checks.push('Teacher and Admin remain in CMS');
  assert.deepEqual(errors, []);
  fs.writeFileSync(
    path.join(folder, 'result.json'),
    JSON.stringify(
      {
        passed: true,
        observedAt: new Date().toISOString(),
        origin,
        isolatedDatabase: true,
        checks,
        errors,
      },
      null,
      2,
    ),
  );
  console.log('PRACTICE_LOGIN_RETURN_PASS checks=' + checks.length);
} catch (error) {
  fs.writeFileSync(path.join(folder, 'last-failure.txt'), String(error));
  throw error;
} finally {
  for (const c of contexts) await c.close();
  await browser.close();
  await db.$disconnect();
}
