import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
const stage = path.resolve('../Builds/DirectCurriculum20261123/WebGL');
const live = path.resolve('../Builds/ReleaseWebGL');
const sha = (buffer) => createHash('sha256').update(buffer).digest('hex');
const files = ['index.html', ...fs.readdirSync(path.join(stage, 'Build')).map((f) => 'Build/' + f)];
const hashes = [];
for (const file of files) {
  const staged = sha(fs.readFileSync(path.join(stage, file)));
  assert.equal(sha(fs.readFileSync(path.join(live, file))), staged, 'Live file mismatch: ' + file);
  const response = await fetch('http://localhost:3100/game/' + file);
  assert.equal(response.status, 200, file);
  assert.equal(
    sha(Buffer.from(await response.arrayBuffer())),
    staged,
    'HTTP payload mismatch: ' + file,
  );
  hashes.push({ file, sha256: staged });
}
for (const route of ['/cms/', '/practice/', '/api/v1/auth/csrf'])
  assert.equal((await fetch('http://localhost:3100' + route)).status, 200, route);
for (const name of ['app.js', 'app.css']) {
  const file = path.resolve('../CMS/dist/' + name),
    response = await fetch('http://localhost:3100/cms/' + name);
  assert.equal(response.status, 200);
  const digest = sha(fs.readFileSync(file));
  assert.equal(sha(Buffer.from(await response.arrayBuffer())), digest);
  hashes.push({ file: 'cms/' + name, sha256: digest });
}
fs.writeFileSync(
  path.resolve('../production/qa/evidence/direct-curriculum/delivery.json'),
  JSON.stringify(
    {
      passed: true,
      observedAt: new Date().toISOString(),
      origin: 'http://localhost:3100',
      files: hashes,
      cmsPracticeApiReachable: true,
    },
    null,
    2,
  ),
);
console.log('DIRECT_DELIVERY_HASHES_PASS');
