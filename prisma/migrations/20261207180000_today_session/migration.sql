-- AlterTable
ALTER TABLE "Offering" ADD COLUMN "todaySessionId" TEXT;

-- CreateIndex
CREATE INDEX "Offering_todaySessionId_idx" ON "Offering"("todaySessionId");

-- AddForeignKey
ALTER TABLE "Offering" ADD CONSTRAINT "Offering_todaySessionId_fkey" FOREIGN KEY ("todaySessionId") REFERENCES "ClassSession"("id") ON DELETE SET NULL ON UPDATE CASCADE;
