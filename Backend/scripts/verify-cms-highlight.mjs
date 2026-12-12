import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.resolve('.runtime/browsers');
const { chromium } = createRequire(import.meta.url)(
  'C:/Users/gicha/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright',
);
const browser = await chromium.launch({ headless: true }),
  page = await browser.newPage({ viewport: { width: 1280, height: 900 } }),
  folder = path.resolve('../production/qa/evidence/interaction-highlight');
try {
  await page.goto('http://localhost:3100/cms/#login/teacher');
  const button = page.locator('#cms-login .entry-submit');
  await button.waitFor();
  await page.waitForFunction(() => {
    const b = document.querySelector('#cms-login .entry-submit');
    return b && !b.matches(':disabled');
  });
  await button.hover();
  const hover = await button.evaluate((el) => ({
    color: getComputedStyle(el).outlineColor,
    width: getComputedStyle(el).outlineWidth,
  }));
  assert.equal(hover.color, 'rgb(215, 154, 0)');
  assert.equal(hover.width, '3px');
  await page.screenshot({ path: path.join(folder, 'cms-login-hover.png') });
  await button.evaluate((el) => {
    el.disabled = true;
  });
  await page.mouse.move(1270, 890);
  await button.hover({ force: true });
  const disabled = await button.evaluate((el) => ({
    style: getComputedStyle(el).outlineStyle,
    width: getComputedStyle(el).outlineWidth,
  }));
  assert.ok(disabled.style === 'none' || disabled.width === '0px');
  await button.evaluate((el) => {
    el.disabled = false;
  });
  await page.keyboard.press('Tab');
  await button.focus();
  const focus = await button.evaluate((el) => ({
    visible: el.matches(':focus-visible'),
    width: getComputedStyle(el).outlineWidth,
  }));
  assert.ok(focus.visible);
  assert.equal(focus.width, '3px');
  await page.screenshot({ path: path.join(folder, 'cms-login-keyboard.png') });
  fs.writeFileSync(
    path.join(folder, 'cms-proof.json'),
    JSON.stringify(
      { passed: true, hover, disabled, focus, noLoginOrAccountMutation: true },
      null,
      2,
    ),
  );
  console.log('CMS_INTERACTION_HIGHLIGHT_PASS');
} finally {
  await browser.close();
}
