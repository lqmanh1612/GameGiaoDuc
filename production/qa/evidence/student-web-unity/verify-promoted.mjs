import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
const project = 'C:/GameTTS/GameGiaoDuc';
const root = fs.realpathSync(path.join(project, 'Builds'));
assert.equal(root.toLowerCase().replaceAll('\\', '/'), 'd:/gametts/gamegiaoduc/builds');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
function files(folder) {
  return fs.readdirSync(folder, { withFileTypes: true }).flatMap(e => e.isDirectory() ? files(path.join(folder, e.name)) : [path.join(folder, e.name)]);
}
const rows = [];
for (const [live, stage, route] of [
  ['ReleaseWebGL', 'WebGL', '/game/'],
  ['KnowledgeDefenseWebGL', 'KnowledgeDefense', '/practice/knowledge-defense/'],
  ['MonsterBrawlWebGL', 'MonsterBrawl', '/practice/monster-brawl/']
]) {
  const source = path.join(root, 'StudentUi20261123', stage);
  for (const file of files(source)) {
    const relative = path.relative(source, file);
    const expected = sha(fs.readFileSync(file));
    assert.equal(sha(fs.readFileSync(path.join(root, live, relative))), expected, live + '/' + relative);
    // Verify the served entry/loader and all local payload hashes. No account writes.
    if (relative === 'index.html' || relative.endsWith('.loader.js')) {
      const url = 'http://localhost:3100' + route + (relative === 'index.html' ? '' : relative.replaceAll('\\', '/'));
      const response = await fetch(url);
      assert.equal(response.status, 200, url);
      assert.equal(sha(Buffer.from(await response.arrayBuffer())), expected, 'served ' + url);
    }
    rows.push({ build: live, file: relative, sha256: expected });
  }
}
for (const route of ['/api/v1/auth/csrf', '/cms/', '/practice/']) {
  assert.equal((await fetch('http://localhost:3100' + route)).status, 200, route);
}
fs.writeFileSync(path.join(project, 'production/qa/evidence/student-web-unity/promoted-build-hashes.json'), JSON.stringify({ verifiedAt: new Date().toISOString(), passed: true, files: rows }, null, 2));
console.log('PROMOTED_BUILD_HASHES_AND_ROUTES_PASS');
