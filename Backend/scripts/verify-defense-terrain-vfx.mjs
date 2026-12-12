import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { setTimeout as wait } from 'node:timers/promises';
import { PrismaClient } from '@prisma/client';
import { account, prepare } from './platform-fixture.mjs';
const db = new PrismaClient({ datasourceUrl: process.env.ENTRY_QA_DATABASE_URL });
assert.match(
  new URL(process.env.ENTRY_QA_DATABASE_URL).pathname,
  /^\/gameduc_adr0011_ui_[a-f0-9]{32}$/,
);
const require = createRequire(import.meta.url);
process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.resolve('.runtime/browsers');
const { chromium } = require(
  process.env.PLAYWRIGHT_MODULE ||
    'C:/Users/gicha/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright',
);
const stormOnly = process.env.DEFENSE_STORM_ONLY === '1';
const folder = path.resolve('../production/qa/evidence/defense-terrain-vfx');
fs.mkdirSync(folder, { recursive: true });
const playerRoot = path.resolve('../Builds/DefenseTerrainVfx_20261125');
function playerFiles(dir = playerRoot) {
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap((e) =>
      e.isDirectory() ? playerFiles(path.join(dir, e.name)) : [path.join(dir, e.name)],
    )
    .sort();
}
const players = playerFiles().map((file) => ({
  file:
    'Builds/DefenseTerrainVfx_20261125/' + path.relative(playerRoot, file).replaceAll('\\', '/'),
  sha256: createHash('sha256').update(fs.readFileSync(file)).digest('hex'),
}));
const origin = 'http://localhost:3101',
  browser = await chromium.launch({ headless: true, args: ['--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({
  viewport: { width: 1600, height: 900 },
  recordVideo: { dir: folder + '/video', size: { width: 1600, height: 900 } },
});
const page = await ctx.newPage();
const phases = [],
  errors = [],
  families = new Set();
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => {
  const s = m.text();
  const family = s.match(/KD_VFX_FAMILY (\d)/);
  if (family) families.add(+family[1]);
  if (m.type() === 'error' || /Exception|Missing authored/.test(s)) {
    errors.push(s);
    console.error(s);
  }
  const match = s.match(
    /KD_PHASE (\w+) wave=(\d+) coins=(\d+) health=(\d+) map=(\w+) difficulty=(\w+)/,
  );
  if (match)
    phases.push({
      phase: match[1],
      wave: +match[2],
      coins: +match[3],
      health: +match[4],
      map: match[5],
      difficulty: match[6],
    });
});
function api(request) {
  let csrf = '';
  return async (route, body, status = 200) => {
    if (body !== undefined && !csrf)
      csrf = (await request.get(origin + '/api/v1/auth/csrf').then((r) => r.json())).csrfToken;
    const r =
      body === undefined
        ? await request.get(origin + '/api/v1' + route)
        : await request.post(origin + '/api/v1' + route, {
            data: body,
            headers: { 'X-CSRF-Token': csrf },
          });
    assert.equal(r.status(), status, route);
    const data = await r.json();
    if (data.csrfToken) csrf = data.csrfToken;
    return data;
  };
}
async function phase(name, after = 0, timeout = 60000) {
  const until = Date.now() + timeout;
  while (Date.now() < until) {
    if (errors.length) throw Error(errors[0]);
    const found = phases.slice(after).find((p) => p.phase === name);
    if (found) return found;
    await wait(100);
  }
  throw Error('Expected ' + name + '; last=' + JSON.stringify(phases.slice(-3)));
}
async function click(x, y) {
  const box = await page.locator('#game').boundingBox();
  await page.mouse.click(box.x + (x * box.width) / 1600, box.y + (y * box.height) / 900);
  await wait(180);
}
const shot = (name) =>
  page.screenshot({ path: folder + '/' + (stormOnly ? 'storm-' : '') + name + '.png' });
