-- CreateTable
CREATE TABLE "Partner" (
    "id" TEXT NOT NULL,
    "company" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "addedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "removedAt" TIMESTAMP(3),

    CONSTRAINT "Partner_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "Partner_email_lower_check" CHECK ("email" = lower("email"))
);

-- CreateTable
CREATE TABLE "PartnerVisit" (
    "id" TEXT NOT NULL,
    "partnerId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PartnerVisit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TalentProfile" (
    "userId" TEXT NOT NULL,
    "headline" TEXT NOT NULL DEFAULT '',
    "lookingFor" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "availability" TEXT NOT NULL DEFAULT '',
    "location" TEXT NOT NULL DEFAULT '',
    "workMode" TEXT NOT NULL DEFAULT '',
    "skills" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "linkedinUrl" TEXT NOT NULL DEFAULT '',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TalentProfile_pkey" PRIMARY KEY ("userId"),
    CONSTRAINT "TalentProfile_workMode_check" CHECK ("workMode" IN ('', 'onsite', 'remote', 'hybrid'))
);

-- CreateTable
CREATE TABLE "MeetRequest" (
    "id" TEXT NOT NULL,
    "partnerId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'new',
    "staffNote" TEXT NOT NULL DEFAULT '',
    "answeredAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MeetRequest_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "MeetRequest_status_check" CHECK ("status" IN ('new', 'asked', 'accepted', 'declined', 'closed', 'introduced'))
);

-- CreateIndex
CREATE UNIQUE INDEX "Partner_email_key" ON "Partner"("email");

-- CreateIndex
CREATE INDEX "PartnerVisit_partnerId_createdAt_idx" ON "PartnerVisit"("partnerId", "createdAt");

-- CreateIndex
CREATE INDEX "MeetRequest_partnerId_idx" ON "MeetRequest"("partnerId");

-- CreateIndex
CREATE INDEX "MeetRequest_studentId_status_idx" ON "MeetRequest"("studentId", "status");

-- AddForeignKey
ALTER TABLE "PartnerVisit" ADD CONSTRAINT "PartnerVisit_partnerId_fkey" FOREIGN KEY ("partnerId") REFERENCES "Partner"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TalentProfile" ADD CONSTRAINT "TalentProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MeetRequest" ADD CONSTRAINT "MeetRequest_partnerId_fkey" FOREIGN KEY ("partnerId") REFERENCES "Partner"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MeetRequest" ADD CONSTRAINT "MeetRequest_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
