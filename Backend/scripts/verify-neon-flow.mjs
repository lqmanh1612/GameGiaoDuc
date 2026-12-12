import assert from 'node:assert/strict';
import fs from 'node:fs';
import { randomUUID } from 'node:crypto';
import { PrismaClient } from '@prisma/client';
import { createApp } from '../src/app.ts';
import { config } from '../src/config.ts';
const url = fs.readFileSync('.runtime/neon-qa-url.txt', 'utf8').trim();
assert.equal(new URL(url).hostname.split('.')[0], 'ep-silent-snow-biji2ixv');
config.databaseUrl = url;
process.env.DATABASE_URL = url;
const db = new PrismaClient({ datasourceUrl: url });
let service,
  server,
  base,
  cookie = '',
  csrf = '';
async function start() {
  service = createApp(db);
  server = service.app.listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  base = 'http://127.0.0.1:' + server.address().port + '/api/v1';
}
async function stop() {
  await new Promise((r) => server.close(r));
  await service.close();
}
async function api(route, body, status = 200) {
  const response = await fetch(base + route, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { Cookie: cookie, 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  for (const value of response.headers.getSetCookie()) cookie = value.split(';')[0];
  const data = await response.json();
  assert.equal(response.status, status, route + ' ' + JSON.stringify(data.error || ''));
  if (data.csrfToken) csrf = data.csrfToken;
  return data;
}
try {
  await start();
  await api('/auth/csrf');
  const username = 'neon-proof-' + randomUUID(),
    password = randomUUID();
  await api('/auth/register', { username, password, role: 'TEACHER', displayName: 'Neon QA' }, 201);
  const auth = await api('/auth/login', { username, password, portal: 'TEACHER' });
  assert.equal(auth.user.role, 'TEACHER');
  const question = await api('/cms/questions', {
    text: 'Neon integration: 2 + 2?',
    explanation: '2 + 2 = 4',
    options: [
      { id: 'a', text: '4' },
      { id: 'b', text: '3' },
    ],
    correctOptionId: 'a',
  });
  await api('/cms/questions/' + question.id + '/publish', { version: 1 });
  assert.equal(await db.questionRevision.count({ where: { questionId: question.id } }), 1);
  await stop();
  await start();
  assert.equal((await api('/auth/me')).user.id, auth.user.id);
  assert.ok(await db.question.findUnique({ where: { id: question.id } }));
  await api('/auth/logout', {});
  await api('/auth/me', undefined, 401);
  const result = {
    passed: true,
    checks: [
      'teacher-register-login',
      'CMS-question-create-publish',
      'Prisma-read-revision',
      'session-content-persist-after-API-restart',
      'logout-revokes-session',
    ],
    scope: 'Only disposable Neon QA branch; no production fixtures',
  };
  fs.mkdirSync('../production/qa/evidence/neon-setup', { recursive: true });
  fs.writeFileSync(
    '../production/qa/evidence/neon-setup/flow.json',
    JSON.stringify(result, null, 2),
  );
  console.log('NEON_END_TO_END_PASS ' + result.checks.join(', '));
} finally {
  if (server?.listening) await stop();
  await db.$disconnect();
}
