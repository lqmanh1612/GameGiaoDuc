-- PROPOSED ONLY: ADR0010 requires explicit user approval. Not in Prisma migrations.
CREATE TABLE "TopicDraft" (
  "topicId" UUID NOT NULL,
  "title" TEXT NOT NULL,
  "sortOrder" INTEGER NOT NULL,
  "version" INTEGER NOT NULL DEFAULT 1,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "TopicDraft_pkey" PRIMARY KEY ("topicId"),
  CONSTRAINT "TopicDraft_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "Topic"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE TABLE "UnitDraft" (
  "unitId" UUID NOT NULL,
  "title" TEXT NOT NULL,
  "sortOrder" INTEGER NOT NULL,
  "version" INTEGER NOT NULL DEFAULT 1,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "UnitDraft_pkey" PRIMARY KEY ("unitId"),
  CONSTRAINT "UnitDraft_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "Unit"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
