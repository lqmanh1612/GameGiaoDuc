import assert from 'node:assert/strict';
import test from 'node:test';
import { repeatPracticeQuestions } from '../src/practice-questions.js';

test('a single question supplies all required arcade prompts without mutating the source', () => {
  const source = Object.freeze([{ id: 'one' }]);
  assert.deepEqual(repeatPracticeQuestions(source, 9), Array(9).fill(source[0]));
  assert.deepEqual(repeatPracticeQuestions([], 9), []);
});

test('question cycles exhaust the set before repeats and avoid adjacent repeats', () => {
  const source = Object.freeze([{ id: 'a' }, { id: 'b' }, { id: 'c' }]);
  for (let trial = 0; trial < 25; trial++) {
    const selected = repeatPracticeQuestions(source, 8);
    assert.equal(selected.length, 8);
    assert.equal(new Set(selected.slice(0, 3)).size, 3);
    assert.equal(new Set(selected.slice(3, 6)).size, 3);
    assert.ok(
      selected.every(
        (item, index) => source.includes(item) && (index === 0 || item !== selected[index - 1]),
      ),
    );
  }
});
