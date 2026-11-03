-- PROPOSED ONLY. Do not execute before explicit approval of ADR-0006.
-- Kept outside prisma/migrations intentionally; no changes to historical tables.
BEGIN;
CREATE TABLE "QuestionDraft" (
  "questionId" UUID PRIMARY KEY REFERENCES "Question"("id") ON DELETE RESTRICT,
  "type" TEXT NOT NULL,
  "content" JSONB NOT NULL,
  "answerKey" JSONB NOT NULL,
  "version" INTEGER NOT NULL DEFAULT 1 CHECK ("version" > 0),
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE "LevelDraft" (
  "levelId" UUID PRIMARY KEY REFERENCES "Level"("id") ON DELETE RESTRICT,
  "title" TEXT NOT NULL,
  "description" TEXT NOT NULL DEFAULT '',
  "unitId" UUID NOT NULL REFERENCES "Unit"("id") ON DELETE RESTRICT,
  "sortOrder" INTEGER NOT NULL,
  "quizSetRevisionId" UUID REFERENCES "QuizSetRevision"("id") ON DELETE RESTRICT,
  "gameMode" TEXT NOT NULL,
  "rules" JSONB NOT NULL,
  "version" INTEGER NOT NULL DEFAULT 1 CHECK ("version" > 0),
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
COMMIT;
