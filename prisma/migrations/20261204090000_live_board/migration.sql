-- AlterTable
ALTER TABLE "Offering" ADD COLUMN     "boardSettings" JSONB;

-- CreateTable
CREATE TABLE "BoardSession" (
    "id" TEXT NOT NULL,
    "offeringId" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "teams" JSONB NOT NULL DEFAULT '[]',
    "absentIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "roles" JSONB NOT NULL DEFAULT '{}',
    "rolesShown" BOOLEAN NOT NULL DEFAULT false,
    "reporter" JSONB,
    "quizActivityId" TEXT,
    "quizManual" JSONB NOT NULL DEFAULT '{}',
    "quizCountedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BoardSession_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "BoardSession_day_format" CHECK ("day" ~ '^\d{4}-\d{2}-\d{2}$')
);

-- CreateTable
CREATE TABLE "BoardEvent" (
    "id" TEXT NOT NULL,
    "boardSessionId" TEXT NOT NULL,
    "offeringId" TEXT NOT NULL,
    "teamId" TEXT NOT NULL,
    "userId" TEXT,
    "kind" TEXT NOT NULL,
    "points" INTEGER NOT NULL,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BoardEvent_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "BoardEvent_points_range" CHECK ("points" >= 0 AND "points" <= 100)
);

-- CreateIndex
CREATE UNIQUE INDEX "BoardSession_offeringId_day_key" ON "BoardSession"("offeringId", "day");

-- CreateIndex
CREATE INDEX "BoardEvent_boardSessionId_createdAt_idx" ON "BoardEvent"("boardSessionId", "createdAt");

-- CreateIndex
CREATE INDEX "BoardEvent_offeringId_idx" ON "BoardEvent"("offeringId");

-- CreateIndex
CREATE INDEX "BoardEvent_userId_idx" ON "BoardEvent"("userId");

-- AddForeignKey
ALTER TABLE "BoardSession" ADD CONSTRAINT "BoardSession_offeringId_fkey" FOREIGN KEY ("offeringId") REFERENCES "Offering"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BoardSession" ADD CONSTRAINT "BoardSession_quizActivityId_fkey" FOREIGN KEY ("quizActivityId") REFERENCES "Activity"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BoardEvent" ADD CONSTRAINT "BoardEvent_boardSessionId_fkey" FOREIGN KEY ("boardSessionId") REFERENCES "BoardSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;
