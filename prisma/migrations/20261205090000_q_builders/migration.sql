-- AlterTable
ALTER TABLE "Offering" ADD COLUMN     "buildersInviteOpenAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "buildersNews" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "keepAccount" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "openToOpportunities" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "buildersUpdatedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "BuilderConsent" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "granted" BOOLEAN NOT NULL,
    "source" TEXT NOT NULL,
    "offeringId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BuilderConsent_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "BuilderConsent_kind_check" CHECK ("kind" IN ('news', 'keepAccount', 'opportunities'))
);

-- CreateTable
CREATE TABLE "ShowcaseProject" (
    "id" TEXT NOT NULL,
    "offeringId" TEXT NOT NULL,
    "ownerKey" TEXT NOT NULL,
    "teamId" TEXT,
    "title" TEXT NOT NULL DEFAULT '',
    "pitch" TEXT NOT NULL DEFAULT '',
    "problem" TEXT NOT NULL DEFAULT '',
    "demoUrl" TEXT NOT NULL DEFAULT '',
    "liveUrl" TEXT NOT NULL DEFAULT '',
    "repoUrl" TEXT NOT NULL DEFAULT '',
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "images" JSONB NOT NULL DEFAULT '[]',
    "status" TEXT NOT NULL DEFAULT 'draft',
    "reviewNote" TEXT NOT NULL DEFAULT '',
    "submittedAt" TIMESTAMP(3),
    "published" JSONB,
    "publishedAt" TIMESTAMP(3),
    "slug" TEXT,
    "featured" BOOLEAN NOT NULL DEFAULT false,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ShowcaseProject_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ShowcaseProject_status_check" CHECK ("status" IN ('draft', 'submitted', 'changes')),
    CONSTRAINT "ShowcaseProject_published_check" CHECK (("published" IS NULL) = ("publishedAt" IS NULL))
);

-- CreateTable
CREATE TABLE "ShowcaseCredit" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "named" BOOLEAN NOT NULL DEFAULT false,
    "nameStyle" TEXT NOT NULL DEFAULT 'full',
    "linkedinUrl" TEXT NOT NULL DEFAULT '',
    "note" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ShowcaseCredit_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ShowcaseCredit_nameStyle_check" CHECK ("nameStyle" IN ('full', 'first'))
);

-- CreateIndex
CREATE INDEX "BuilderConsent_userId_createdAt_idx" ON "BuilderConsent"("userId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "ShowcaseProject_slug_key" ON "ShowcaseProject"("slug");

-- CreateIndex
CREATE INDEX "ShowcaseProject_publishedAt_idx" ON "ShowcaseProject"("publishedAt");

-- CreateIndex
CREATE UNIQUE INDEX "ShowcaseProject_offeringId_ownerKey_key" ON "ShowcaseProject"("offeringId", "ownerKey");

-- CreateIndex
CREATE INDEX "ShowcaseCredit_userId_idx" ON "ShowcaseCredit"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "ShowcaseCredit_projectId_userId_key" ON "ShowcaseCredit"("projectId", "userId");

-- AddForeignKey
ALTER TABLE "BuilderConsent" ADD CONSTRAINT "BuilderConsent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ShowcaseProject" ADD CONSTRAINT "ShowcaseProject_offeringId_fkey" FOREIGN KEY ("offeringId") REFERENCES "Offering"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ShowcaseCredit" ADD CONSTRAINT "ShowcaseCredit_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "ShowcaseProject"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ShowcaseCredit" ADD CONSTRAINT "ShowcaseCredit_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
