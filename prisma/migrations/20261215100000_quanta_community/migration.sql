-- CreateTable
CREATE TABLE "CommunityEvent" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "published" BOOLEAN NOT NULL DEFAULT false,
    "cardActive" BOOLEAN NOT NULL DEFAULT false,
    "cardEyebrowEn" TEXT NOT NULL DEFAULT 'QUANTA · COMMUNITY',
    "cardEyebrowFr" TEXT NOT NULL DEFAULT 'QUANTA · COMMUNAUTÉ',
    "cardTitleEn" TEXT NOT NULL DEFAULT '',
    "cardTitleFr" TEXT NOT NULL DEFAULT '',
    "cardSubtitleEn" TEXT NOT NULL DEFAULT '',
    "cardSubtitleFr" TEXT NOT NULL DEFAULT '',
    "cardTaglineEn" TEXT NOT NULL DEFAULT '',
    "cardTaglineFr" TEXT NOT NULL DEFAULT '',
    "cardMetaEn" TEXT NOT NULL DEFAULT '',
    "cardMetaFr" TEXT NOT NULL DEFAULT '',
    "cardCtaEn" TEXT NOT NULL DEFAULT 'Discover & Join',
    "cardCtaFr" TEXT NOT NULL DEFAULT 'Découvrir & rejoindre',
    "eventTitleEn" TEXT NOT NULL DEFAULT '',
    "eventTitleFr" TEXT NOT NULL DEFAULT '',
    "eventSubtitleEn" TEXT NOT NULL DEFAULT '',
    "eventSubtitleFr" TEXT NOT NULL DEFAULT '',
    "eventDescriptionEn" TEXT NOT NULL DEFAULT '',
    "eventDescriptionFr" TEXT NOT NULL DEFAULT '',
    "locationEn" TEXT NOT NULL DEFAULT 'Paris',
    "locationFr" TEXT NOT NULL DEFAULT 'Paris',
    "participationEn" TEXT NOT NULL DEFAULT 'Free',
    "participationFr" TEXT NOT NULL DEFAULT 'Gratuit',
    "confirmedDateEn" TEXT NOT NULL DEFAULT '',
    "confirmedDateFr" TEXT NOT NULL DEFAULT '',
    "pollOpen" BOOLEAN NOT NULL DEFAULT true,
    "pollOptions" JSONB NOT NULL DEFAULT '[]',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CommunityEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CommunityMember" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "affiliation" TEXT NOT NULL DEFAULT '',
    "interests" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "inviteConsent" BOOLEAN NOT NULL DEFAULT false,
    "consentUpdatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "editToken" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CommunityMember_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "CommunityMember_email_lower_chk" CHECK ("email" = lower("email"))
);

-- CreateTable
CREATE TABLE "CommunityPollResponse" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "userId" TEXT,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL DEFAULT '',
    "selectedOptionIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "editToken" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CommunityPollResponse_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "CommunityPollResponse_email_lower_chk" CHECK ("email" = lower("email"))
);

-- CreateIndex
CREATE UNIQUE INDEX "CommunityEvent_slug_key" ON "CommunityEvent"("slug");

-- CreateIndex
CREATE INDEX "CommunityEvent_published_cardActive_idx" ON "CommunityEvent"("published", "cardActive");

-- CreateIndex
CREATE UNIQUE INDEX "CommunityMember_email_key" ON "CommunityMember"("email");

-- CreateIndex
CREATE UNIQUE INDEX "CommunityMember_editToken_key" ON "CommunityMember"("editToken");

-- CreateIndex
CREATE INDEX "CommunityMember_userId_idx" ON "CommunityMember"("userId");

-- CreateIndex
CREATE INDEX "CommunityMember_createdAt_idx" ON "CommunityMember"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "CommunityPollResponse_eventId_email_key" ON "CommunityPollResponse"("eventId", "email");

-- CreateIndex
CREATE INDEX "CommunityPollResponse_eventId_idx" ON "CommunityPollResponse"("eventId");

-- CreateIndex
CREATE INDEX "CommunityPollResponse_userId_idx" ON "CommunityPollResponse"("userId");

-- CreateIndex
CREATE INDEX "CommunityPollResponse_editToken_idx" ON "CommunityPollResponse"("editToken");

-- AddForeignKey
ALTER TABLE "CommunityMember" ADD CONSTRAINT "CommunityMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommunityPollResponse" ADD CONSTRAINT "CommunityPollResponse_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "CommunityEvent"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommunityPollResponse" ADD CONSTRAINT "CommunityPollResponse_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Seed initial inaugural announcement: Beyond Graduation — 2027 Edition
INSERT INTO "CommunityEvent" (
    "id",
    "slug",
    "published",
    "cardActive",
    "cardEyebrowEn",
    "cardEyebrowFr",
    "cardTitleEn",
    "cardTitleFr",
    "cardSubtitleEn",
    "cardSubtitleFr",
    "cardTaglineEn",
    "cardTaglineFr",
    "cardMetaEn",
    "cardMetaFr",
    "cardCtaEn",
    "cardCtaFr",
    "eventTitleEn",
    "eventTitleFr",
    "eventSubtitleEn",
    "eventSubtitleFr",
    "eventDescriptionEn",
    "eventDescriptionFr",
    "locationEn",
    "locationFr",
    "participationEn",
    "participationFr",
    "confirmedDateEn",
    "confirmedDateFr",
    "pollOpen",
    "pollOptions",
    "createdAt",
    "updatedAt"
) VALUES (
    'cm_event_beyond_grad_2027',
    'beyond-graduation-2027',
    true,
    true,
    'QUANTA · COMMUNITY',
    'QUANTA · COMMUNAUTÉ',
    'Beyond Graduation',
    'Beyond Graduation',
    'AI, Careers & the Future of Work',
    'IA, carrières & futur du travail',
    'New ideas. New connections. New possibilities.',
    'Nouvelles idées. Nouvelles rencontres. Nouvelles perspectives.',
    'January 2027 · Paris',
    'Janvier 2027 · Paris',
    'Discover & Join',
    'Découvrir & rejoindre',
    'Beyond Graduation — 2027 Edition',
    'Beyond Graduation — Édition 2027',
    'AI, Careers & the Future of Work',
    'IA, carrières & futur du travail',
    'An informal gathering combining a short presentation, open discussions, interactive challenges and networking.',
    'Une rencontre conviviale mêlant courte présentation, échanges ouverts, défis interactifs et networking.',
    'Paris',
    'Paris',
    'Free',
    'Gratuit',
    '',
    '',
    true,
    '[{"id":"2027-01-20-wed","labelEn":"Wednesday, 20 January 2027 — 18:00–20:30","labelFr":"Mercredi 20 janvier 2027 — 18h00–20h30","isNone":false},{"id":"2027-01-21-thu","labelEn":"Thursday, 21 January 2027 — 18:00–20:30","labelFr":"Jeudi 21 janvier 2027 — 18h00–20h30","isNone":false},{"id":"2027-01-23-sat","labelEn":"Saturday, 23 January 2027 — 15:00–18:00","labelFr":"Samedi 23 janvier 2027 — 15h00–18h00","isNone":false},{"id":"none","labelEn":"None of these dates","labelFr":"Aucune de ces dates","isNone":true}]'::jsonb,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
) ON CONFLICT ("slug") DO NOTHING;