const data = JSON.parse(
  fs.readFileSync('../Assets/_Game/Resources/KnowledgeDefenseV2.json', 'utf8'),
);
try {
  const teacher = await browser.newContext();
  const fixture = await prepare(api(teacher.request)),
    student = api(ctx.request);
  await account(student, 'STUDENT', 'Học sinh phòng thủ v2');
  await student('/classrooms/join', { code: fixture.joinCode });
  await page.goto(
    origin + '/practice/?classroomId=' + fixture.classroom.id + '&quizSetId=' + fixture.quizSet.id,
  );
  await page.getByRole('button', { name: 'Knowledge Defense', exact: true }).click();
  const initialRequest = page.waitForRequest(
    (r) => r.url().endsWith('/api/v1/practice/runs') && r.method() === 'POST',
  );
  await page.getByRole('button', { name: 'Chơi Knowledge Defense', exact: true }).click();
  assert.equal((await initialRequest).postDataJSON().mode, 'KNOWLEDGE_DEFENSE');
  await page.waitForURL('**/practice/knowledge-defense/?run=*');
  let run = { id: new URL(page.url()).searchParams.get('run') };
  const runIds = [run.id];
  await page.locator('#status').waitFor({ state: 'hidden', timeout: 180000 });
  await phase('Welcome');
  await shot('01-map-difficulty');
  // Every map/difficulty is selected through actual canvas input before starting.
  for (let m = 0; m < 3; m++) {
    const count = phases.length;
    await click(292 + m * 495, 350);
    const state = await phase('Welcome', count);
    assert.equal(state.map, data.maps[m].id);
  }
  for (let d = 0; d < 3; d++) {
    const count = phases.length;
    await click(174 + d * 242, 612);
    const state = await phase('Welcome', count);
    assert.equal(state.difficulty, data.difficulties[d].id);
  }
  await click(416, 612); // standard, crystal map remains selected
  await shot('02-crystal-selected');
  let before = phases.length;
  await click(1351, 740);
  await phase('Quiz', before);
  const keys = await db.practiceItem.findMany({
    where: { runId: run.id },
    orderBy: { index: 'asc' },
  });
  const answerGroup = async (offset, items) => {
    for (let i = offset; i < offset + 3; i++) {
      const key = items[i].answerKey;
      const q = items[i].presentation;
      const option = q.options.findIndex((o) => o.id === key.optionId);
      assert.ok(option >= 0);
      let mark = phases.length;
      await click(1367, 311 + option * 46);
      await phase('Feedback', mark);
      if (i === 0) await shot('03-server-answer-feedback');
      mark = phases.length;
      await click(1367, 790);
      await phase(i % 3 === 2 ? 'Build' : 'Quiz', mark);
    }
  };
  if (stormOnly) {
    await answerGroup(0, keys);
    await click(1464, 334);
    const pad = data.maps[2].pads[0];
    await click(34 + pad.x, 194 + pad.y);
    let mark = phases.length;
    await click(1367, 790);
    await phase('Wave', mark);
    await wait(1300);
    for (let i = 0; i < 8; i++) {
      await shot('12-chain-' + i);
      await wait(60);
    }
    assert.ok(families.has(3), 'Storm projectile did not render');
    assert.equal(await db.practiceAnswer.count({ where: { item: { runId: run.id } } }), 3);
    assert.deepEqual(errors, []);
    for (const e of players)
      assert.equal(
        createHash('sha256')
          .update(fs.readFileSync(path.resolve('..', e.file)))
          .digest('hex'),
        e.sha256,
      );
    await page.locator('#back').click();
    await page.waitForURL('**/practice/?classroomId=*');
    fs.writeFileSync(
      folder + '/storm-result.json',
      JSON.stringify(
        {
          passed: true,
          testedAt: new Date().toISOString(),
          players,
          renderedProjectileFamilies: [...families],
          serverAnswers: 3,
          canvasStormPlacement: true,
          returnToSet: true,
        },
        null,
        2,
      ),
    );
    console.log('STORM_ACTUAL_WEBGL_PASS');
  } else {
    const line = fs
      .readFileSync(folder + '/balance.txt', 'utf8')
      .split(/\r?\n/)
      .find((l) => l.startsWith('crystal/standard '));
    assert.ok(line?.includes('smart=WON'));
    const plan = line.split(' plan=')[1].split(';');
    for (let wave = 1; wave <= 3; wave++) {
      await answerGroup((wave - 1) * 3, keys);
      for (const command of plan.filter((s) => s.startsWith('wave' + wave + ' '))) {
        const parts = command.split(' '),
          pad = +parts[2].replace('pad', ''),
          p = data.maps[2].pads[pad];
        if (parts[1] === 'upgrade') {
          await click(34 + p.x, 194 + p.y);
          await click(1270, 710);
        } else {
          const type = data.towers.findIndex((t) => t.id === parts[1]);
          assert.ok(type >= 0);
          await click(1270 + (type % 2) * 194, 269 + Math.floor(type / 2) * 65);
          await click(34 + p.x, 194 + p.y);
        }
      }
      await shot('04-build-wave-' + wave);
      let mark = phases.length;
      await click(1367, 790);
      await phase('Wave', mark);
      if (wave === 1) {
        await click(1270, 687);
        await wait(350);
        await page.mouse.move(10, 710);
        const pausedImage = await page.screenshot({
          clip: { x: 34, y: 194, width: 1090, height: 570 },
        });
        await wait(700);
        assert.deepEqual(
          await page.screenshot({ clip: { x: 34, y: 194, width: 1090, height: 570 } }),
          pausedImage,
          'Paused battlefield moved',
        );
        await click(1270, 687);
        await click(1465, 687);
      }
      await wait(1300);
      await shot('05-combat-wave-' + wave);
      await phase(wave === 3 ? 'Won' : 'Quiz', mark, 120000);
    }
    await shot('06-win');
    let stored = await db.practiceRun.findUniqueOrThrow({ where: { id: run.id } });
    for (let i = 0; i < 30 && stored.clientOutcome !== 'WON'; i++) {
      await wait(100);
      stored = await db.practiceRun.findUniqueOrThrow({ where: { id: run.id } });
    }
    assert.equal(stored.clientOutcome, 'WON');
    assert.equal(stored.status, 'ANSWERED');
    // A correct-answer learner can still lose by leaving the defense empty.
    const response = page.waitForResponse(
      (r) => r.url().endsWith('/api/v1/practice/runs') && r.request().method() === 'POST',
    );
    before = phases.length;
    await click(1367, 790);
    run = await (await response).json();
    runIds.push(run.id);
    await phase('Welcome', before);
    await click(292, 350);
    await click(658, 612);
    before = phases.length;
    await click(1351, 740);
    await phase('Quiz', before);
    const lossKeys = await db.practiceItem.findMany({
      where: { runId: run.id },
      orderBy: { index: 'asc' },
    });
    await answerGroup(0, lossKeys);
    before = phases.length;
    await click(1367, 790);
    await phase('Wave', before);
    await click(1465, 687);
    await phase('Lost', before, 90000);
    await shot('07-correct-but-no-defense-loss');
    for (let i = 0; i < 30; i++) {
      stored = await db.practiceRun.findUniqueOrThrow({ where: { id: run.id } });
      if (stored.clientOutcome === 'LOST') break;
      await wait(100);
    }
    assert.equal(stored.clientOutcome, 'LOST');
    // Additional affordable relaxed run exercises a defense with all six owl roles.
    const showcaseResponse = page.waitForResponse(
      (r) => r.url().endsWith('/api/v1/practice/runs') && r.request().method() === 'POST',
    );
    before = phases.length;
    await click(1367, 790);
    run = await (await showcaseResponse).json();
    runIds.push(run.id);
    await phase('Welcome', before);
    await click(292, 350);
    await click(174, 612);
    before = phases.length;
    await click(1351, 740);
    await phase('Quiz', before);
    const showcaseKeys = await db.practiceItem.findMany({
      where: { runId: run.id },
      orderBy: { index: 'asc' },
    });
    const showcasePlan = fs
      .readFileSync(folder + '/all-roles-plan.txt', 'utf8')
      .split(' plan=')[1]
      .split(';');
    for (let wave = 1; wave <= 3; wave++) {
      await answerGroup((wave - 1) * 3, showcaseKeys);
      for (const command of showcasePlan.filter((s) => s.startsWith('wave' + wave + ' '))) {
        const parts = command.split(' '),
          pad = +parts[2].replace('pad', ''),
          p = data.maps[0].pads[pad];
        if (parts[1] === 'upgrade') {
          await click(34 + p.x, 194 + p.y);
          await click(1270, 710);
        } else {
          const type = data.towers.findIndex((t) => t.id === parts[1]);
          await click(1270 + (type % 2) * 194, 269 + Math.floor(type / 2) * 65);
          await click(34 + p.x, 194 + p.y);
        }
      }
      await shot('09-six-roles-build-' + wave);
      let mark = phases.length;
      await click(1367, 790);
      await phase('Wave', mark);
      if (wave === 1) await click(1465, 687);
      await wait(1800);
      await shot('10-six-roles-combat-' + wave);
      await phase(wave === 3 ? 'Won' : 'Quiz', mark, 120000);
    }
    await shot('11-six-roles-win');
    for (let i = 0; i < 30; i++) {
      stored = await db.practiceRun.findUniqueOrThrow({ where: { id: run.id } });
      if (stored.clientOutcome === 'WON') break;
      await wait(100);
    }
    assert.equal(stored.clientOutcome, 'WON');
    assert.equal(stored.status, 'ANSWERED');
    const submissions = await db.practiceAnswer.count({
      where: { item: { runId: { in: runIds } } },
    });
    assert.equal(submissions, 21);
    assert.equal(await db.gameSession.count({ where: { userId: stored.studentUserId } }), 0);
    assert.equal(await db.userLevelProgress.count({ where: { userId: stored.studentUserId } }), 0);
    await click(1367, 724);
    await page.waitForURL('**/practice/?classroomId=*');
    const returned = new URL(page.url());
    assert.equal(returned.searchParams.get('classroomId'), fixture.classroom.id);
    assert.equal(returned.searchParams.get('quizSetId'), fixture.quizSet.id);
    await page.getByRole('button', { name: 'Knowledge Defense', exact: true }).waitFor();
    await shot('08-return-to-set');
    for (const e of players)
      assert.equal(
        createHash('sha256')
          .update(fs.readFileSync(path.resolve('..', e.file)))
          .digest('hex'),
        e.sha256,
        'Player changed during test: ' + e.file,
      );
    assert.deepEqual(errors, []);
    fs.writeFileSync(
      folder + '/webgl-result.json',
      JSON.stringify(
        {
          passed: true,
          sixRoleDefenseWin: true,
          renderedProjectileFamilies: [...families].sort(),
          testedAt: new Date().toISOString(),
          players,
          startedFromSetChooser: true,
          canvasControls: true,
          pauseFreezesBattlefield: true,
          threeMapsThreeDifficulties: true,
          smartCrystalStandardWin: true,
          emptyMeadowChallengeLossWithCorrectAnswers: true,
          replayCreatesNewRun: true,
          returnToSameSet: true,
          serverAnswers: submissions,
          officialProgressUntouched: true,
          phases,
        },
        null,
        2,
      ),
    );
    console.log('DEFENSE_V2_REAL_WEBGL_PASS');
  }
} catch (e) {
  await shot('webgl-failure');
  fs.writeFileSync(
    folder + '/webgl-failure.json',
    JSON.stringify(
      { message: e.message, lastPhases: phases.slice(-12), pageErrors: errors },
      null,
      2,
    ),
  );
  throw e;
} finally {
  await ctx.close();
  await browser.close();
  await db.$disconnect();
}
