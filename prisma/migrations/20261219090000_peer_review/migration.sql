-- Peer review on activities: teams review each other's submitted work and send feedback back.
ALTER TYPE "DiscussionKind" ADD VALUE 'REVIEW';

ALTER TABLE "Activity" ADD COLUMN "peerReview" JSONB;

ALTER TABLE "DiscussionThread" ADD COLUMN "reviewId" TEXT;

CREATE TABLE "PeerReview" (
    "id" TEXT NOT NULL,
    "activityId" TEXT NOT NULL,
    "offeringId" TEXT NOT NULL,
    "reviewerTeamId" TEXT NOT NULL,
    "reviewedTeamId" TEXT NOT NULL,
    "answers" JSONB NOT NULL DEFAULT '{}',
    "shared" JSONB,
    "submittedAt" TIMESTAMP(3),
    "lastSavedAt" TIMESTAMP(3),
    "lastSavedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PeerReview_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "PeerReviewFile" (
    "id" TEXT NOT NULL,
    "reviewId" TEXT NOT NULL,
    "fileVersionId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PeerReviewFile_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "PeerReview_activityId_reviewerTeamId_reviewedTeamId_key" ON "PeerReview"("activityId", "reviewerTeamId", "reviewedTeamId");
CREATE INDEX "PeerReview_offeringId_idx" ON "PeerReview"("offeringId");
CREATE INDEX "PeerReview_reviewedTeamId_idx" ON "PeerReview"("reviewedTeamId");
CREATE UNIQUE INDEX "PeerReviewFile_reviewId_fileVersionId_key" ON "PeerReviewFile"("reviewId", "fileVersionId");
CREATE INDEX "PeerReviewFile_fileVersionId_idx" ON "PeerReviewFile"("fileVersionId");
CREATE INDEX "DiscussionThread_reviewId_idx" ON "DiscussionThread"("reviewId");

ALTER TABLE "PeerReview" ADD CONSTRAINT "PeerReview_activityId_offeringId_fkey" FOREIGN KEY ("activityId", "offeringId") REFERENCES "Activity"("id", "offeringId") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PeerReview" ADD CONSTRAINT "PeerReview_reviewerTeamId_fkey" FOREIGN KEY ("reviewerTeamId") REFERENCES "Team"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PeerReview" ADD CONSTRAINT "PeerReview_reviewedTeamId_fkey" FOREIGN KEY ("reviewedTeamId") REFERENCES "Team"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PeerReviewFile" ADD CONSTRAINT "PeerReviewFile_reviewId_fkey" FOREIGN KEY ("reviewId") REFERENCES "PeerReview"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PeerReviewFile" ADD CONSTRAINT "PeerReviewFile_fileVersionId_fkey" FOREIGN KEY ("fileVersionId") REFERENCES "StudentFileVersion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "DiscussionThread" ADD CONSTRAINT "DiscussionThread_reviewId_fkey" FOREIGN KEY ("reviewId") REFERENCES "PeerReview"("id") ON DELETE CASCADE ON UPDATE CASCADE;
