import '../src/config.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { PrismaClient } from '@prisma/client';
import { createApp } from '../src/app.js';
import { config } from '../src/config.js';
test('ADR0016 production cookie requires approved loopback TLS proxy and keeps CSRF/Origin checks', async () => {
  const previous = {
    production: config.production,
    origin: config.origin,
    trustProxyLoopback: config.trustProxyLoopback,
  };
  const db = new PrismaClient();
  const proofs = [];
  try {
    config.production = true;
    config.origin = 'https://quiz.example.com';
    for (const trusted of [false, true]) {
      config.trustProxyLoopback = trusted;
      const service = createApp(db),
        server = service.app.listen(0, '127.0.0.1');
      await new Promise<void>((resolve) => server.once('listening', resolve));
      try {
        const root = `http://127.0.0.1:${(server.address() as { port: number }).port}/api/v1`;
        const r = await fetch(root + '/auth/csrf', { headers: { 'X-Forwarded-Proto': 'https' } }),
          body = await r.json(),
          cookie = r.headers.get('set-cookie');
        if (!trusted) {
          assert.equal(cookie, null);
          continue;
        }
        assert.ok(cookie);
        assert.ok(cookie.includes('Secure'));
        assert.ok(cookie.includes('HttpOnly'));
        assert.ok(cookie.includes('SameSite=Strict'));
        const headers = {
          Cookie: cookie.split(';')[0],
          'Content-Type': 'application/json',
          'X-Forwarded-Proto': 'https',
          'X-CSRF-Token': body.csrfToken,
        };
        assert.equal(
          (
            await fetch(root + '/auth/login', {
              method: 'POST',
              headers: { ...headers, Origin: 'https://evil.example.com' },
              body: JSON.stringify({ username: 'not-valid', password: 'not-valid' }),
            })
          ).status,
          403,
        );
        assert.equal(
          (
            await fetch(root + '/auth/login', {
              method: 'POST',
              headers: { ...headers, Origin: config.origin, 'X-CSRF-Token': '' },
              body: JSON.stringify({ username: 'not-valid', password: 'not-valid' }),
            })
          ).status,
          403,
        );
        assert.equal((await fetch(root + '/health')).status, 200);
        proofs.push(true);
      } finally {
        await new Promise<void>((resolve) => server.close(() => resolve()));
        await service.close();
      }
    }
    assert.equal(proofs.length, 1);
  } finally {
    Object.assign(config, previous);
    await db.$disconnect();
  }
});
