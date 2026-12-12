import '../src/config.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { createApp } from '../src/app.js';

test('real HTTP recovery: before-write 500, lost create response, submission timeout, lost finish response', async () => {
  const db = new PrismaClient();
  const service = createApp(db);
  const api = service.app.listen(0, '127.0.0.1');
  await new Promise<void>((r) => api.once('listening', r));
  const upstream = `http://127.0.0.1:${(api.address() as any).port}`;
  let fault = '',
    cookie = '',
    csrf = '';
  const proxy = http.createServer(async (req, res) => {
    const mode = fault;
    fault = '';
    if (mode === 'before500') {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: { code: 'QA_TEMPORARY' } }));
      return;
    }
    const chunks: Buffer[] = [];
    for await (const chunk of req) chunks.push(Buffer.from(chunk));
    try {
      const headers: Record<string, string> = {};
      for (const [k, v] of Object.entries(req.headers))
        if (typeof v === 'string' && !['host', 'connection', 'content-length'].includes(k))
          headers[k] = v;
      const reply = await fetch(upstream + req.url, {
        method: req.method,
        headers,
        body: req.method === 'GET' ? undefined : Buffer.concat(chunks),
      });
      const bytes = Buffer.from(await reply.arrayBuffer());
      if (mode === 'drop') {
        res.destroy();
        return;
      }
      if (mode === 'timeout') return; // Client abort must recover a write already committed upstream.
      if (mode === 'after500') {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: { code: 'QA_RESPONSE_LOST' } }));
        return;
      }
      res.statusCode = reply.status;
      res.setHeader('Content-Type', 'application/json');
      const set = reply.headers.get('set-cookie');
      if (set) res.setHeader('Set-Cookie', set);
      res.end(bytes);
    } catch {
      if (!res.destroyed) {
        res.statusCode = 502;
        res.end('{}');
      }
    }
  });
  proxy.listen(0, '127.0.0.1');
  await new Promise<void>((r) => proxy.once('listening', r));
  const base = `http://127.0.0.1:${(proxy.address() as any).port}/api/v1`;
  const username = 'recovery-' + randomUUID(),
    password = randomUUID();
  const user = await db.user.create({
    data: { username, displayName: 'Recovery QA', passwordHash: await bcrypt.hash(password, 4) },
  });
  async function request(path: string, body?: unknown, signal?: AbortSignal) {
    const response = await fetch(base + path, {
      method: body === undefined ? 'GET' : 'POST',
      headers: { Cookie: cookie, 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
    const set = response.headers.get('set-cookie');
    if (set) cookie = set.split(';')[0];
    return { status: response.status, body: (await response.json()) as any };
  }
  try {
    csrf = (await request('/auth/csrf')).body.csrfToken;
    const login = await request('/auth/login', { username, password });
    assert.equal(login.status, 200);
    csrf = login.body.csrfToken;
    const create = { levelId: '21000000-0000-4000-8000-000000000001', requestId: randomUUID() };
    fault = 'before500';
    assert.equal((await request('/game-sessions', create)).status, 500);
    assert.equal(await db.gameSession.count({ where: { userId: user.id } }), 0);
    fault = 'drop';
    await assert.rejects(() => request('/game-sessions', create));
    const started = await request('/game-sessions', create);
    assert.equal(started.status, 200);
    const id = started.body.id;
    assert.equal(await db.gameSession.count({ where: { userId: user.id } }), 1);
    const item = (await request(`/game-sessions/${id}/current-item`)).body;
    const answer = { itemId: item.id, selectedOptionId: item.options[0].id };
    fault = 'timeout';
    await assert.rejects(() =>
      request(`/game-sessions/${id}/submissions`, answer, AbortSignal.timeout(300)),
    );
    const state = (await request(`/game-sessions/${id}`)).body;
    assert.equal(state.lastItemId, item.id);
    assert.ok(state.feedback);
    assert.equal(await db.submission.count({ where: { itemId: item.id } }), 1);
    const replay = await request(`/game-sessions/${id}/submissions`, answer);
    assert.deepEqual(replay.body, state.feedback);
    assert.equal(await db.submission.count({ where: { itemId: item.id } }), 1);
    for (let i = 1; i < 10; i++) {
      const q = (await request(`/game-sessions/${id}/current-item`)).body;
      assert.equal(
        (
          await request(`/game-sessions/${id}/submissions`, {
            itemId: q.id,
            selectedOptionId: q.options[0].id,
          })
        ).status,
        200,
      );
    }
    fault = 'after500';
    assert.equal((await request(`/game-sessions/${id}/finish`, {})).status, 500);
    const completed = (await request(`/game-sessions/${id}`)).body;
    assert.equal(completed.status, 'COMPLETED');
    const finished = await request(`/game-sessions/${id}/finish`, {});
    assert.equal(finished.body.score, completed.score);
    assert.equal(await db.submission.count({ where: { item: { sessionId: id } } }), 10);
    assert.equal(
      await db.userLevelProgress.count({ where: { userId: user.id, levelId: create.levelId } }),
      1,
    );
  } finally {
    proxy.closeAllConnections();
    await new Promise<void>((r) => proxy.close(() => r()));
    await new Promise<void>((r) => api.close(() => r()));
    await service.close();
    await db.submission.deleteMany({ where: { item: { session: { userId: user.id } } } });
    await db.sessionItem.deleteMany({ where: { session: { userId: user.id } } });
    await db.gameSession.deleteMany({ where: { userId: user.id } });
    await db.userLevelProgress.deleteMany({ where: { userId: user.id } });
    await db.userModeBest.deleteMany({ where: { userId: user.id } });
    await db.user.delete({ where: { id: user.id } });
    await db.$disconnect();
  }
});
