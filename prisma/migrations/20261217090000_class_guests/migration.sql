-- Students added by name only (before they join Workspace Q), for teams and the live board.
CREATE TABLE "ClassGuest" (
    "id" TEXT NOT NULL,
    "offeringId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT,
    "teamId" TEXT,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ClassGuest_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "ClassGuest_offeringId_idx" ON "ClassGuest"("offeringId");
CREATE INDEX "ClassGuest_teamId_idx" ON "ClassGuest"("teamId");

ALTER TABLE "ClassGuest" ADD CONSTRAINT "ClassGuest_offeringId_fkey" FOREIGN KEY ("offeringId") REFERENCES "Offering"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ClassGuest" ADD CONSTRAINT "ClassGuest_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team"("id") ON DELETE SET NULL ON UPDATE CASCADE;
