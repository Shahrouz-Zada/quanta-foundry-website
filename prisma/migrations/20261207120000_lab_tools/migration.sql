-- CreateEnum
CREATE TYPE "LabToolScope" AS ENUM ('COURSE', 'PROJECT', 'PERSONAL');

-- CreateEnum
CREATE TYPE "LabToolKind" AS ENUM ('TOOL', 'NOTEBOOK', 'REPOSITORY', 'DATASET', 'LINK');

-- CreateTable
CREATE TABLE "LabTool" (
    "id" TEXT NOT NULL,
    "scope" "LabToolScope" NOT NULL,
    "kind" "LabToolKind" NOT NULL DEFAULT 'TOOL',
    "name" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "note" TEXT,
    "suggestPin" BOOLEAN NOT NULL DEFAULT false,
    "position" INTEGER NOT NULL DEFAULT 0,
    "offeringId" TEXT,
    "sessionId" TEXT,
    "projectId" TEXT,
    "ownerId" TEXT,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LabTool_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LabToolPin" (
    "userId" TEXT NOT NULL,
    "toolId" TEXT NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,
    "pinned" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LabToolPin_pkey" PRIMARY KEY ("userId","toolId")
);

-- CreateTable
CREATE TABLE "LabToolHidden" (
    "userId" TEXT NOT NULL,
    "toolId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LabToolHidden_pkey" PRIMARY KEY ("userId","toolId")
);

-- CreateIndex
CREATE INDEX "LabTool_offeringId_scope_position_idx" ON "LabTool"("offeringId", "scope", "position");

-- CreateIndex
CREATE INDEX "LabTool_ownerId_scope_idx" ON "LabTool"("ownerId", "scope");

-- CreateIndex
CREATE INDEX "LabTool_sessionId_idx" ON "LabTool"("sessionId");

-- CreateIndex
CREATE INDEX "LabToolPin_toolId_idx" ON "LabToolPin"("toolId");

-- CreateIndex
CREATE INDEX "LabToolHidden_toolId_idx" ON "LabToolHidden"("toolId");

-- AddForeignKey
ALTER TABLE "LabTool" ADD CONSTRAINT "LabTool_offeringId_fkey" FOREIGN KEY ("offeringId") REFERENCES "Offering"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LabTool" ADD CONSTRAINT "LabTool_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "ClassSession"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LabTool" ADD CONSTRAINT "LabTool_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LabTool" ADD CONSTRAINT "LabTool_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LabToolPin" ADD CONSTRAINT "LabToolPin_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LabToolPin" ADD CONSTRAINT "LabToolPin_toolId_fkey" FOREIGN KEY ("toolId") REFERENCES "LabTool"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LabToolHidden" ADD CONSTRAINT "LabToolHidden_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LabToolHidden" ADD CONSTRAINT "LabToolHidden_toolId_fkey" FOREIGN KEY ("toolId") REFERENCES "LabTool"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Data: today's class Tools panel entries become course recommendations (same ids),
-- suggested for pinning so students keep seeing them in the sidebar. ClassTool is left untouched.
INSERT INTO "LabTool" ("id", "scope", "kind", "name", "url", "suggestPin", "position", "offeringId", "createdAt", "updatedAt")
SELECT "id", 'COURSE', 'TOOL', LEFT(BTRIM("label"), 40), "url", true, "order", "offeringId", "createdAt", CURRENT_TIMESTAMP
FROM "ClassTool";