import { z } from 'zod';

const optionRulesSchema = z
  .object({
    version: z.literal(1),
    count: z.number().int().min(1).max(100),
    seconds: z.number().int().min(1).max(300),
    base: z.literal(100),
    maxSpeed: z.literal(50),
    comboStep: z.literal(10),
    maxCombo: z.literal(50),
    pass: z.literal(60),
    stars: z.tuple([z.literal(60), z.literal(80), z.literal(90)]),
  })
  .strict();
export const rulesSchema = z.discriminatedUnion('version', [
  optionRulesSchema,
  optionRulesSchema
    .extend({
      version: z.literal(2),
      count: z.literal(5),
      seconds: z.literal(45),
      matchingGraceMs: z.literal(2000),
    })
    .strict(),
]);
export type Rules = z.infer<typeof rulesSchema>;
export const sliceRules: z.infer<typeof optionRulesSchema> = {
  version: 1,
  count: 3,
  seconds: 15,
  base: 100,
  maxSpeed: 50,
  comboStep: 10,
  maxCombo: 50,
  pass: 60,
  stars: [60, 80, 90],
};
export const matchingRules: Rules = {
  ...sliceRules,
  version: 2,
  count: 5,
  seconds: 45,
  matchingGraceMs: 2000,
};
export function rulesForMode(mode: string): Rules {
  return mode === 'MATCHING_PAIRS' ? matchingRules : { ...sliceRules, count: 10 };
}

/** ADR-0003: server milliseconds only, streak before current item. */
export function scoreUnits(
  correct: number,
  total: number,
  streak: number,
  remainingMs: number,
  rules: Rules,
) {
  if (
    !Number.isInteger(correct) ||
    !Number.isInteger(total) ||
    total <= 0 ||
    correct < 0 ||
    correct > total
  )
    throw new Error('Invalid accuracy units');
  const speed = Math.floor(
    (rules.maxSpeed * Math.max(0, Math.min(remainingMs, rules.seconds * 1000))) /
      (rules.seconds * 1000),
  );
  const combo = Math.min(Math.max(0, streak) * rules.comboStep, rules.maxCombo);
  return {
    score: correct * (rules.base + speed + combo),
    speed,
    combo,
    streak: correct === total ? streak + 1 : 0,
  };
}
export function starsFor(accuracy: number, rules: Rules) {
  return rules.stars.filter((threshold) => accuracy >= threshold).length;
}
