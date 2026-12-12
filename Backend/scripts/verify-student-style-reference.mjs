// Only the disposable database created by verify-completion may be used here.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
assert.match(
  new URL(process.env.ENTRY_QA_DATABASE_URL).pathname,
  /^\/gameduc_adr0011_ui_[a-f0-9]{32}$/,
);
const db = new PrismaClient({ datasourceUrl: process.env.ENTRY_QA_DATABASE_URL });
process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.resolve('.runtime/browsers');
const require = createRequire(import.meta.url);
const { chromium } = require(
  process.env.PLAYWRIGHT_MODULE ||
    'C:/Users/gicha/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright',
);
const browser = await chromium.launch({ headless: true });
const folder = path.resolve('../production/qa/evidence/student-web-unity');
mkdirSync(folder, { recursive: true });
const origin = 'http://localhost:3101',
  errors = [];
function client(request) {
  let csrf;
  return async (route, data, expected = 200) => {
    if (!csrf)
      csrf = (await request.get(origin + '/api/v1/auth/csrf').then((r) => r.json())).csrfToken;
    const r =
      data === undefined
        ? await request.get(origin + '/api/v1' + route)
        : await request.post(origin + '/api/v1' + route, {
            headers: { 'X-CSRF-Token': csrf },
            data,
          });
    const body = await r.json();
    if (Array.isArray(expected)) {
      assert.ok(expected.includes(r.status()));
      return { status: r.status(), body };
    }
    assert.equal(r.status(), expected, route + ' ' + JSON.stringify(body.error ?? ''));
    if (body.csrfToken) csrf = body.csrfToken;
    return body;
  };
}
async function actor(role) {
  const ctx = await browser.newContext(),
    api = client(ctx.request);
  const credentials = {
    username: 'curriculum-' + randomUUID().slice(0, 15),
    password: randomUUID(),
  };
  const u = await db.user.create({
    data: {
      ...credentials,
      password: undefined,
      passwordHash: await bcrypt.hash(credentials.password, 4),
      role,
      displayName: 'QA ' + role,
    },
  });
  await api('/auth/login', credentials);
  return { ctx, api, u };
}
const question = (i, type = 'MULTIPLE_CHOICE') => ({
  id: randomUUID(),
  value:
    type === 'MATCHING'
      ? {
          type,
          text: 'Ghép cặp ' + i,
          explanation: '',
          left: [1, 2, 3].map((n) => ({ id: 'l' + n, text: 'Số ' + n })),
          right: [1, 2, 3].map((n) => ({ id: 'r' + n, text: String(n) })),
          pairs: [1, 2, 3].map((n) => ({ leftId: 'l' + n, rightId: 'r' + n })),
        }
      : {
          type,
          text: 'Câu ' + i,
          explanation: 'Giải thích',
          options:
            type === 'TRUE_FALSE'
              ? [
                  { id: 'true', text: 'Đúng' },
                  { id: 'false', text: 'Sai' },
                ]
              : [
                  { id: 'a', text: 'Đáp án đúng' },
                  { id: 'b', text: 'Đáp án sai' },
                ],
          correctOptionId: type === 'TRUE_FALSE' ? 'true' : 'a',
        },
});
const payload = (q) => ({
  id: q.id,
  value: {
    type: q.type,
    ...q.content,
    ...(q.type === 'MATCHING'
      ? { pairs: q.answerKey.pairs }
      : { correctOptionId: q.answerKey.optionId }),
  },
});

try {
  const student = await actor('STUDENT');
  const page = await student.ctx.newPage();
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(origin + '/cms/');
  await page.getByRole('heading', { name: 'Hôm nay, bạn muốn khám phá điều gì?' }).waitFor();
  await page.screenshot({ path: path.join(folder, 'web-home-reference.png'), fullPage: true });
  await student.api('/auth/logout', {});
  await page.goto(origin + '/cms/#login/student');
  await page.reload();
  await page.getByLabel('Tên đăng nhập', { exact: true }).waitFor();
  await page.screenshot({ path: path.join(folder, 'web-login-reference.png'), fullPage: true });
  console.log('WEB_STUDENT_REFERENCE_PASS');
} finally {
  await browser.close();
  await db.$disconnect();
}
