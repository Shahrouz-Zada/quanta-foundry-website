-- AlterTable
ALTER TABLE "Activity" ADD COLUMN     "grading" JSONB,
ADD COLUMN     "gradesReleasedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "ActivityGrade" (
    "id" TEXT NOT NULL,
    "activityId" TEXT NOT NULL,
    "offeringId" TEXT NOT NULL,
    "ownerKey" TEXT NOT NULL,
    "teamId" TEXT,
    "userId" TEXT,
    "mark" DOUBLE PRECISION,
    "rubric" JSONB NOT NULL DEFAULT '{}',
    "comment" TEXT NOT NULL DEFAULT '',
    "memberIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "gradedById" TEXT,
    "gradedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ActivityGrade_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ActivityGrade_mark_range" CHECK ("mark" IS NULL OR ("mark" >= 0 AND "mark" <= 20))
);

-- CreateTable
CREATE TABLE "ActivityGradeAdjustment" (
    "id" TEXT NOT NULL,
    "gradeId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "mark" DOUBLE PRECISION NOT NULL,
    "reason" TEXT NOT NULL,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ActivityGradeAdjustment_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ActivityGradeAdjustment_mark_range" CHECK ("mark" >= 0 AND "mark" <= 20)
);

-- CreateIndex
CREATE INDEX "ActivityGrade_offeringId_idx" ON "ActivityGrade"("offeringId");

-- CreateIndex
CREATE UNIQUE INDEX "ActivityGrade_activityId_ownerKey_key" ON "ActivityGrade"("activityId", "ownerKey");

-- CreateIndex
CREATE INDEX "ActivityGradeAdjustment_userId_idx" ON "ActivityGradeAdjustment"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "ActivityGradeAdjustment_gradeId_userId_key" ON "ActivityGradeAdjustment"("gradeId", "userId");

-- AddForeignKey
ALTER TABLE "ActivityGrade" ADD CONSTRAINT "ActivityGrade_activityId_offeringId_fkey" FOREIGN KEY ("activityId", "offeringId") REFERENCES "Activity"("id", "offeringId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ActivityGrade" ADD CONSTRAINT "ActivityGrade_teamId_offeringId_fkey" FOREIGN KEY ("teamId", "offeringId") REFERENCES "Team"("id", "offeringId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ActivityGrade" ADD CONSTRAINT "ActivityGrade_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ActivityGradeAdjustment" ADD CONSTRAINT "ActivityGradeAdjustment_gradeId_fkey" FOREIGN KEY ("gradeId") REFERENCES "ActivityGrade"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ActivityGradeAdjustment" ADD CONSTRAINT "ActivityGradeAdjustment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
