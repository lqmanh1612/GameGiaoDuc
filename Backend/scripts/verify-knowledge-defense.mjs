import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.resolve('.runtime/browsers');
const { chromium } = require(
  process.env.PLAYWRIGHT_MODULE ||
    'C:/Users/gicha/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright',
);
const evidence = path.resolve('../production/qa/evidence/knowledge-defense-prototype');
mkdirSync(evidence, { recursive: true });
const browser = await chromium.launch({ headless: true, args: ['--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const pageErrors = [];
const results = [];
page.on('pageerror', (error) => pageErrors.push(error.message));
page.on('console', (message) => {
  const result = message
    .text()
    .match(/KD_RESULT (\w+) correct=(\d+) answered=(\d+) waves=(\d+) health=(\d+)/);
  if (!result) return;
  results.push({
    outcome: result[1],
    correct: +result[2],
    answered: +result[3],
    waves: +result[4],
    health: +result[5],
  });
});

async function click(x, y) {
  await page.mouse.click(x, y);
  await page.mouse.move(15, 712);
  await page.waitForTimeout(320);
}

const primary = () => click(1030, 624);
const shot = (name) => page.screenshot({ path: path.join(evidence, name + '.png') });

async function waitForButton(x, y, waitMs = 35000) {
  const end = Date.now() + waitMs;
  while (Date.now() < end) {
    const screenshot = await page.screenshot({ clip: { x, y, width: 1, height: 1 } });
    const isIndigo = await page.evaluate(async (base64) => {
      const response = await fetch('data:image/png;base64,' + base64);
      const bmp = await createImageBitmap(await response.blob());
      const canvas = new OffscreenCanvas(1, 1);
      const ctx = canvas.getContext('2d');
      ctx.drawImage(bmp, 0, 0);
      bmp.close();
      const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
      return Math.abs(r - 72) < 5 && Math.abs(g - 66) < 5 && Math.abs(b - 170) < 5;
    }, screenshot.toString('base64'));
    if (isIndigo) return;
    if (results.at(-1)?.outcome === 'lost') break;
    await page.waitForTimeout(600);
  }
  throw new Error('Did not reach expected interaction. Results: ' + JSON.stringify(results));
}

async function answer(index, screenshot) {
  await waitForButton(875, 324, 3000);
  await click(1030, 324 + index * 58);
  if (screenshot) await shot(screenshot);
  await primary();
}

async function wave(screenshot) {
  await primary();
  if (screenshot) {
    await page.waitForTimeout(2200);
    await shot(screenshot);
  }
}

async function waitForResult(count) {
  const end = Date.now() + 48000;
  while (results.length < count && Date.now() < end) await page.waitForTimeout(500);
  assert.equal(results.length, count);
}

try {
  await page.goto('http://localhost:3121/');
  await page.locator('#status').waitFor({ state: 'hidden', timeout: 120000 });
  await waitForButton(875, 620, 20000);
  await shot('01-welcome');
  await primary();
  for (const [index, option] of [1, 0, 2].entries())
    await answer(option, index === 0 && '02-correct');
  await click(177, 382);
  await click(338, 357);
  await shot('03-build');
  await wave('04-wave');
  await waitForButton(875, 324);
  for (const option of [1, 0, 2]) await answer(option);
  await click(1030, 375);
  await click(344, 481);
  await click(177, 382);
  await click(1030, 497);
  await shot('05-upgrade');
  await wave();
  await waitForButton(875, 324);
  for (const option of [1, 0, 2]) await answer(option);
  await click(1030, 294);
  await click(453, 490);
  await click(338, 357);
  await click(1030, 497);
  await wave();
  await waitForResult(1);
  assert.equal(results[0].outcome, 'won');
  assert.equal(results[0].correct, 9);
  assert.equal(results[0].waves, 3);
  await shot('06-win');

  await primary();
  await shot('07-reset');
  await primary();
  await answer(0, '08-wrong');
  await answer(1);
  await answer(0);
  await wave();
  await waitForResult(2);
  assert.deepEqual(results[1], { outcome: 'lost', correct: 0, answered: 3, waves: 0, health: 0 });
  await shot('09-loss');
  assert.deepEqual(pageErrors, []);
  writeFileSync(
    path.join(evidence, 'browser-result.json'),
    JSON.stringify({ passed: true, results, pageErrors }, null, 2),
  );
  console.log('KNOWLEDGE_DEFENSE_BROWSER_PASS');
} catch (error) {
  await shot('browser-failure').catch(() => {});
  throw error;
} finally {
  await browser.close();
}
