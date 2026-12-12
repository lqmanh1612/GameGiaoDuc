import test from 'node:test';
import assert from 'node:assert/strict';
import {
  boardProblems,
  boardSnapshot,
  canonicalPairs,
  evaluateBoard,
  type Board,
} from '../src/matching.js';
import { matchingRules, rulesSchema, sliceRules, scoreUnits } from '../src/rules.js';
const board: Board = {
  text: 'Ghép phân số',
  explanation: 'Các biểu diễn tương đương.',
  left: [1, 2, 3, 4].map((i) => ({ id: 'l' + i, text: 'Left ' + i })),
  right: [1, 2, 3, 4].map((i) => ({ id: 'r' + i, text: 'Right ' + i })),
};
const key = { pairs: [1, 2, 3, 4].map((i) => ({ leftId: 'l' + i, rightId: 'r' + i })) };
test('Matching grace exact boundaries, per-pair points and perfect-board streak', () => {
  for (const remaining of [0, -1999, -2000]) {
    const r = evaluateBoard(board, key, key.pairs.slice(0, 3), 2, remaining, matchingRules);
    assert.equal(r.correctPairs, 3);
    assert.equal(r.totalPairs, 4);
    assert.equal(r.awardedScore, 360);
    assert.equal(r.speedBonus, 0);
    assert.equal(r.comboBonus, 20);
    assert.equal(r.streak, 0);
    assert.equal(r.timedOut, true);
  }
  const late = evaluateBoard(board, key, key.pairs, 2, -2001, matchingRules);
  assert.equal(late.correctPairs, 0);
  assert.equal(late.awardedScore, 0);
  assert.equal(late.streak, 0);
  assert.equal(late.acceptedWithinGrace, false);
  const perfect = evaluateBoard(board, key, key.pairs, 7, 45000, matchingRules);
  assert.equal(perfect.awardedScore, 800);
  assert.equal(perfect.streak, 8);
  assert.equal(perfect.comboBonus, 50);
  const blank = evaluateBoard(board, key, [], 4, 1000, matchingRules);
  assert.equal(blank.awardedScore, 0);
  assert.equal(blank.streak, 0);
  assert.equal(scoreUnits(1, 1, 7, 15000, sliceRules).score, 200);
  assert.equal(rulesSchema.parse(sliceRules).version, 1);
  assert.equal(rulesSchema.parse(matchingRules).version, 2);
  assert.throws(() => rulesSchema.parse({ ...matchingRules, matchingGraceMs: 3000 }));
  assert.throws(() => rulesSchema.parse({ ...matchingRules, count: 10 }));
  assert.throws(() => rulesSchema.parse({ ...sliceRules, matchingGraceMs: 2000 }));
});
test('Matching immutable opaque session IDs, canonical replay and malformed board/pairs', () => {
  assert.deepEqual(boardProblems(board, key), []);
  const a = boardSnapshot(board, key),
    b = boardSnapshot(board, key);
  assert.equal(a.presentation.left.length, 4);
  assert.deepEqual(
    a.presentation.left.map((c) => c.text).sort(),
    board.left.map((c) => c.text).sort(),
  );
  assert.deepEqual(
    a.presentation.right.map((c) => c.text).sort(),
    board.right.map((c) => c.text).sort(),
  );
  assert.ok(
    a.presentation.left.every(
      (c) =>
        !board.left.some((d) => d.id === c.id) && !b.presentation.left.some((d) => d.id === c.id),
    ),
  );
  assert.ok(
    a.answerKey.pairs.every(
      (p) =>
        a.presentation.left.some((c) => c.id === p.leftId) &&
        a.presentation.right.some((c) => c.id === p.rightId),
    ),
  );
  assert.deepEqual(canonicalPairs([...key.pairs].reverse(), board), key.pairs);
  assert.throws(() => canonicalPairs([{ leftId: 'foreign', rightId: 'r1' }], board));
  assert.throws(() => canonicalPairs([key.pairs[0], key.pairs[0]], board));
  assert.throws(() =>
    evaluateBoard(board, key, [key.pairs[0], key.pairs[0]], 0, 1000, matchingRules),
  );
  assert.ok(
    boardProblems(
      { ...board, right: [...board.right.slice(0, 3), { id: 'r4', text: ' right 1 ' }] },
      key,
    ).length,
  );
  assert.ok(boardProblems({ ...board, left: board.left.slice(0, 2) }, key).length);
  assert.ok(boardProblems(board, { pairs: key.pairs.slice(0, 3) }).length);
});
