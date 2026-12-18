import 'server-only';

// =============================================================================
// Workspace Q · peer review on activities: reading reviews for the page (a
// student's team: the reviews it writes and the feedback it receives; staff:
// every pair), and the one extra file rule: a team may open the exact file
// versions it was given to review, and the files attached to feedback it
// received. See lib/peer-review.ts for the rules.
// =============================================================================

import type { PrismaClient } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import type { FileViewer } from '@/lib/workspace-files';
import { readAnswers, type Answers } from '@/lib/workspace-activities';
import { attachableFiles, type AttachableFile, type LoadedActivity } from '@/lib/workspace-activities-server';
import { threadStats } from '@/lib/discussions-server';
import {
  activePeerReview,
  readPeerReview,
  readReviewAnswers,
  reviewOpen,
  reviewStatus,
  reviewThreadKey,
  workVisible,
  type PeerReviewSettings,
  type ReviewAnswers,
  type ReviewStatus,
} from '@/lib/peer-review';

export const reviewDb = prisma as PrismaClient;

const nameOf = (u: { name: string | null } | null | undefined) => u?.name?.trim() || null;

export interface ThreadInfo {
  key: string;
  total: number;
  unread: number;
}

export interface GivingView {
  reviewId: string;
  reviewedTeam: { id: string; name: string };
  /** The other team's submitted answer, once reviewers may see it */
  work: { visible: boolean; submitted: boolean; answers: Answers | null; submittedAt: string | null };
  draft: ReviewAnswers;
  status: ReviewStatus;
  submittedAt: string | null;
  lastSavedAt: string | null;
  lastSavedBy: string | null;
  thread: ThreadInfo;
}

export interface ReceivedView {
  reviewId: string;
  reviewerTeam: { id: string; name: string };
  feedback: ReviewAnswers;
  submittedAt: string;
  thread: ThreadInfo;
}

export interface StudentPeerReview {
  settings: PeerReviewSettings;
  /** Reviewers can still write (review deadline not passed) */
  open: boolean;
  giving: GivingView[];
  received: ReceivedView[];
  /** Teams that will review this team's work but haven't submitted yet */
  awaiting: string[];
  /** The team's files that can be attached to its feedback */
  attachable: AttachableFile[];
}

/** A student's view: the reviews their team writes and the feedback it received (submitted reviews only). */
export async function loadStudentPeerReview(activity: LoadedActivity, viewer: FileViewer, now = new Date()): Promise<StudentPeerReview | null> {
  const settings = activePeerReview(activity);
  if (!settings || viewer.role !== 'learner' || !viewer.teamId || !activity.visible) return null;
  const reviews = await reviewDb.peerReview.findMany({
    where: { activityId: activity.id, OR: [{ reviewerTeamId: viewer.teamId }, { reviewedTeamId: viewer.teamId }] },
    include: { reviewerTeam: { select: { id: true, name: true } }, reviewedTeam: { select: { id: true, name: true, order: true } } },
    orderBy: { createdAt: 'asc' },
  });
  const giving = reviews.filter((r) => r.reviewerTeamId === viewer.teamId);
  const toMe = reviews.filter((r) => r.reviewedTeamId === viewer.teamId);
  const received = toMe.filter((r) => r.shared && r.submittedAt);
  const subs = await reviewDb.activitySubmission.findMany({
    where: { activityId: activity.id, ownerKey: { in: giving.map((r) => `team:${r.reviewedTeamId}`) } },
    select: { ownerKey: true, answers: true, submittedAt: true },
  });
  const savers = new Map(
    (await reviewDb.user.findMany({ where: { id: { in: giving.map((r) => r.lastSavedById).filter((v): v is string => !!v) } }, select: { id: true, name: true } })).map((u) => [u.id, nameOf(u)]),
  );
  const stats = await threadStats(viewer.userId, [...giving, ...received].map((r) => reviewThreadKey(r.id)));
  const thread = (id: string): ThreadInfo => ({ key: reviewThreadKey(id), ...(stats.get(reviewThreadKey(id)) ?? { total: 0, unread: 0 }) });
  if (giving.length === 0 && toMe.length === 0) return null;
  return {
    settings,
    open: reviewOpen(settings, now),
    giving: giving.map((r) => {
      const sub = subs.find((s) => s.ownerKey === `team:${r.reviewedTeamId}`) ?? null;
      const visible = workVisible(settings, activity.dueAt, sub?.submittedAt ?? null, now);
      return {
        reviewId: r.id,
        reviewedTeam: { id: r.reviewedTeam.id, name: r.reviewedTeam.name },
        work: { visible, submitted: !!sub?.submittedAt, answers: visible && sub ? readAnswers(sub.answers) : null, submittedAt: visible ? sub?.submittedAt?.toISOString() ?? null : null },
        draft: readReviewAnswers(r.answers),
        status: reviewStatus(r, settings.dueAt),
        submittedAt: r.submittedAt?.toISOString() ?? null,
        lastSavedAt: r.lastSavedAt?.toISOString() ?? null,
        lastSavedBy: r.lastSavedById ? savers.get(r.lastSavedById) ?? null : null,
        thread: thread(r.id),
      };
    }),
    received: received.map((r) => ({
      reviewId: r.id,
      reviewerTeam: { id: r.reviewerTeam.id, name: r.reviewerTeam.name },
      feedback: readReviewAnswers(r.shared),
      submittedAt: (r.submittedAt ?? r.updatedAt).toISOString(),
      thread: thread(r.id),
    })),
    awaiting: toMe.filter((r) => !r.shared || !r.submittedAt).map((r) => r.reviewerTeam.name),
    attachable: settings.files && giving.length > 0 ? await attachableFiles(activity.offeringId, viewer, 'TEAM') : [],
  };
}

