import '../src/config.js';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { PrismaClient } from '@prisma/client';
process.env.PLAYWRIGHT_BROWSERS_PATH = path.resolve('.runtime/browsers');
const require = createRequire(import.meta.url);
const {
  chromium,
} = require('C:/Users/gicha/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const evidence = path.resolve('../production/qa/evidence/slice-acceptance');
fs.mkdirSync(evidence, { recursive: true });
const local = JSON.parse(fs.readFileSync('.runtime/config.json', 'utf8'));
process.env.PLAYWRIGHT_BROWSERS_PATH = path.resolve('.runtime/browsers');
const db = new PrismaClient();
const browser = await chromium.launch({
  headless: true,
  executablePath: chromium.executablePath(),
  args: ['--enable-unsafe-swiftshader'],
});
const page = await browser.newPage({ viewport: { width: 1366, height: 1000 } });
page.setDefaultTimeout(45000);
const consoleErrors: string[] = [];
page.on('pageerror', (e: Error) => consoleErrors.push(e.message));
let submissionCount = 0,
  finishCount = 0,
  sessionId = '',
  lastItem = '';
const faults: string[] = [];
let faultMode = '';
let signalFault: () => void = () => {};
async function faultNext(mode: string) {
  faultMode = mode;
  return new Promise<void>((r) => (signalFault = r));
}
await page.route('**/api/v1/game-sessions/*/submissions', async (route: any) => {
  submissionCount++;
  const mode = faultMode;
  faultMode = '';
  if (mode === 'before500') {
    faults.push(mode);
    await route.fulfill({
      status: 500,
      contentType: 'application/json',
      body: JSON.stringify({ error: { code: 'QA_TRANSIENT' } }),
    });
    signalFault();
    return;
  }
  if (mode === 'drop-before') {
    faults.push(mode);
    await route.abort('failed');
    signalFault();
    return;
  }
  if (mode === 'drop-after' || mode === 'timeout-after') {
    const upstream = await route.fetch();
    assert.equal(upstream.status(), 200);
    faults.push(mode);
    signalFault();
    if (mode === 'timeout-after') await new Promise((r) => setTimeout(r, 22000));
    await route.abort('failed').catch(() => {});
    return;
  }
  await route.continue();
});
await page.route('**/api/v1/game-sessions/*/finish', async (route: any) => {
  finishCount++;
  const upstream = await route.fetch();
  assert.equal(upstream.status(), 200);
  if (finishCount === 1) {
    faults.push('finish-after500');
    await route.fulfill({
      status: 500,
      contentType: 'application/json',
      body: '{"error":{"code":"QA_RESPONSE_LOST"}}',
    });
  } else await route.fulfill({ response: upstream });
});
async function click(x: number, y: number) {
  const b = await page.locator('canvas').boundingBox();
  assert.ok(b);
  await page.mouse.click(b.x + (x * b.width) / 1280, b.y + (y * b.height) / 720);
}
async function response(pattern: string, action: () => Promise<void>) {
  const pending = page.waitForResponse((r: any) => r.url().includes(pattern) && r.status() === 200);
  await action();
  const data = await (await pending).json();
  await page.waitForTimeout(300);
  return data;
}
try {
  const boot = page.waitForResponse((r: any) => r.url().endsWith('/auth/me'));
  await page.goto('http://localhost:3100/game/qa.html');
  await page.locator('#qa-run').waitFor({ state: 'attached' });
  await page.waitForFunction(
    () => !(document.querySelector('#qa-run') as HTMLButtonElement).disabled,
    { timeout: 90000 },
  );
  await boot;
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(evidence, '01-login.png'), fullPage: true });
  await click(640, 416);
  await page.keyboard.type(local.DEMO_PASSWORD);
  await response('/topics', () => click(640, 565));
  await response('/units', () => click(337, 314));
  await click(620, 260);
  const started = await response('/game-sessions', () => click(640, 495));
  sessionId = started.id;
  assert.ok(sessionId);
  const modes = ['drop-after', 'before500', 'timeout-after', 'drop-before'];
  for (let i = 0; i < 10; i++) {
    const item = await db.sessionItem.findFirstOrThrow({ where: { sessionId, sequence: i + 1 } });
    lastItem = item.id;
    if (i < 4) {
      const fault = faultNext(modes[i]);
      await click(340, 482);
      if (i === 0) await click(340, 482);
      await fault;
      if (modes[i] === 'timeout-after') await page.waitForTimeout(22500);
      else await page.waitForTimeout(700);
      await page.screenshot({ path: path.join(evidence, `error-${modes[i]}.png`), fullPage: true });
      // Retry must reconcile session before deciding whether POST is needed.
      const reconciled = page.waitForResponse(
        (r: any) => r.url().endsWith('/game-sessions/' + sessionId) && r.status() === 200,
      );
      await click(493, 443);
      await reconciled;
      if (modes[i] === 'before500' || modes[i] === 'drop-before')
        await page
          .waitForResponse((r: any) => r.url().endsWith('/submissions') && r.status() === 200)
          .catch(async () => {
            assert.ok(await db.submission.findUnique({ where: { itemId: item.id } }));
          });
      await page.waitForTimeout(300);
    } else await response('/submissions', () => click(340, 482));
    assert.equal(await db.submission.count({ where: { itemId: item.id } }), 1);
    if (i < 9) await response('/current-item', () => click(640, 588));
  }
  await click(640, 588);
  await page.waitForTimeout(1000);
  await page.screenshot({ path: path.join(evidence, 'finish-response-lost.png'), fullPage: true });
  await response('/units', () => click(493, 443));
  await page.waitForTimeout(200);
  const saved = await db.gameSession.findUniqueOrThrow({ where: { id: sessionId } });
  assert.equal(saved.status, 'COMPLETED');
  assert.equal(saved.totalUnits, 10);
  assert.equal(finishCount, 1);
  assert.equal(submissionCount, 12);
  assert.equal(await db.submission.count({ where: { item: { sessionId } } }), 10);
  await page.screenshot({ path: path.join(evidence, '02-result.png'), fullPage: true });
  await response('/units', () => click(820, 582));
  const history = await response('/history', () => click(199, 523));
  assert.ok(history.results.some((r: any) => r.sessionId === sessionId));
  await page.screenshot({ path: path.join(evidence, '03-history.png'), fullPage: true });
  await response('/units', () => click(1148, 140));
  await response('/auth/logout', () => click(199, 589));
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(evidence, '04-logout.png'), fullPage: true });
  assert.equal(consoleErrors.length, 0);
  fs.writeFileSync(
    path.join(evidence, 'webgl-network-recovery.json'),
    JSON.stringify(
      {
        passed: true,
        sessionId,
        faults,
        submissionRequests: submissionCount,
        storedSubmissions: 10,
        finishRequests: finishCount,
        score: saved.totalScore,
        correctUnits: saved.correctUnits,
        totalUnits: saved.totalUnits,
        pageErrors: consoleErrors,
      },
      null,
      2,
    ),
  );
  console.log('WEBGL_NETWORK_RECOVERY_PASS ' + sessionId);
} catch (e) {
  fs.writeFileSync(
    path.join(evidence, 'webgl-network-failure.json'),
    JSON.stringify(
      {
        passed: false,
        error: String(e),
        sessionId,
        lastItem,
        submissionCount,
        finishCount,
        faults,
        pageErrors: consoleErrors,
      },
      null,
      2,
    ),
  );
  await page
    .screenshot({ path: path.join(evidence, 'failure.png'), fullPage: true })
    .catch(() => {});
  throw e;
} finally {
  await browser.close();
  await db.$disconnect();
}
