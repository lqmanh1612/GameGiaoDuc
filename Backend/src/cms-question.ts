import { z } from 'zod';
import { Prisma } from '@prisma/client';

const card = z.object({ id: z.string().min(1).max(40), text: z.string().max(600) }).strict();
const version = z.number().int().positive();
const fields = {
  type: z.enum(['MULTIPLE_CHOICE', 'TRUE_FALSE']).default('MULTIPLE_CHOICE'),
  text: z.string().max(4000),
  explanation: z.string().max(4000),
  options: z.array(card).max(4),
  correctOptionId: z.string().max(40),
};
const board = {
  type: z.literal('MATCHING'),
  text: z.string().max(4000),
  explanation: z.string().max(4000),
  left: z.array(card).max(6),
  right: z.array(card).max(6),
  pairs: z
    .array(
      z.object({ leftId: z.string().min(1).max(40), rightId: z.string().min(1).max(40) }).strict(),
    )
    .max(6),
};
export function parseQuestion(input: any, withVersion = false) {
  const schema = input?.type === 'MATCHING' ? z.object(board).strict() : z.object(fields).strict();
  const value: any = (withVersion ? schema.extend({ version }).strict() : schema).parse(input);
  const { type, version: draftVersion, correctOptionId, pairs, ...content } = value;
  return {
    type: type as string,
    version: draftVersion as number | undefined,
    content: content as Prisma.InputJsonValue,
    answerKey: (type === 'MATCHING'
      ? { pairs }
      : { optionId: correctOptionId }) as Prisma.InputJsonValue,
  };
}
