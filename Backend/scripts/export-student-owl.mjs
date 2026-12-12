import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
process.env.PLAYWRIGHT_BROWSERS_PATH = path.resolve('.runtime/browsers');
const require = createRequire(import.meta.url);
const {
  chromium,
} = require('C:/Users/gicha/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
process.env.PLAYWRIGHT_BROWSERS_PATH = path.resolve('.runtime/browsers');
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 560, height: 490 }, deviceScaleFactor: 1 });
const svg = fs.readFileSync('../CMS/entry-owl.svg', 'utf8');
await page.setContent(
  '<style>html,body{margin:0;background:transparent}svg{display:block;width:560px;height:490px}</style>' +
    svg,
);
await page.screenshot({ path: '../Assets/_Game/UI/StudentOwl.png', omitBackground: true });
await browser.close();
console.log('Exported unchanged project-owned web SVG to Unity PNG.');
