import 'server-only';

// =============================================================================
// Quanta Community: server-side data loaders for Workspace Q's holographic
// announcement card, the public /community page, and /community/manage.
//
// Individual availability votes and personal registration records are NEVER
// returned to other visitors: a caller only receives their own previous entry
// when matched by their verified Workspace Q session or their HttpOnly edit
// cookie.
// =============================================================================

import { cookies } from 'next/headers';
import type { CommunityEvent, PrismaClient } from '@prisma/client';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { isPlatformAdmin } from '@/lib/courses';

export const communityDb = prisma as PrismaClient;
import {
  COMMUNITY_COOKIE,
  DEFAULT_COMMUNITY_EVENT,
  computePollSummary,
  readPollOptions,
  type CommunityCardData,
  type CommunityEventData,
  type CommunityPollOption,
  type PublicPollSummary,
} from '@/lib/community';

export interface CommunityViewer {
  id: string;
  name: string | null;
  email: string;
  admin: boolean;
}

export interface MyCommunityRegistration {
  name: string;
  email: string;
  affiliation: string;
  interests: string[];
  inviteConsent: boolean;
  updatedAt: string;
}

export interface MyPollSubmission {
  name: string;
  email: string;
  selectedOptionIds: string[];
  updatedAt: string;
}

export interface PublicCommunityPageData {
  event: CommunityEventData | null;
  viewer: CommunityViewer | null;
  myPoll: MyPollSubmission | null;
  /** Aggregated anonymous percentages, populated only after the visitor has voted (or once the poll closes). */
  pollSummary: PublicPollSummary | null;
  myRegistration: MyCommunityRegistration | null;
}

export interface AdminPollOptionTally extends CommunityPollOption {
  count: number;
  percentage: number;
}

export interface AdminPollResponseRow {
  id: string;
  name: string;
  email: string;
  selectedOptionIds: string[];
  updatedAt: string;
}

export interface AdminCommunityEventView extends CommunityEventData {
  totalResponses: number;
  tallies: AdminPollOptionTally[];
  responses: AdminPollResponseRow[];
}

export interface AdminCommunityMemberRow {
  id: string;
  name: string;
  email: string;
  affiliation: string;
  interests: string[];
  inviteConsent: boolean;
  consentUpdatedAt: string;
  createdAt: string;
  linkedAccount: boolean;
}

export interface AdminCommunityDashboardData {
  events: AdminCommunityEventView[];
  members: AdminCommunityMemberRow[];
}

function toEventData(row: CommunityEvent): CommunityEventData {
  return {
    id: row.id,
    slug: row.slug,
    published: row.published,
    cardActive: row.cardActive,
    cardEyebrowEn: row.cardEyebrowEn,
    cardEyebrowFr: row.cardEyebrowFr,
    cardTitleEn: row.cardTitleEn,
    cardTitleFr: row.cardTitleFr,
    cardSubtitleEn: row.cardSubtitleEn,
    cardSubtitleFr: row.cardSubtitleFr,
    cardTaglineEn: row.cardTaglineEn,
    cardTaglineFr: row.cardTaglineFr,
    cardMetaEn: row.cardMetaEn,
    cardMetaFr: row.cardMetaFr,
    cardCtaEn: row.cardCtaEn,
    cardCtaFr: row.cardCtaFr,
    eventTitleEn: row.eventTitleEn,
    eventTitleFr: row.eventTitleFr,
    eventSubtitleEn: row.eventSubtitleEn,
    eventSubtitleFr: row.eventSubtitleFr,
    eventDescriptionEn: row.eventDescriptionEn,
    eventDescriptionFr: row.eventDescriptionFr,
    locationEn: row.locationEn,
    locationFr: row.locationFr,
    participationEn: row.participationEn,
    participationFr: row.participationFr,
    confirmedDateEn: row.confirmedDateEn,
    confirmedDateFr: row.confirmedDateFr,
    pollOpen: row.pollOpen,
    pollOptions: readPollOptions(row.pollOptions),
    updatedAt: row.updatedAt.toISOString(),
  };
}

/** Identifies the signed-in Workspace Q user (if any) and whether they are an administrator. */
export async function communityViewer(): Promise<CommunityViewer | null> {
  try {
    const session = await auth();
    if (!session?.user?.id) return null;
    const user = await communityDb.user.findUnique({
      where: { id: session.user.id },
      select: { id: true, name: true, email: true, globalRole: true, deletedAt: true },
    });
    if (!user || user.deletedAt) return null;
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      admin: isPlatformAdmin(user),
    };
  } catch {
    return null;
  }
}

/**
 * Loads the active holographic announcement card for Workspace Q (My Studio
 * and course homepages). Returns null if deactivated or if the DB cannot be reached.
 */
export async function loadActiveAnnouncementCard(): Promise<CommunityCardData | null> {
  try {
    const row = await communityDb.communityEvent.findFirst({
      where: { published: true, cardActive: true },
      orderBy: { updatedAt: 'desc' },
    });
    if (!row) return null;
    return {
      id: row.id,
      slug: row.slug,
      eyebrowEn: row.cardEyebrowEn,
      eyebrowFr: row.cardEyebrowFr,
      titleEn: row.cardTitleEn,
      titleFr: row.cardTitleFr,
      subtitleEn: row.cardSubtitleEn,
      subtitleFr: row.cardSubtitleFr,
      taglineEn: row.cardTaglineEn,
      taglineFr: row.cardTaglineFr,
      metaEn: row.cardMetaEn,
      metaFr: row.cardMetaFr,
      ctaEn: row.cardCtaEn,
      ctaFr: row.cardCtaFr,
      confirmedDateEn: row.confirmedDateEn,
      confirmedDateFr: row.confirmedDateFr,
    };
  } catch (error) {
    console.error('Community card: failed to load active announcement', error);
    return null;
  }
}

