import test from 'node:test';
import assert from 'node:assert/strict';
import { scoreUnits, sliceRules, starsFor } from '../src/rules.js';
test('server formula: time floor, clamping, combo cap, wrong reset', () => {
  assert.equal(scoreUnits(1, 1, 0, 15000, sliceRules).score, 150);
  assert.equal(scoreUnits(1, 1, 2, 7499, sliceRules).score, 144);
  assert.equal(scoreUnits(1, 1, 99, 99999, sliceRules).score, 200);
  assert.deepEqual(scoreUnits(0, 1, 4, 10000, sliceRules), {
    score: 0,
    speed: 33,
    combo: 40,
    streak: 0,
  });
  assert.equal(scoreUnits(2, 3, 0, 0, sliceRules).score, 200);
  assert.equal(scoreUnits(2, 3, 4, 0, sliceRules).streak, 0);
  assert.throws(() => scoreUnits(2, 1, 0, 0, sliceRules));
});
test('stars use accuracy including blanks, independent of points', () => {
  assert.deepEqual(
    [0, 59.99, 60, 79.99, 80, 89.99, 90, 100].map((x) => starsFor(x, sliceRules)),
    [0, 0, 1, 1, 2, 2, 3, 3],
  );
});
