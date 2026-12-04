-- CreateTable
CREATE TABLE "ShowcaseAward" (
    "id" TEXT NOT NULL,
    "offeringId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ShowcaseAward_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ShowcaseAward_kind_check" CHECK ("kind" IN ('best', 'technical', 'impact', 'presentation'))
);

-- CreateTable
CREATE TABLE "Certificate" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "offeringId" TEXT,
    "projectId" TEXT,
    "name" TEXT NOT NULL,
    "courseName" TEXT NOT NULL,
    "projectTitle" TEXT NOT NULL DEFAULT '',
    "awards" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "issuedById" TEXT,
    "issuerName" TEXT NOT NULL DEFAULT '',
    "issuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "publicLink" BOOLEAN NOT NULL DEFAULT true,
    "revokedAt" TIMESTAMP(3),

    CONSTRAINT "Certificate_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "Certificate_kind_check" CHECK ("kind" IN ('course', 'project'))
);

-- CreateIndex
CREATE INDEX "ShowcaseAward_projectId_idx" ON "ShowcaseAward"("projectId");

-- CreateIndex
CREATE UNIQUE INDEX "ShowcaseAward_offeringId_kind_key" ON "ShowcaseAward"("offeringId", "kind");

-- CreateIndex
CREATE UNIQUE INDEX "Certificate_code_key" ON "Certificate"("code");

-- CreateIndex
CREATE UNIQUE INDEX "Certificate_key_key" ON "Certificate"("key");

-- CreateIndex
CREATE INDEX "Certificate_userId_idx" ON "Certificate"("userId");

-- CreateIndex
CREATE INDEX "Certificate_offeringId_idx" ON "Certificate"("offeringId");

-- CreateIndex
CREATE INDEX "Certificate_projectId_idx" ON "Certificate"("projectId");

-- AddForeignKey
ALTER TABLE "ShowcaseAward" ADD CONSTRAINT "ShowcaseAward_offeringId_fkey" FOREIGN KEY ("offeringId") REFERENCES "Offering"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ShowcaseAward" ADD CONSTRAINT "ShowcaseAward_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "ShowcaseProject"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Certificate" ADD CONSTRAINT "Certificate_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Certificate" ADD CONSTRAINT "Certificate_offeringId_fkey" FOREIGN KEY ("offeringId") REFERENCES "Offering"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Certificate" ADD CONSTRAINT "Certificate_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "ShowcaseProject"("id") ON DELETE SET NULL ON UPDATE CASCADE;
