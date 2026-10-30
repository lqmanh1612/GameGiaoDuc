BEGIN;
-- Additive migration: existing results and snapshots are never rewritten.
-- DropIndex
DROP INDEX "Level_topicId_sortOrder_key";

-- AlterTable
ALTER TABLE "User" ALTER COLUMN "role" SET DEFAULT 'STUDENT';

-- AlterTable
ALTER TABLE "Topic" ADD COLUMN     "ownerUserId" UUID,
ADD COLUMN     "sortOrder" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "Level" ADD COLUMN     "description" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "publishedRevisionId" UUID,
ADD COLUMN     "unitId" UUID;

-- AlterTable
ALTER TABLE "Question" ADD COLUMN     "ownerUserId" UUID;

-- AlterTable
ALTER TABLE "GameSession" ADD COLUMN     "levelRevisionId" UUID,
ADD COLUMN     "quizSetRevisionId" UUID;

-- CreateTable
CREATE TABLE "Unit" (
    "id" UUID NOT NULL,
    "topicId" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',

    CONSTRAINT "Unit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "QuizSet" (
    "id" UUID NOT NULL,
    "topicId" UUID NOT NULL,
    "ownerUserId" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "publishedRevisionId" UUID,

    CONSTRAINT "QuizSet_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "QuizSetItem" (
    "quizSetId" UUID NOT NULL,
    "questionId" UUID NOT NULL,
    "sortOrder" INTEGER NOT NULL,

    CONSTRAINT "QuizSetItem_pkey" PRIMARY KEY ("quizSetId","questionId")
);