/** One review as reviewers see it (polling while teammates write). */
export async function loadGivingView(activity: LoadedActivity, viewer: FileViewer, reviewId: string): Promise<GivingView | null> {
  const view = await loadStudentPeerReview(activity, viewer);
  return view?.giving.find((g) => g.reviewId === reviewId) ?? null;
}

export interface StaffReviewRow {
  reviewId: string;
  reviewer: { id: string; name: string };
  reviewed: { id: string; name: string };
  status: ReviewStatus;
  draft: ReviewAnswers;
  shared: ReviewAnswers | null;
  submittedAt: string | null;
  lastSavedAt: string | null;
  lastSavedBy: string | null;
  thread: ThreadInfo;
}

export interface StaffPeerReview {
  settings: PeerReviewSettings | null;
  teams: { id: string; name: string }[];
  rows: StaffReviewRow[];
}

/** Staff: the settings, the class's teams and every pair with its review. */
export async function loadStaffPeerReview(activity: LoadedActivity, userId: string): Promise<StaffPeerReview> {
  const settings = readPeerReview(activity.peerReview);
  const [teams, reviews] = await Promise.all([
    reviewDb.team.findMany({ where: { offeringId: activity.offeringId }, orderBy: [{ order: 'asc' }, { createdAt: 'asc' }], select: { id: true, name: true } }),
    reviewDb.peerReview.findMany({
      where: { activityId: activity.id },
      include: { reviewerTeam: { select: { id: true, name: true, order: true } }, reviewedTeam: { select: { id: true, name: true } } },
      orderBy: [{ reviewerTeam: { order: 'asc' } }, { createdAt: 'asc' }],
    }),
  ]);
  const savers = new Map(
    (await reviewDb.user.findMany({ where: { id: { in: reviews.map((r) => r.lastSavedById).filter((v): v is string => !!v) } }, select: { id: true, name: true } })).map((u) => [u.id, nameOf(u)]),
  );
  const stats = await threadStats(userId, reviews.map((r) => reviewThreadKey(r.id)));
  return {
    settings,
    teams,
    rows: reviews.map((r) => ({
      reviewId: r.id,
      reviewer: { id: r.reviewerTeam.id, name: r.reviewerTeam.name },
      reviewed: { id: r.reviewedTeam.id, name: r.reviewedTeam.name },
      status: reviewStatus(r, settings?.dueAt ?? null),
      draft: readReviewAnswers(r.answers),
      shared: r.shared ? readReviewAnswers(r.shared) : null,
      submittedAt: r.submittedAt?.toISOString() ?? null,
      lastSavedAt: r.lastSavedAt?.toISOString() ?? null,
      lastSavedBy: r.lastSavedById ? savers.get(r.lastSavedById) ?? null : null,
      thread: { key: reviewThreadKey(r.id), ...(stats.get(reviewThreadKey(r.id)) ?? { total: 0, unread: 0 }) },
    })),
  };
}

/**
 * The one extra way a student may open a file version they couldn't
 * otherwise see: (1) it is attached to the submitted answer of a team their
 * team reviews (once reviewers may see that work), or (2) it is attached to
 * feedback their team received (as submitted). Exactly that version only.
 */
export async function canReadForPeerReview(viewer: FileViewer, versionId: string, now = new Date()): Promise<boolean> {
  if (viewer.role !== 'learner' || !viewer.teamId) return false;
  const teamId = viewer.teamId;
  const attached = await reviewDb.activitySubmissionFile.findMany({
    where: { fileVersionId: versionId, submission: { submittedAt: { not: null }, teamId: { not: null } } },
    select: {
      submission: {
        select: {
          teamId: true,
          submittedAt: true,
          answers: true,
          activity: {
            select: { id: true, kind: true, submitter: true, visible: true, dueAt: true, peerReview: true, peerReviews: { where: { reviewerTeamId: teamId }, select: { reviewedTeamId: true } } },
          },
        },
      },
    },
  });
  for (const { submission: s } of attached) {
    const settings = activePeerReview(s.activity);
    if (!settings || !s.activity.visible) continue;
    if (!s.activity.peerReviews.some((p) => p.reviewedTeamId === s.teamId)) continue;
    if (!workVisible(settings, s.activity.dueAt, s.submittedAt, now)) continue;
    if ((readAnswers(s.answers).files ?? []).some((f) => f.versionId === versionId)) return true;
  }
  const received = await reviewDb.peerReview.findMany({
    where: { reviewedTeamId: teamId, submittedAt: { not: null }, files: { some: { fileVersionId: versionId } } },
    select: { shared: true, activity: { select: { kind: true, submitter: true, visible: true, peerReview: true } } },
  });
  return received.some((r) => r.activity.visible && activePeerReview(r.activity) !== null && readReviewAnswers(r.shared).files.some((f) => f.versionId === versionId));
}
