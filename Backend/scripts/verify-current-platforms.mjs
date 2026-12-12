import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createRequire } from 'node:module';
import { setTimeout as wait } from 'node:timers/promises';
import { account, prepare } from './platform-fixture.mjs';
const require = createRequire(import.meta.url);
process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.resolve('.runtime/browsers');
const { chromium } = require(
  process.env.PLAYWRIGHT_MODULE ||
    'C:/Users/gicha/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright',
);
const origin = 'http://localhost:3101',
  folder = path.resolve('../production/qa/evidence/practice-history/platforms');
fs.mkdirSync(folder, { recursive: true });
const attemptFolder = path.join(folder, String(Date.now()));
fs.mkdirSync(attemptFolder, { recursive: true });
let activePage = null,
  activeLogs = [];
const browser = await chromium.launch({ headless: true, args: ['--enable-unsafe-swiftshader'] });
function api(request) {
  let token = '';
  return async (route, body, status = 200) => {
    if (body !== undefined && !token)
      token = (await request.get(origin + '/api/v1/auth/csrf').then((r) => r.json())).csrfToken;
    const response =
      body === undefined
        ? await request.get(origin + '/api/v1' + route)
        : await request.post(origin + '/api/v1' + route, {
            headers: { 'X-CSRF-Token': token },
            data: body,
          });
    const value = await response.json();
    assert.equal(response.status(), status, route + ' ' + JSON.stringify(value.error || ''));
    if (value.csrfToken) token = value.csrfToken;
    return value;
  };
}
try {
  const teacherContext = await browser.newContext(),
    teacher = api(teacherContext.request),
    fixture = await prepare(teacher);
  const content = await teacher('/cms/content'),
    set = content.quizSets.find((row) => row.id === fixture.quizSet.id);
  const unit = await teacher('/cms/units', {
    topicId: fixture.topicId,
    title: 'QA ba chế độ',
    sortOrder: 1,
  });
  await teacher('/cms/units/' + unit.id + '/publish', {});
  const modes = ['CLASSIC_QUIZ', 'TRUE_FALSE', 'MATCHING_PAIRS'],
    levels = [];
  for (const [index, gameMode] of modes.entries()) {
    const level = await teacher('/cms/levels', {
      unitId: unit.id,
      title: gameMode,
      description: 'Current platform validation',
      sortOrder: index + 1,
      gameMode,
      quizSetRevisionId: set.publishedRevision.id,
    });
    await teacher('/cms/levels/' + level.id + '/publish', { version: 1 });
    levels.push(level.id);
  }
  const matchingAnswers = Array.from({ length: 5 }, (_, i) =>
    ['Một', 'Hai', 'Ba'].map((leftText, j) => ({
      boardText: 'Nối chữ với số ' + (i + 1),
      leftText,
      rightText: String(j + 1),
    })),
  ).flat();
  const results = { windows: [], webgl: [] };
  let sharedCredentials = null;
  const selectedPlatforms = process.argv.includes('--webgl-only')
    ? ['webgl']
    : ['windows', 'webgl'];
  for (const platform of selectedPlatforms) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } }),
      request = api(context.request);
    const credentials =
      sharedCredentials || (await account(request, 'STUDENT', 'Học sinh đa nền tảng'));
    if (sharedCredentials) {
      await request('/auth/csrf');
      await request('/auth/login', credentials);
      const prior = await request('/history');
      for (const result of results.windows)
        assert.ok(
          prior.results.some(
            (row) => row.sessionId === result.sessionId && row.score === result.score,
          ),
        );
    }
    sharedCredentials = credentials;
    const page = await context.newPage(),
      logs = [];
    activePage = page;
    activeLogs = logs;
    page.on('console', (msg) => logs.push(msg.text()));
    page.on('pageerror', (e) => logs.push('PAGE_ERROR ' + e.message));
    let pageLogins = 0;
    page.on('request', (r) => {
      if (r.url().endsWith('/auth/login') && r.method() === 'POST') pageLogins++;
    });
    if (platform === 'webgl') {
      console.log(
        results.windows.length === 3
          ? 'WINDOWS_3MODE_VERIFIED_WAITING_FOR_CURRENT_WEBGL'
          : 'VERIFYING_CURRENT_WEBGL',
      );
      const buildLog = path.resolve('../production/qa/evidence/practice-history/unity-build.log'),
        until = Date.now() + 30 * 60_000;
      while (
        !fs.existsSync(buildLog) ||
        !fs.readFileSync(buildLog, 'utf8').includes('LP_BUILD WebGL Succeeded')
      ) {
        assert.ok(Date.now() < until, 'Current WebGL build timeout');
        await wait(1000);
      }

      await page.goto(origin + '/game/');
      await page.waitForFunction(() => typeof game !== 'undefined' && game, null, {
        timeout: 180000,
      });
      await page.waitForTimeout(2000);
    }
    for (const [index, levelId] of levels.entries()) {
      const input = {
        DEMO_USERNAME: credentials.username,
        DEMO_PASSWORD: credentials.password,
        classCode: fixture.joinCode,
        topicId: fixture.topicId,
        levelId,
        matchingAnswers,
        apiRoot: origin + '/api/v1',
      };
      let result;
      if (platform === 'windows') {
        assert.equal(process.platform, 'win32');
        const dir = path.join(attemptFolder, 'windows-' + index);
        fs.mkdirSync(dir, { recursive: true });
        const inputPath = path.resolve('.runtime/current-platform-windows-' + index + '.json');
        fs.writeFileSync(inputPath, JSON.stringify(input));
        const exe = path.resolve('../Builds/LearningPathWindows/GameGiaoDuc.exe');
        assert.ok(fs.existsSync(exe));
        const log = path.join(dir, 'player.log');
        // Visible window was explicitly authorized by the user for Windows visual QA.
        const player = spawn(
          exe,
          [
            '-screen-fullscreen',
            '0',
            '-screen-width',
            '1280',
            '-screen-height',
            '720',
            '--path-smoke-credentials',
            inputPath,
            '--path-evidence',
            dir,
            '-logFile',
            log,
          ],
          { cwd: path.resolve('..'), stdio: 'ignore', windowsHide: false },
        );
        try {
          let ready = false;
          for (let i = 0; i < 180; i++) {
            if (fs.existsSync(log)) {
              const text = fs.readFileSync(log, 'utf8');
              assert.ok(
                !text.includes('LP_SMOKE_ERROR') && !text.includes('LP_SMOKE_CLASS_ERROR'),
                platform + ' smoke failed',
              );
              if (
                text.includes('LP_CLASS_RELOGIN_PASS') &&
                fs.existsSync(path.join(dir, 'windows-result.json'))
              ) {
                ready = true;
                break;
              }
            }
            assert.equal(player.exitCode, null, 'Windows player exited before verification');
            await wait(500);
          }
          assert.ok(ready, 'Windows verification timeout');
          result = JSON.parse(fs.readFileSync(path.join(dir, 'windows-result.json'), 'utf8'));
          await wait(500);
        } finally {
          if (player.exitCode === null) {
            player.kill();
            await Promise.race([once(player, 'exit'), wait(5000)]);
          }
        }
      } else {
        const start = logs.length,
          loginBefore = pageLogins;
        let networkResult = null,
          reloginObserved = false;
        const observe = async (response) => {
          try {
            const url = response.url();
            if (
              url.endsWith('/finish') &&
              response.request().method() === 'POST' &&
              response.status() === 200
            ) {
              const data = await response.json();
              if (data.levelId === levelId) networkResult = data;
            }
            if (networkResult && url.endsWith('/classrooms') && response.status() === 200) {
              const data = await response.json();
              if (data.classrooms?.some((row) => row.id === fixture.classroom.id))
                reloginObserved = true;
            }
          } catch {}
        };
        page.on('response', observe);
        for (let attempt = 0; attempt < 20 && pageLogins === loginBefore; attempt++) {
          await page.evaluate(
            (input) => game.SendMessage('LearningPath', 'SmokeLogin', JSON.stringify(input)),
            input,
          );
          await wait(1000);
        }
        assert.ok(
          pageLogins > loginBefore,
          'WebGL smoke did not start (controller busy or missing hook)',
        );
        let ready = false;
        for (let i = 0; i < 360; i++) {
          const recent = logs.slice(start);
          assert.ok(
            !recent.some(
              (line) => line.includes('LP_SMOKE_ERROR') || line.includes('LP_SMOKE_CLASS_ERROR'),
            ),
            'WebGL smoke failed',
          );
          const proof = recent.find((line) => line.includes('LP_SMOKE_RESULT '));
          const returned = recent.some((line) => line.includes('LP_CLASS_RELOGIN_PASS'));
          if ((networkResult && reloginObserved) || (proof && returned)) {
            result = networkResult || JSON.parse(proof.match(/LP_SMOKE_RESULT (\{[^\r\n]*\})/)[1]);
            ready = true;
            break;
          }
          await wait(500);
        }
        page.off('response', observe);
        assert.ok(ready, 'WebGL finish/relogin verification timeout');
        await page.screenshot({
          path: path.join(attemptFolder, 'webgl-' + modes[index] + '.png'),
          fullPage: true,
        });
      }
      assert.equal(result.levelId, levelId);
      assert.equal(result.stars, 3);
      assert.equal(result.accuracy, 100);
      assert.equal(result.correctUnits, index === 2 ? 15 : 10);
      const history = await request('/history'),
        progress = await request('/me/progress?classroomId=' + fixture.classroom.id);
      assert.ok(
        history.results.some(
          (row) => row.sessionId === result.sessionId && row.score === result.score,
        ),
      );
      assert.ok(
        progress.levels.some((row) => row.id === levelId && row.completed && row.bestStars === 3),
      );
      results[platform].push({ ...result, mode: modes[index] });
    }
    fs.writeFileSync(
      path.join(attemptFolder, platform + '-results.json'),
      JSON.stringify(results[platform], null, 2),
    );
    await context.close();
    activePage = null;
  }
  const report = await teacher('/classrooms/' + fixture.classroom.id);
  assert.equal(report.memberCount, 1);
  assert.equal(report.report.completedAttempts, selectedPlatforms.length * 3);
  fs.writeFileSync(
    path.join(folder, 'result.json'),
    JSON.stringify(
      {
        passed: true,
        evidenceRun: path.basename(attemptFolder),
        results,
        sameAccountAcrossPlatforms: selectedPlatforms.length === 2,
        members: 1,
        officialCompletedAttempts: selectedPlatforms.length * 3,
        platforms: selectedPlatforms,
        source:
          'Fresh selected player builds; actual UnityWebRequest dev QA hook, server history/progress cross-check',
      },
      null,
      2,
    ),
  );
  console.log('CURRENT_' + selectedPlatforms.join('_').toUpperCase() + '_3MODE_PASS');
} catch (error) {
  fs.writeFileSync(path.join(attemptFolder, 'browser-console.log'), activeLogs.join('\n'));
  if (activePage)
    await activePage
      .screenshot({ path: path.join(attemptFolder, 'failure.png'), fullPage: true })
      .catch(() => {});
  throw error;
} finally {
  await browser.close();
}
