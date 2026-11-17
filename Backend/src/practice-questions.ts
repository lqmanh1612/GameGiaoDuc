import { randomInt } from 'node:crypto';

export function shufflePracticeQuestions<T>(items: readonly T[]): T[] {
  const values = [...items];
  for (let i = values.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [values[i], values[j]] = [values[j], values[i]];
  }
  return values;
}

export function repeatPracticeQuestions<T>(source: readonly T[], count: number): T[] {
  if (!source.length) return [];
  const result: T[] = [];
  while (result.length < count) {
    const cycle = shufflePracticeQuestions(source);
    if (cycle.length > 1 && result.length && cycle[0] === result[result.length - 1]) {
      const next = randomInt(1, cycle.length);
      [cycle[0], cycle[next]] = [cycle[next], cycle[0]];
    }
    result.push(...cycle.slice(0, count - result.length));
  }
  return result;
}