-- CreateTable
CREATE TABLE "QuizSetRevision" (
    "id" UUID NOT NULL,
    "quizSetId" UUID NOT NULL,
    "revisionNumber" INTEGER NOT NULL,
    "publishedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "QuizSetRevision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "QuizSetRevisionItem" (
    "quizSetRevisionId" UUID NOT NULL,
    "questionRevisionId" UUID NOT NULL,
    "sortOrder" INTEGER NOT NULL,

    CONSTRAINT "QuizSetRevisionItem_pkey" PRIMARY KEY ("quizSetRevisionId","questionRevisionId")
);

-- CreateTable
CREATE TABLE "LevelRevision" (
    "id" UUID NOT NULL,
    "levelId" UUID NOT NULL,
    "revisionNumber" INTEGER NOT NULL,
    "quizSetRevisionId" UUID NOT NULL,
    "gameMode" TEXT NOT NULL,
    "rules" JSONB NOT NULL,
    "publishedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LevelRevision_pkey" PRIMARY KEY ("id")
);

-- Backfill v1 content into immutable v2 revisions, without changing session history.
INSERT INTO "User" (id, username, "passwordHash", "displayName", role, "isActive")
VALUES ('00000000-0000-4000-8000-000000000001', '__content_migration_owner', '!disabled', 'Legacy content owner', 'TEACHER', false);
UPDATE "User" SET role = 'STUDENT' WHERE role = 'PLAYER';
UPDATE "Topic" SET "ownerUserId" = '00000000-0000-4000-8000-000000000001';
UPDATE "Question" SET "ownerUserId" = '00000000-0000-4000-8000-000000000001';
INSERT INTO "Unit" (id,"topicId",title,"sortOrder",status)
SELECT id,id,'Bài học nền tảng',1,status FROM "Topic";
UPDATE "Level" SET "unitId" = "topicId";
INSERT INTO "QuizSet" (id,"topicId","ownerUserId",title,status)
SELECT id,"topicId",'00000000-0000-4000-8000-000000000001',title,status FROM "Level";
INSERT INTO "QuizSetRevision" (id,"quizSetId","revisionNumber") SELECT id,id,1 FROM "Level";
INSERT INTO "QuizSetRevisionItem" ("quizSetRevisionId","questionRevisionId","sortOrder")
SELECT lq."levelId",qr.id,row_number() OVER (PARTITION BY lq."levelId" ORDER BY qr.id)::integer
FROM "LevelQuestion" lq JOIN "Question" q ON q.id=lq."questionId"
JOIN "QuestionRevision" qr ON qr."questionId"=q.id AND qr."revisionNumber"=q."currentRevision";
INSERT INTO "QuizSetItem" ("quizSetId","questionId","sortOrder")
SELECT lq."levelId",lq."questionId",row_number() OVER (PARTITION BY lq."levelId" ORDER BY lq."questionId")::integer FROM "LevelQuestion" lq;
UPDATE "QuizSet" SET "publishedRevisionId"=id;
INSERT INTO "LevelRevision" (id,"levelId","revisionNumber","quizSetRevisionId","gameMode",rules)
SELECT id,id,1,id,'CLASSIC_QUIZ',rules FROM "Level";
UPDATE "Level" SET "publishedRevisionId"=id;
ALTER TABLE "Topic" ALTER COLUMN "ownerUserId" SET NOT NULL;
ALTER TABLE "Question" ALTER COLUMN "ownerUserId" SET NOT NULL;
ALTER TABLE "Level" ALTER COLUMN "unitId" SET NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "Unit_topicId_sortOrder_key" ON "Unit"("topicId", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "QuizSet_publishedRevisionId_key" ON "QuizSet"("publishedRevisionId");

-- CreateIndex
CREATE UNIQUE INDEX "QuizSetItem_quizSetId_sortOrder_key" ON "QuizSetItem"("quizSetId", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "QuizSetRevision_quizSetId_revisionNumber_key" ON "QuizSetRevision"("quizSetId", "revisionNumber");

-- CreateIndex
CREATE UNIQUE INDEX "QuizSetRevisionItem_quizSetRevisionId_sortOrder_key" ON "QuizSetRevisionItem"("quizSetRevisionId", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "LevelRevision_levelId_revisionNumber_key" ON "LevelRevision"("levelId", "revisionNumber");

-- CreateIndex
CREATE UNIQUE INDEX "Level_publishedRevisionId_key" ON "Level"("publishedRevisionId");

-- CreateIndex
CREATE UNIQUE INDEX "Level_unitId_sortOrder_key" ON "Level"("unitId", "sortOrder");

-- AddForeignKey
ALTER TABLE "Topic" ADD CONSTRAINT "Topic_ownerUserId_fkey" FOREIGN KEY ("ownerUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Level" ADD CONSTRAINT "Level_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "Unit"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Level" ADD CONSTRAINT "Level_publishedRevisionId_fkey" FOREIGN KEY ("publishedRevisionId") REFERENCES "LevelRevision"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Question" ADD CONSTRAINT "Question_ownerUserId_fkey" FOREIGN KEY ("ownerUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GameSession" ADD CONSTRAINT "GameSession_levelRevisionId_fkey" FOREIGN KEY ("levelRevisionId") REFERENCES "LevelRevision"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GameSession" ADD CONSTRAINT "GameSession_quizSetRevisionId_fkey" FOREIGN KEY ("quizSetRevisionId") REFERENCES "QuizSetRevision"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Unit" ADD CONSTRAINT "Unit_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "Topic"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuizSet" ADD CONSTRAINT "QuizSet_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "Topic"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuizSet" ADD CONSTRAINT "QuizSet_ownerUserId_fkey" FOREIGN KEY ("ownerUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuizSet" ADD CONSTRAINT "QuizSet_publishedRevisionId_fkey" FOREIGN KEY ("publishedRevisionId") REFERENCES "QuizSetRevision"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuizSetItem" ADD CONSTRAINT "QuizSetItem_quizSetId_fkey" FOREIGN KEY ("quizSetId") REFERENCES "QuizSet"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuizSetItem" ADD CONSTRAINT "QuizSetItem_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "Question"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuizSetRevision" ADD CONSTRAINT "QuizSetRevision_quizSetId_fkey" FOREIGN KEY ("quizSetId") REFERENCES "QuizSet"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuizSetRevisionItem" ADD CONSTRAINT "QuizSetRevisionItem_quizSetRevisionId_fkey" FOREIGN KEY ("quizSetRevisionId") REFERENCES "QuizSetRevision"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuizSetRevisionItem" ADD CONSTRAINT "QuizSetRevisionItem_questionRevisionId_fkey" FOREIGN KEY ("questionRevisionId") REFERENCES "QuestionRevision"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LevelRevision" ADD CONSTRAINT "LevelRevision_levelId_fkey" FOREIGN KEY ("levelId") REFERENCES "Level"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LevelRevision" ADD CONSTRAINT "LevelRevision_quizSetRevisionId_fkey" FOREIGN KEY ("quizSetRevisionId") REFERENCES "QuizSetRevision"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

COMMIT;
