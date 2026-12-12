import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.resolve('.runtime/browsers');
const { chromium } = require(
  process.env.PLAYWRIGHT_MODULE ||
    'C:/Users/gicha/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright',
);
const evidence = path.resolve('../production/qa/evidence/monster-brawl-prototype');
mkdirSync(evidence, { recursive: true });

const browser = await chromium.launch({ headless: true, args: ['--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const phases = [],
  results = [],
  upgrades = [],
  pageErrors = [];
const inputs = new Set();
page.on('pageerror', (error) => pageErrors.push(error.message));
page.on('console', (message) => {
  const body = message.text();
  const phase = body.match(/MB_PHASE (\w+) time=([\d.,]+) xp=(\d+) correct=(\d+) answered=(\d+)/);
  if (phase)
    phases.push({
      name: phase[1],
      time: +phase[2].replace(',', '.'),
      xp: +phase[3],
      correct: +phase[4],
      answered: +phase[5],
    });
  const result = body.match(
    /MB_RESULT (\w+) correct=(\d+) answered=(\d+) xp=(\d+) seconds=(\d+) health=(\d+)/,
  );
  if (result)
    results.push({
      outcome: result[1],
      correct: +result[2],
      answered: +result[3],
      xp: +result[4],
      seconds: +result[5],
      health: +result[6],
    });
  const upgrade = body.match(/MB_UPGRADE (\d+) rank=(\d+)/);
  if (upgrade) upgrades.push({ type: +upgrade[1], rank: +upgrade[2] });
  const input = body.match(/MB_MOVE (\w+)/);
  if (input) inputs.add(input[1]);
});

const shot = (name) => page.screenshot({ path: path.join(evidence, name + '.png') });
const click = (x, y) => page.mouse.click(x, y);
const primary = () => click(1062, 589);

async function waitFor(check, description, timeout = 20000) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    const result = check();
    if (result) return result;
    await page.waitForTimeout(120);
  }
  throw new Error('Timed out: ' + description + ' ' + JSON.stringify(phases.slice(-4)));
}

function after(index, name) {
  return waitFor(() => phases.slice(index).find((phase) => phase.name === name), name);
}

async function answer(quiz, option, correct, capture) {
  const index = phases.length;
  await click(1062, 309 + 55 * option);
  const feedback = await after(index, 'Feedback');
  assert.equal(feedback.answered, quiz.answered + 1);
  assert.equal(feedback.correct, quiz.correct + Number(correct));
  assert.equal(feedback.time, quiz.time);
  assert.equal(feedback.xp, quiz.xp);
  if (capture) await shot(capture);
  const next = phases.length;
  await primary();
  if (!correct) return after(next, 'Arena');
  await after(next, 'Upgrade');
  const arenaIndex = phases.length;
  await click(1062, 333);
  return after(arenaIndex, 'Arena');
}

try {
  await page.goto('http://localhost:3122/');
  await page.locator('#status').waitFor({ state: 'hidden', timeout: 150000 });
  await after(0, 'Welcome');
  await shot('01-welcome');

  let index = phases.length;
  await primary();
  let quiz = await after(index, 'Quiz');
  await answer(quiz, 1, true, '02-correct');
  await page.keyboard.down('ArrowLeft');
  await page.waitForTimeout(360);
  await page.keyboard.up('ArrowLeft');
  await waitFor(() => inputs.has('keyboard'), 'movement by arrow key', 3500);
  await page.mouse.move(441, 387);
  await page.mouse.down();
  await page.waitForTimeout(550);
  await page.mouse.up();
  await waitFor(() => inputs.has('pointer'), 'movement by held pointer', 3500);
  await page.waitForTimeout(1250);
  await shot('03-arena');

  for (const [question, option] of [
    [1, 0],
    [2, 2],
  ]) {
    quiz = await waitFor(
      () => phases.find((phase) => phase.name === 'Quiz' && phase.answered === question),
      'XP gate',
    );
    assert.ok(quiz.xp >= (question === 1 ? 2 : 5));
    await page.waitForTimeout(1100);
    if (question === 1) await shot('04-xp-question');
    await answer(quiz, option, true);
  }

  const won = await waitFor(() => results[0], 'win', 65000);
  assert.equal(won.outcome, 'won');
  assert.equal(won.correct, 3);
  assert.equal(won.answered, 3);
  assert.ok(won.seconds >= 40 && won.health > 0);
  assert.deepEqual(
    upgrades,
    [1, 2, 3].map((rank) => ({ type: 0, rank })),
  );
  await shot('05-win');

  index = phases.length;
  await primary();
  const welcome = await after(index, 'Welcome');
  assert.deepEqual(welcome, { name: 'Welcome', time: 0, xp: 0, correct: 0, answered: 0 });
  index = phases.length;
  await primary();
  await after(index, 'Quiz');
  for (const [question, option] of [0, 1, 0].entries()) {
    quiz = await waitFor(
      () =>
        phases.slice(index).find((phase) => phase.name === 'Quiz' && phase.answered === question),
      'retry question',
    );
    await answer(quiz, option, false, question === 0 && '06-wrong');
  }

  const lost = await waitFor(() => results[1], 'loss', 45000);
  assert.equal(lost.outcome, 'lost');
  assert.equal(lost.correct, 0);
  assert.equal(lost.health, 0);
  assert.equal(upgrades.length, 3);
  await shot('07-loss');
  assert.deepEqual(pageErrors, []);
  writeFileSync(
    path.join(evidence, 'browser-result.json'),
    JSON.stringify(
      {
        passed: true,
        results,
        inputs: [...inputs],
        upgrades,
        phases,
        pageErrors,
      },
      null,
      2,
    ),
  );
  console.log('MONSTER_BRAWL_BROWSER_PASS');
} catch (error) {
  await shot('browser-failure').catch(() => {});
  throw error;
} finally {
  await browser.close();
}
