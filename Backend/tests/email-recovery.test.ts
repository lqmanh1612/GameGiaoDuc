import '../src/config.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID, createHash } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { createApp } from '../src/app.js';
import type { EmailMessage } from '../src/email-recovery.js';
test('ADR0017 verified email, one-use reset, expiry, concurrency, revocation, generic request and mail failure', async () => {
  const db = new PrismaClient(),
    mail: EmailMessage[] = [];
  let fail = false;
  const service = createApp(db, {
      sendEmail: async (message) => {
        if (fail) throw new Error('PRIVATE_SMTP_ERROR');
        mail.push(message);
      },
    }),
    server = service.app.listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const base = 'http://127.0.0.1:' + (server.address() as any).port + '/api/v1',
    password = 'Recover-' + randomUUID(),
    newPassword = 'New-' + password;
  const users: string[] = [];
  const token = () => mail.at(-1)!.text.match(/#email\/(?:verify|reset)\/([a-f0-9]{64})/)![1];
  function client() {
    let cookie = '',
      csrf = '';
    return async (route: string, body?: unknown, withCsrf = true) => {
      const response = await fetch(base + route, {
        method: body === undefined ? 'GET' : 'POST',
        headers: {
          Cookie: cookie,
          'X-CSRF-Token': withCsrf ? csrf : '',
          'Content-Type': 'application/json',
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const set = response.headers.get('set-cookie');
      if (set) cookie = set.split(';')[0];
      const value = await response.json();
      if (value.csrfToken) csrf = value.csrfToken;
      return { status: response.status, value };
    };
  }
  async function login(username: string, pw = password) {
    const c = client();
    await c('/auth/csrf');
    assert.equal((await c('/auth/login', { username, password: pw })).status, 200);
    return c;
  }
  try {
    const username = 'recovery-' + randomUUID(),
      email = 'qa-' + randomUUID() + '@example.test',
      user = await db.user.create({
        data: {
          username,
          displayName: 'Recovery QA',
          role: 'STUDENT',
          passwordHash: await bcrypt.hash(password, 12),
        },
      });
    users.push(user.id);
    const a = await login(username),
      b = await login(username),
      anon = client();
    await anon('/auth/csrf');
    assert.equal(
      (await a('/account/email', { email, currentPassword: password }, false)).status,
      403,
    );
    assert.equal((await a('/account/email', { email, currentPassword: 'bad' })).status, 400);
    assert.equal(
      (await a('/account/email', { email: email.toUpperCase(), currentPassword: password })).status,
      200,
    );
    const verifyToken = token(),
      stored = await db.emailToken.findFirstOrThrow({ where: { userId: user.id } });
    assert.equal(stored.tokenHash, createHash('sha256').update(verifyToken).digest('hex'));
    assert.notEqual(stored.tokenHash, verifyToken);
    assert.equal((await db.user.findUniqueOrThrow({ where: { id: user.id } })).verifiedEmail, null);
    const redeemed = await Promise.all([
      anon('/auth/email/verify', { token: verifyToken }),
      anon('/auth/email/verify', { token: verifyToken }),
    ]);
    assert.equal(redeemed.filter((r) => r.status === 200).length, 1);
    assert.equal(redeemed.filter((r) => r.status === 400).length, 1);
    assert.equal((await a('/auth/me')).status, 401);
    assert.equal((await b('/auth/me')).status, 401);
    assert.equal(
      (await db.user.findUniqueOrThrow({ where: { id: user.id } })).verifiedEmail,
      email,
    );
    const active = await login(username);
    const unknown = await anon('/auth/password-reset/request', {
      identifier: 'missing-' + randomUUID(),
    });
    const known = await anon('/auth/password-reset/request', { identifier: email });
    assert.deepEqual(known, unknown);
    const resetToken = token();
    assert.equal(
      (
        await anon(
          '/auth/password-reset/complete',
          { token: resetToken, newPassword, confirmation: newPassword },
          false,
        )
      ).status,
      403,
    );
    const resetResults = await Promise.all([
      anon('/auth/password-reset/complete', {
        token: resetToken,
        newPassword,
        confirmation: newPassword,
      }),
      anon('/auth/password-reset/complete', {
        token: resetToken,
        newPassword,
        confirmation: newPassword,
      }),
    ]);
    assert.equal(resetResults.filter((r) => r.status === 200).length, 1);
    assert.equal(resetResults.filter((r) => r.status === 400).length, 1);
    assert.equal((await active('/auth/me')).status, 401);
    const old = client();
    await old('/auth/csrf');
    assert.equal((await old('/auth/login', { username, password })).status, 401);
    const fresh = await login(username, newPassword);
    assert.equal((await fresh('/account')).status, 200);
    // Expired and wrong-purpose tokens never change credentials.
    const expired = randomUUID().replaceAll('-', '').repeat(2);
    await db.emailToken.create({
      data: {
        userId: user.id,
        purpose: 'RESET_PASSWORD',
        tokenHash: createHash('sha256').update(expired).digest('hex'),
        targetEmail: email,
        expiresAt: new Date(0),
      },
    });
    assert.equal(
      (
        await anon('/auth/password-reset/complete', {
          token: expired,
          newPassword: password,
          confirmation: password,
        })
      ).status,
      400,
    );
    // New account requests on a fresh app exercise send failure without exhausting prior IP limits.
    await db.emailToken.updateMany({
      where: { userId: user.id },
      data: { createdAt: new Date(0) },
    });
    fail = true;
    const failure = await anon('/auth/password-reset/request', { identifier: username });
    assert.deepEqual(failure, unknown);
    // Delivery failure is processed in the background; the generic response is not
    // a completion signal. Observe the persisted revocation even with cloud latency.
    let failed = await db.emailToken.findFirstOrThrow({
      where: { userId: user.id, purpose: 'RESET_PASSWORD' },
      orderBy: { createdAt: 'desc' },
    });
    const revokeDeadline = Date.now() + 10000;
    while (!failed.revokedAt && Date.now() < revokeDeadline) {
      await new Promise((resolve) => setTimeout(resolve, 100));
      failed = await db.emailToken.findUniqueOrThrow({ where: { id: failed.id } });
    }
    assert.ok(failed.revokedAt);
    const profile = await db.user.findUniqueOrThrow({ where: { id: user.id } });
    assert.equal(await bcrypt.compare(newPassword, profile.passwordHash), true);
    assert.equal(profile.role, 'STUDENT');
    assert.equal(await db.gameSession.count({ where: { userId: user.id } }), 0);
    assert.equal(
      (await anon('/auth/password-reset/request', { identifier: username })).status,
      429,
    );
    // Email uniqueness and security changes are verified via the real APIs.
    const extra = await db.user.create({
      data: {
        username: 'extra-' + randomUUID(),
        displayName: 'Extra',
        role: 'TEACHER',
        passwordHash: await bcrypt.hash(password, 12),
      },
    });
    users.push(extra.id);
    const raw = randomUUID().replaceAll('-', '').repeat(2);
    const duplicateEmail = await db.emailToken.create({
      data: {
        userId: extra.id,
        purpose: 'VERIFY_EMAIL',
        tokenHash: createHash('sha256').update(raw).digest('hex'),
        targetEmail: email,
        expiresAt: new Date(Date.now() + 60000),
      },
    });
    assert.equal((await anon('/auth/email/verify', { token: raw })).status, 400);
    assert.equal(
      (await db.user.findUniqueOrThrow({ where: { id: extra.id } })).verifiedEmail,
      null,
    );
    await db.emailToken.update({
      where: { id: duplicateEmail.id },
      data: { expiresAt: new Date(0) },
    });
    assert.equal((await anon('/auth/email/verify', { token: raw })).status, 400);
    const live = await db.emailToken.create({
      data: {
        userId: user.id,
        purpose: 'RESET_PASSWORD',
        tokenHash: randomUUID(),
        targetEmail: email,
        expiresAt: new Date(Date.now() + 60000),
      },
    });
    assert.equal(
      (
        await fresh('/account/password', {
          currentPassword: newPassword,
          newPassword: password,
          confirmation: password,
        })
      ).status,
      200,
    );
    assert.ok((await db.emailToken.findUniqueOrThrow({ where: { id: live.id } })).revokedAt);
    const admin = await db.user.create({
      data: {
        username: 'admin-' + randomUUID(),
        displayName: 'Admin',
        role: 'ADMIN',
        passwordHash: await bcrypt.hash(password, 12),
      },
    });
    users.push(admin.id);
    const adminApi = await login(admin.username);
    await adminApi('/admin/users/' + extra.id, {
      role: 'STUDENT',
      isActive: false,
      expectedRole: 'TEACHER',
      expectedActive: true,
    });
    assert.ok(
      (await db.emailToken.findUniqueOrThrow({ where: { id: duplicateEmail.id } })).revokedAt,
    );
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await service.close();
    await db.emailToken.deleteMany({ where: { userId: { in: users } } });
    await db.authSession.deleteMany({
      where: { OR: users.map((id) => ({ sess: { path: ['userId'], equals: id } })) },
    });
    await db.user.deleteMany({ where: { id: { in: users } } });
    await db.$disconnect();
  }
});
