-- CreateTable
CREATE TABLE "PracticeRun" (
    "id" UUID NOT NULL,
    "studentUserId" UUID NOT NULL,
    "contentOwnerUserId" UUID NOT NULL,
    "classroomId" UUID NOT NULL,
    "quizSetId" UUID NOT NULL,
    "quizSetRevisionId" UUID NOT NULL,
    "requestId" UUID NOT NULL,
    "mode" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "lastActivityAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finishedAt" TIMESTAMP(3),
    "clientOutcome" TEXT,

    CONSTRAINT "PracticeRun_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PracticeItem" (
    "id" UUID NOT NULL,
    "runId" UUID NOT NULL,
    "index" INTEGER NOT NULL,
    "questionRevisionId" UUID NOT NULL,
    "presentation" JSONB NOT NULL,
    "answerKey" JSONB NOT NULL,
    "explanation" TEXT NOT NULL,

    CONSTRAINT "PracticeItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PracticeAnswer" (
    "itemId" UUID NOT NULL,
    "canonicalAnswer" TEXT NOT NULL,
    "correctUnits" INTEGER NOT NULL,
    "totalUnits" INTEGER NOT NULL,
    "feedback" JSONB NOT NULL,
    "answeredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PracticeAnswer_pkey" PRIMARY KEY ("itemId")
);

-- CreateIndex
CREATE INDEX "PracticeRun_studentUserId_createdAt_idx" ON "PracticeRun"("studentUserId", "createdAt");

-- CreateIndex
CREATE INDEX "PracticeRun_contentOwnerUserId_classroomId_createdAt_idx" ON "PracticeRun"("contentOwnerUserId", "classroomId", "createdAt");

-- CreateIndex
CREATE INDEX "PracticeRun_quizSetId_mode_status_idx" ON "PracticeRun"("quizSetId", "mode", "status");

-- CreateIndex
CREATE UNIQUE INDEX "PracticeRun_studentUserId_requestId_key" ON "PracticeRun"("studentUserId", "requestId");

-- CreateIndex
CREATE UNIQUE INDEX "PracticeItem_runId_index_key" ON "PracticeItem"("runId", "index");

-- AddForeignKey
ALTER TABLE "PracticeRun" ADD CONSTRAINT "PracticeRun_studentUserId_fkey" FOREIGN KEY ("studentUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PracticeRun" ADD CONSTRAINT "PracticeRun_contentOwnerUserId_fkey" FOREIGN KEY ("contentOwnerUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PracticeRun" ADD CONSTRAINT "PracticeRun_classroomId_fkey" FOREIGN KEY ("classroomId") REFERENCES "Classroom"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PracticeRun" ADD CONSTRAINT "PracticeRun_quizSetId_fkey" FOREIGN KEY ("quizSetId") REFERENCES "QuizSet"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PracticeRun" ADD CONSTRAINT "PracticeRun_quizSetRevisionId_fkey" FOREIGN KEY ("quizSetRevisionId") REFERENCES "QuizSetRevision"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PracticeItem" ADD CONSTRAINT "PracticeItem_runId_fkey" FOREIGN KEY ("runId") REFERENCES "PracticeRun"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PracticeItem" ADD CONSTRAINT "PracticeItem_questionRevisionId_fkey" FOREIGN KEY ("questionRevisionId") REFERENCES "QuestionRevision"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PracticeAnswer" ADD CONSTRAINT "PracticeAnswer_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "PracticeItem"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


CREATE UNIQUE INDEX "PracticeRun_one_active_student" ON "PracticeRun"("studentUserId") WHERE "status"='ACTIVE';
ALTER TABLE "PracticeRun" ADD CONSTRAINT "PracticeRun_status_check" CHECK ("status" IN ('ACTIVE','ANSWERED','ABANDONED','EXPIRED'));
ALTER TABLE "PracticeAnswer" ADD CONSTRAINT "PracticeAnswer_units_check" CHECK ("totalUnits">0 AND "correctUnits">=0 AND "correctUnits"<="totalUnits");