/** Computes anonymous aggregated option percentages for an event. */
export async function loadPublicPollSummary(
  eventId: string,
  options: CommunityPollOption[],
): Promise<PublicPollSummary> {
  const rows = await communityDb.communityPollResponse.findMany({
    where: { eventId },
    select: { selectedOptionIds: true },
  });
  return computePollSummary(
    options,
    rows.map((r) => r.selectedOptionIds),
  );
}

/**
 * Loads public /community page data plus ONLY the current visitor's own saved
 * poll response and registration (if authenticated or holding an HttpOnly token).
 */
export async function loadPublicCommunityPage(): Promise<PublicCommunityPageData> {
  const viewer = await communityViewer();
  let cookieToken: string | null = null;
  try {
    const raw = (await cookies()).get(COMMUNITY_COOKIE)?.value ?? '';
    if (/^[a-f0-9]{64}$/.test(raw)) cookieToken = raw;
  } catch {
    cookieToken = null;
  }

  let event: CommunityEventData | null = null;
  try {
    const row = await communityDb.communityEvent.findFirst({
      where: { published: true },
      orderBy: { updatedAt: 'desc' },
    });
    event = row ? toEventData(row) : null;
  } catch (error) {
    console.error('Community page: failed to load event, using default fallback', error);
    event = DEFAULT_COMMUNITY_EVENT;
  }

  let myPoll: MyPollSubmission | null = null;
  let myRegistration: MyCommunityRegistration | null = null;

  try {
    if (viewer) {
      const lowerEmail = viewer.email.toLowerCase();
      const [pollRow, memberRow] = await Promise.all([
        event
          ? communityDb.communityPollResponse.findFirst({
              where: {
                eventId: event.id,
                OR: [{ userId: viewer.id }, { email: lowerEmail }],
              },
            })
          : Promise.resolve(null),
        communityDb.communityMember.findFirst({
          where: { OR: [{ userId: viewer.id }, { email: lowerEmail }] },
        }),
      ]);
      if (pollRow) {
        myPoll = {
          name: pollRow.name,
          email: pollRow.email,
          selectedOptionIds: pollRow.selectedOptionIds,
          updatedAt: pollRow.updatedAt.toISOString(),
        };
      }
      if (memberRow) {
        myRegistration = {
          name: memberRow.name,
          email: memberRow.email,
          affiliation: memberRow.affiliation,
          interests: memberRow.interests,
          inviteConsent: memberRow.inviteConsent,
          updatedAt: memberRow.updatedAt.toISOString(),
        };
      }
    } else if (cookieToken) {
      const [pollRow, memberRow] = await Promise.all([
        event
          ? communityDb.communityPollResponse.findFirst({
              where: { eventId: event.id, editToken: cookieToken },
            })
          : Promise.resolve(null),
        communityDb.communityMember.findUnique({
          where: { editToken: cookieToken },
        }),
      ]);
      if (pollRow) {
        myPoll = {
          name: pollRow.name,
          email: pollRow.email,
          selectedOptionIds: pollRow.selectedOptionIds,
          updatedAt: pollRow.updatedAt.toISOString(),
        };
      }
      if (memberRow) {
        myRegistration = {
          name: memberRow.name,
          email: memberRow.email,
          affiliation: memberRow.affiliation,
          interests: memberRow.interests,
          inviteConsent: memberRow.inviteConsent,
          updatedAt: memberRow.updatedAt.toISOString(),
        };
      }
    }
  } catch (error) {
    console.error('Community page: could not load visitor response', error);
  }

  let pollSummary: PublicPollSummary | null = null;
  if (event && (myPoll !== null || !event.pollOpen)) {
    try {
      pollSummary = await loadPublicPollSummary(event.id, event.pollOptions);
    } catch (error) {
      console.error('Community page: could not load aggregated poll summary', error);
    }
  }

  return { event, viewer, myPoll, pollSummary, myRegistration };
}

/** Loads all announcements, aggregated + individual poll results, and registrations for administrators. */
export async function loadCommunityAdmin(): Promise<AdminCommunityDashboardData> {
  const [eventRows, memberRows] = await Promise.all([
    communityDb.communityEvent.findMany({
      orderBy: { updatedAt: 'desc' },
      include: {
        pollResponses: {
          orderBy: { updatedAt: 'desc' },
        },
      },
    }),
    communityDb.communityMember.findMany({
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  const events: AdminCommunityEventView[] = eventRows.map((row) => {
    const base = toEventData(row);
    const total = row.pollResponses.length;
    const tallies: AdminPollOptionTally[] = base.pollOptions.map((opt) => {
      const count = row.pollResponses.filter((r) => r.selectedOptionIds.includes(opt.id)).length;
      return {
        ...opt,
        count,
        percentage: total > 0 ? Math.round((count / total) * 100) : 0,
      };
    });
    const responses: AdminPollResponseRow[] = row.pollResponses.map((r) => ({
      id: r.id,
      name: r.name,
      email: r.email,
      selectedOptionIds: r.selectedOptionIds,
      updatedAt: r.updatedAt.toISOString(),
    }));
    return {
      ...base,
      totalResponses: total,
      tallies,
      responses,
    };
  });

  const members: AdminCommunityMemberRow[] = memberRows.map((m) => ({
    id: m.id,
    name: m.name,
    email: m.email,
    affiliation: m.affiliation,
    interests: m.interests,
    inviteConsent: m.inviteConsent,
    consentUpdatedAt: m.consentUpdatedAt.toISOString(),
    createdAt: m.createdAt.toISOString(),
    linkedAccount: Boolean(m.userId),
  }));

  return { events, members };
}
