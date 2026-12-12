import '../src/config.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { createApp } from '../src/app.js';
test('ADR0014 own profile, role restrictions, password concurrency, all-session revocation and rate limiting', async () => {
  const db = new PrismaClient();
  const service = createApp(db);
  const server = service.app.listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${(server.address() as { port: number }).port}/api/v1`;
  const password = 'Account-test-' + randomUUID(),
    hash = await bcrypt.hash(password, 12);
  const create = (role: string) =>
    db.user.create({
      data: {
        username: 'account-' + randomUUID(),
        displayName: 'Before',
        role,
        passwordHash: hash,
      },
    });
  function client() {
    let cookie = '',
      csrf = '';
    return async (path: string, body?: unknown) => {
      const r = await fetch(base + path, {
        method: body === undefined ? 'GET' : 'POST',
        headers: { Cookie: cookie, 'X-CSRF-Token': csrf, 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const set = r.headers.get('set-cookie');
      if (set) cookie = set.split(';')[0];
      const value = await r.json();
      if (value.csrfToken) csrf = value.csrfToken;
      return { status: r.status, value };
    };
  }
  try {
    const owner = await create('TEACHER'),
      other = await create('TEACHER'),
      student = await create('STUDENT');
    const login = async (user: { username: string }) => {
      const c = client();
      await c('/auth/csrf');
      assert.equal((await c('/auth/login', { username: user.username, password })).status, 200);
      return c;
    };
    assert.equal((await client()('/account')).status, 401);
    const s = await login(student);
    assert.equal((await s('/account')).status, 200);
    const a = await login(owner),
      b = await login(owner);
    assert.equal(
      (await a('/account/profile', { displayName: 'After', role: 'ADMIN' })).status,
      400,
    );
    assert.equal(
      (await a('/account/profile', { displayName: ' After ' })).value.user.displayName,
      'After',
    );
    assert.equal(
      (await db.user.findUniqueOrThrow({ where: { id: other.id } })).displayName,
      'Before',
    );
    const updates = ['One-' + password, 'Two-' + password];
    const responses = await Promise.all(
      [a, b].map((c, i) =>
        c('/account/password', {
          currentPassword: password,
          newPassword: updates[i],
          confirmation: updates[i],
        }),
      ),
    );
    assert.equal(responses.filter((r) => r.status === 200).length, 1);
    assert.ok(
      responses.every((r) => [200, 400, 409, 401].includes(r.status)),
      JSON.stringify(responses.map((r) => ({ status: r.status, code: r.value.error?.code }))),
    );
    assert.equal((await a('/auth/me')).status, 401);
    assert.equal((await b('/auth/me')).status, 401);
    const current = await db.user.findUniqueOrThrow({ where: { id: owner.id } });
    assert.equal(await bcrypt.compare(password, current.passwordHash), false);
    assert.equal(
      await bcrypt.compare(
        updates[responses.findIndex((r) => r.status === 200)],
        current.passwordHash,
      ),
      true,
    );
    assert.equal(current.role, 'TEACHER');
    assert.equal(current.username, owner.username);
    const limited = await login(other);
    for (let i = 0; i < 6; i++)
      assert.equal(
        (
          await limited('/account/password', {
            currentPassword: 'wrong',
            newPassword: updates[0],
            confirmation: updates[0],
          })
        ).status,
        400,
      );
    assert.equal(
      (
        await limited('/account/password', {
          currentPassword: password,
          newPassword: updates[0],
          confirmation: updates[0],
        })
      ).status,
      429,
    );
    assert.equal(
      await bcrypt.compare(
        password,
        (await db.user.findUniqueOrThrow({ where: { id: other.id } })).passwordHash,
      ),
      true,
    );
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await service.close();
    await db.$disconnect();
  }
});
