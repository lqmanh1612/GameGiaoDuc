import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { createApp } from '../src/app.js';
import { config } from '../src/config.js';
import { requestedLoginPortal } from '../../CMS/loginPortal.js';

test('Login portals: 3x3 roles, anonymous/session preservation, validation and auth guards', async () => {
  assert.match(
    new URL(config.databaseUrl).pathname,
    /^\/gameduc_(?:adr0011_ui|tests)_[a-f0-9]{32}$/,
    'Disposable QA DB required',
  );
  const db = new PrismaClient(),
    service = createApp(db),
    server = service.app.listen(0, '127.0.0.1');
  await new Promise<void>((r) => server.once('listening', r));
  const origin = 'http://127.0.0.1:' + (server.address() as { port: number }).port + '/api/v1',
    password = randomUUID();
  const users: any[] = [];
  function client() {
    let cookie = '',
      csrf = '';
    const request = async (route: string, body?: unknown, override?: string) => {
      const r = await fetch(origin + route, {
        method: body === undefined ? 'GET' : 'POST',
        headers: {
          Cookie: cookie,
          'Content-Type': 'application/json',
          'X-CSRF-Token': override ?? csrf,
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      for (const c of r.headers.getSetCookie()) cookie = c.split(';')[0];
      const data = (await r.json()) as any;
      if (data.csrfToken) csrf = data.csrfToken;
      return { status: r.status, data, cookie, csrf };
    };
    return request;
  }
  try {
    for (const role of ['STUDENT', 'TEACHER', 'ADMIN'])
      users.push(
        await db.user.create({
          data: {
            username: 'portal-' + randomUUID(),
            displayName: role,
            role,
            passwordHash: await bcrypt.hash(password, 4),
          },
        }),
      );
    for (const portal of ['STUDENT', 'TEACHER', 'ADMIN'])
      for (const user of users) {
        const api = client();
        const before = await api('/auth/csrf');
        const r = await api('/auth/login', { username: user.username, password, portal });
        if (user.role === portal) {
          assert.equal(r.status, 200);
          assert.equal(r.data.user.role, portal);
          assert.notEqual(r.cookie, before.cookie);
          assert.notEqual(r.csrf, before.csrf);
          assert.equal((await api('/auth/me')).data.user.id, user.id);
          await api('/auth/logout', {});
          assert.equal((await api('/auth/me')).status, 401);
        } else {
          assert.equal(r.status, 403);
          assert.equal(r.data.error.code, 'LOGIN_PORTAL_MISMATCH');
          assert.equal(r.cookie, before.cookie);
          assert.equal(r.csrf, before.csrf);
          assert.equal((await api('/auth/me')).status, 401);
        }
      }
    const api = client();
    await api('/auth/csrf');
    const student = users[0],
      teacher = users[1];
    const logged = await api('/auth/login', {
      username: student.username,
      password,
      portal: 'STUDENT',
    });
    assert.equal(
      (await api('/auth/login', { username: teacher.username, password, portal: 'ADMIN' })).status,
      403,
    );
    const retained = await api('/auth/me');
    assert.equal(retained.data.user.id, student.id);
    assert.equal(retained.cookie, logged.cookie);
    assert.equal(
      (await api('/auth/login', { username: teacher.username, password: 'wrong', portal: 'ADMIN' }))
        .data.error.code,
      'INVALID_CREDENTIALS',
    );
    assert.equal(
      (await api('/auth/login', { username: teacher.username, password, portal: 'superadmin' }))
        .status,
      400,
    );
    assert.equal(
      (await api('/auth/login', { username: teacher.username, password, portal: 'TEACHER' }, 'bad'))
        .data.error.code,
      'CSRF_INVALID',
    );
    await db.user.update({ where: { id: teacher.id }, data: { isActive: false } });
    assert.equal(
      (await api('/auth/login', { username: teacher.username, password, portal: 'TEACHER' })).data
        .error.code,
      'INVALID_CREDENTIALS',
    );
    await db.user.update({ where: { id: teacher.id }, data: { isActive: true } });
    assert.equal(
      (await api('/auth/login', { username: teacher.username, password, portal: 'TEACHER' })).data
        .user.id,
      teacher.id,
    );
    assert.equal(
      (await api('/auth/login', { username: users[2].username, password })).data.user.role,
      'ADMIN',
      'Legacy general API remains compatible',
    );
    for (const active of [true, false]) {
      await db.user.update({ where: { id: teacher.id }, data: { isActive: true } });
      await api('/auth/csrf');
      assert.equal(
        (await api('/auth/login', { username: teacher.username, password, portal: 'TEACHER' }))
          .status,
        200,
      );
      const account = {
        username: 'registration-' + randomUUID(),
        displayName: 'Học sinh',
        password,
        role: 'STUDENT',
      };
      if (!active) await db.user.update({ where: { id: teacher.id }, data: { isActive: false } });
      assert.equal((await api('/auth/register', account)).data.error.code, 'ALREADY_AUTHENTICATED');
      await api('/auth/csrf');
      assert.equal((await api('/auth/logout', {}, 'invalid')).status, 403);
      assert.equal((await api('/auth/logout', {})).status, 200);
      await api('/auth/csrf');
      const created = await api('/auth/register', account);
      assert.equal(created.status, 201);
      users.push(created.data.user);
      assert.equal(
        (await api('/auth/login', { username: account.username, password, portal: 'STUDENT' })).data
          .user.id,
        created.data.user.id,
      );
    }
    for (const role of ['student', 'teacher', 'admin']) {
      assert.equal(requestedLoginPortal('?portal=admin', '#login/' + role), role.toUpperCase());
      assert.equal(requestedLoginPortal('?portal=' + role, ''), role.toUpperCase());
    }
    assert.equal(requestedLoginPortal('?portal=teacher', '#student/settings'), 'STUDENT');
    assert.equal(requestedLoginPortal('?portal=teacher', '#home'), null);
    assert.equal(requestedLoginPortal('?portal=__proto__', '#login/constructor'), null);
    assert.equal(requestedLoginPortal('?portal=invalid', '#login/invalid'), null);
  } finally {
    await new Promise<void>((r) => server.close(() => r()));
    await service.close();
    for (const user of users) await db.user.delete({ where: { id: user.id } });
    await db.$disconnect();
  }
});
