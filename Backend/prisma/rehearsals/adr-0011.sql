-- Candidate for ADR-0011 rehearsal. Kept outside Prisma migration discovery.
BEGIN;

CREATE TYPE "TopicDistribution" AS ENUM ('CURRICULUM', 'CLASSROOM');
ALTER TABLE "Topic"
  ADD COLUMN "distribution" "TopicDistribution" NOT NULL DEFAULT 'CLASSROOM';

UPDATE "Topic"
SET "distribution" = 'CURRICULUM'
WHERE "id" IN (
  '10000000-0000-4000-8000-000000000001',
  '11000000-0000-4000-8000-000000000001'
);

CREATE TABLE "Classroom" (
  "id" UUID PRIMARY KEY,
  "ownerUserId" UUID NOT NULL REFERENCES "User"("id") ON DELETE RESTRICT,
  "name" TEXT NOT NULL,
  "isActive" BOOLEAN NOT NULL DEFAULT TRUE,
  "joinCodeHash" TEXT UNIQUE,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "Classroom_ownerUserId_idx" ON "Classroom"("ownerUserId");

CREATE TABLE "ClassEnrollment" (
  "classroomId" UUID NOT NULL REFERENCES "Classroom"("id") ON DELETE RESTRICT,
  "studentUserId" UUID NOT NULL REFERENCES "User"("id") ON DELETE RESTRICT,
  "isActive" BOOLEAN NOT NULL DEFAULT TRUE,
  "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("classroomId", "studentUserId")
);
CREATE INDEX "ClassEnrollment_studentUserId_idx" ON "ClassEnrollment"("studentUserId");

CREATE TABLE "ClassTopic" (
  "classroomId" UUID NOT NULL REFERENCES "Classroom"("id") ON DELETE RESTRICT,
  "topicId" UUID NOT NULL REFERENCES "Topic"("id") ON DELETE RESTRICT,
  PRIMARY KEY ("classroomId", "topicId")
);
CREATE INDEX "ClassTopic_topicId_idx" ON "ClassTopic"("topicId");

ALTER TABLE "GameSession"
  ADD COLUMN "classroomId" UUID REFERENCES "Classroom"("id") ON DELETE RESTRICT;
CREATE INDEX "GameSession_classroomId_idx" ON "GameSession"("classroomId");

COMMIT;
