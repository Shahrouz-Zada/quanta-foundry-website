'use server';

// =============================================================================
// Workspace Q · peer review on activities: server actions. Staff set it up and
// pair teams; members of the reviewing team write, attach and submit the
// feedback. The reviewed team sees it as soon as it is submitted. Every action
// checks again who is asking.
// =============================================================================

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { localizeError } from '@/lib/server-messages-server';
import { audit, getClassViewer } from '@/lib/workspace-files-server';
import { attachableFiles, loadActivity } from '@/lib/workspace-activities-server';
import { zonedLocalToUtc } from '@/lib/workspace-materials';
import { loadGivingView, reviewDb as db, type GivingView } from '@/lib/peer-review-server';
import {
  MAX_REVIEW_FILES,
  MAX_REVIEW_LINKS,
  REVIEW_TEXT_MAX,
  activePeerReview,
  checkReviewLink,
  peerReviewApplies,
  peerReviewInputSchema,
  readReviewAnswers,
  reviewOpen,
  reviewProblems,
  ringPairs,
  workVisible,
  type ReviewAnswers,
} from '@/lib/peer-review';

export type PeerReviewResult = { ok: true; review?: GivingView | null } | { ok: false; error: string; problems?: string[] };

class UserError extends Error {}

function failEn(error: unknown): { ok: false; error: string } {
  if (error instanceof UserError) return { ok: false, error: error.message };
  if (error instanceof z.ZodError) return { ok: false, error: error.issues[0]?.message ?? 'Invalid input.' };
  const code = (error as { code?: unknown } | null)?.code;
  if (code === 'P2025') return { ok: false, error: 'This item no longer exists. Refresh the page.' };
  console.error('Peer review action failed:', error);
  return { ok: false, error: 'Something went wrong. Please try again.' };
}

async function fail(error: unknown): Promise<{ ok: false; error: string }> {
  const result = failEn(error);
  return { ...result, error: await localizeError(result.error) };
}

const id = z.string().min(1).max(64);

function refresh(offeringId: string, activityId: string) {
  revalidatePath(`/workspace-q/${offeringId}/activities/${activityId}`);
}

// -----------------------------------------------------------------------------
// Staff: settings and pairs
// -----------------------------------------------------------------------------

async function staffActivity(activityId: string) {
  const activity = await loadActivity(activityId);
  if (!activity) throw new UserError('This activity no longer exists. Refresh the page.');
  const check = await getClassViewer(activity.offeringId);
  if (check.status !== 'ok' || check.viewer.role !== 'staff') throw new UserError('You don’t have permission to do this.');
  if (!peerReviewApplies(activity)) throw new UserError('Peer review is for team activities (not quizzes or card sorts).');
  return { activity, user: check.user };
}

/** Turns peer review on or off for a team activity, with its questions and review deadline (Paris time). */
export async function savePeerReviewSettings(input: { activityId: string; settings: unknown; dueAt: string | null }): Promise<PeerReviewResult> {
  try {
    const data = z.object({ activityId: id, settings: z.unknown(), dueAt: z.string().max(40).nullable() }).parse(input);
    const { activity, user } = await staffActivity(data.activityId);
    const settings = peerReviewInputSchema.parse(data.settings);
    if (new Set(settings.questions.map((q) => q.id)).size !== settings.questions.length) throw new UserError('Invalid question.');
    let dueAt: Date | null = null;
    if (data.dueAt) {
      dueAt = zonedLocalToUtc(data.dueAt);
      if (!dueAt) throw new UserError('Please choose a valid date.');
    }
    const stored = {
      ...settings,
      instructionsEn: settings.instructionsEn.trim(),
      instructionsFr: settings.instructionsFr?.trim() || null,
      questions: settings.questions.map((q) => ({ id: q.id, labelEn: q.labelEn.trim(), labelFr: q.labelFr?.trim() || null })),
      dueAt: dueAt?.toISOString() ?? null,
    };
    await db.activity.update({ where: { id: activity.id }, data: { peerReview: stored } });
    await audit(db, {
      offeringId: activity.offeringId, actorId: user.id, action: 'activity.peer_review', entity: 'Activity', entityId: activity.id,
      details: { enabled: stored.enabled, opens: stored.opens, dueAt: stored.dueAt },
    });
    refresh(activity.offeringId, activity.id);
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

/** "Each team reviews the next one", in the class's team order. Pairs that exist are kept. */
export async function ringReviewPairs(input: { activityId: string }): Promise<PeerReviewResult> {
  try {
    const data = z.object({ activityId: id }).parse(input);
    const { activity, user } = await staffActivity(data.activityId);
    const teams = await db.team.findMany({ where: { offeringId: activity.offeringId }, orderBy: [{ order: 'asc' }, { createdAt: 'asc' }], select: { id: true } });
    const pairs = ringPairs(teams.map((t) => t.id));
    if (pairs.length === 0) throw new UserError('You need at least two teams.');
    await db.peerReview.createMany({
      data: pairs.map(([reviewerTeamId, reviewedTeamId]) => ({ activityId: activity.id, offeringId: activity.offeringId, reviewerTeamId, reviewedTeamId })),
      skipDuplicates: true,
    });
    await audit(db, { offeringId: activity.offeringId, actorId: user.id, action: 'review.pairs', entity: 'Activity', entityId: activity.id, details: { ring: pairs.length } });
    refresh(activity.offeringId, activity.id);
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

export async function addReviewPair(input: { activityId: string; reviewerTeamId: string; reviewedTeamId: string }): Promise<PeerReviewResult> {
  try {
    const data = z.object({ activityId: id, reviewerTeamId: id, reviewedTeamId: id }).parse(input);
    const { activity, user } = await staffActivity(data.activityId);
    if (data.reviewerTeamId === data.reviewedTeamId) throw new UserError('A team can’t review its own work.');
    const count = await db.team.count({ where: { offeringId: activity.offeringId, id: { in: [data.reviewerTeamId, data.reviewedTeamId] } } });
    if (count !== 2) throw new UserError('This team no longer exists. Refresh the page.');
    const exists = await db.peerReview.findUnique({
      where: { activityId_reviewerTeamId_reviewedTeamId: { activityId: activity.id, reviewerTeamId: data.reviewerTeamId, reviewedTeamId: data.reviewedTeamId } },
    });
    if (exists) throw new UserError('This pair already exists.');
    const review = await db.peerReview.create({
      data: { activityId: activity.id, offeringId: activity.offeringId, reviewerTeamId: data.reviewerTeamId, reviewedTeamId: data.reviewedTeamId },
    });
    await audit(db, { offeringId: activity.offeringId, actorId: user.id, action: 'review.pair.add', entity: 'Activity', entityId: activity.id, details: { reviewId: review.id } });
    refresh(activity.offeringId, activity.id);
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

/** Removes a pair whose review wasn't submitted (a draft goes with it). Submitted feedback is kept. */
export async function removeReviewPair(input: { reviewId: string }): Promise<PeerReviewResult> {
  try {
    const data = z.object({ reviewId: id }).parse(input);
    const review = await db.peerReview.findUnique({ where: { id: data.reviewId } });
    if (!review) throw new UserError('This item no longer exists. Refresh the page.');
    const { activity, user } = await staffActivity(review.activityId);
    if (review.submittedAt) throw new UserError('This review was already submitted, so the pair can’t be removed.');
    await db.peerReview.delete({ where: { id: review.id } });
    await audit(db, { offeringId: activity.offeringId, actorId: user.id, action: 'review.pair.remove', entity: 'Activity', entityId: activity.id, details: { reviewId: review.id } });
    refresh(activity.offeringId, activity.id);
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

// -----------------------------------------------------------------------------
// Reviewers: write, attach, submit
// -----------------------------------------------------------------------------

/** A member of the reviewing team, for a published activity with peer review on. With `write`, also while it is open. */
async function requireReviewer(reviewId: string, write: boolean) {
  const review = await db.peerReview.findUnique({ where: { id: reviewId } });
  if (!review) throw new UserError('This item no longer exists. Refresh the page.');
  const activity = await loadActivity(review.activityId);
  if (!activity) throw new UserError('This activity no longer exists.');
  const check = await getClassViewer(activity.offeringId);
  const settings = activePeerReview(activity);
  if (check.status !== 'ok' || check.viewer.role !== 'learner' || check.viewer.teamId !== review.reviewerTeamId || !activity.visible || !settings) {
    throw new UserError('You don’t have permission to do this.');
  }
  if (write) {
    if (!reviewOpen(settings)) throw new UserError('The review deadline has passed; the feedback can no longer change.');
    const sub = await db.activitySubmission.findUnique({
      where: { activityId_ownerKey: { activityId: activity.id, ownerKey: `team:${review.reviewedTeamId}` } },
      select: { submittedAt: true },
    });
    if (!workVisible(settings, activity.dueAt, sub?.submittedAt ?? null)) throw new UserError('Their work is not available to review yet.');
  }
  return { review, activity, settings, viewer: check.viewer, user: check.user };
}

/** One change to a review's draft, one save at a time per review. */
async function changeReview(reviewId: string, userId: string, change: (a: ReviewAnswers, tx: Parameters<Parameters<typeof db.$transaction>[0]>[0]) => Promise<ReviewAnswers>) {
  await db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`review:${reviewId}`}))`;
    const current = await tx.peerReview.findUniqueOrThrow({ where: { id: reviewId } });
    const next = await change(readReviewAnswers(current.answers), tx);
    await tx.peerReview.update({ where: { id: reviewId }, data: { answers: next as object, lastSavedAt: new Date(), lastSavedById: userId } });
  });
}

const saveSchema = z.object({
  reviewId: id,
  values: z.record(z.string(), z.string().max(REVIEW_TEXT_MAX, 'That text is too long.')).optional(),
  links: z.array(z.object({ url: z.string().max(2100), title: z.string().trim().max(200, 'That name is too long.') })).max(MAX_REVIEW_LINKS, `At most ${MAX_REVIEW_LINKS} links.`).optional(),
});

/** Autosave: only the answers that changed; links are sent as a whole list. */
export async function saveReview(input: z.input<typeof saveSchema>): Promise<PeerReviewResult> {
  try {
    const data = saveSchema.parse(input);
    const { review, activity, settings, viewer, user } = await requireReviewer(data.reviewId, true);
    const known = new Set(settings.questions.map((q) => q.id));
    let links: ReviewAnswers['links'] | undefined;
    if (data.links) {
      if (!settings.links) throw new UserError('Links are not part of this review.');
      links = data.links.map((l) => {
        const checked = checkReviewLink(l.url);
        if (!checked.ok) throw new UserError(checked.error);
        return { url: checked.url, title: l.title };
      });
    }
    await changeReview(review.id, user.id, async (a) => ({
      ...a,
      values: { ...a.values, ...Object.fromEntries(Object.entries(data.values ?? {}).filter(([k]) => known.has(k))) },
      ...(links ? { links } : {}),
    }));
    return { ok: true, review: await loadGivingView(activity, viewer, review.id) };
  } catch (error) {
    return fail(error);
  }
}

/** Attaches one of the reviewing team's files to the feedback. */
export async function attachReviewFile(input: { reviewId: string; fileId: string }): Promise<PeerReviewResult> {
  try {
    const data = z.object({ reviewId: id, fileId: id }).parse(input);
    const { review, activity, settings, viewer, user } = await requireReviewer(data.reviewId, true);
    if (!settings.files) throw new UserError('Files are not part of this review.');
    const file = (await attachableFiles(activity.offeringId, viewer, 'TEAM')).find((f) => f.fileId === data.fileId);
    if (!file) throw new UserError('You can only attach your own files (or your team’s, for a team activity).');
    await changeReview(review.id, user.id, async (a, tx) => {
      if (a.files.some((f) => f.versionId === file.versionId)) return a;
      const others = a.files.filter((f) => f.fileId !== file.fileId);
      if (others.length >= MAX_REVIEW_FILES) throw new UserError(`This question takes up to ${MAX_REVIEW_FILES} files.`);
      await tx.peerReviewFile.upsert({
        where: { reviewId_fileVersionId: { reviewId: review.id, fileVersionId: file.versionId } },
        create: { reviewId: review.id, fileVersionId: file.versionId },
        update: {},
      });
      return { ...a, files: [...others, { fileId: file.fileId, versionId: file.versionId, fileName: file.fileName }] };
    });
    await cleanReviewFiles(review.id);
    return { ok: true, review: await loadGivingView(activity, viewer, review.id) };
  } catch (error) {
    return fail(error);
  }
}

export async function detachReviewFile(input: { reviewId: string; versionId: string }): Promise<PeerReviewResult> {
  try {
    const data = z.object({ reviewId: id, versionId: id }).parse(input);
    const { review, activity, viewer, user } = await requireReviewer(data.reviewId, true);
    await changeReview(review.id, user.id, async (a) => ({ ...a, files: a.files.filter((f) => f.versionId !== data.versionId) }));
    await cleanReviewFiles(review.id);
    return { ok: true, review: await loadGivingView(activity, viewer, review.id) };
  } catch (error) {
    return fail(error);
  }
}

/** Keeps the "attached" records to the versions the draft or the shared feedback uses (so those files can't be deleted). */
async function cleanReviewFiles(reviewId: string) {
  const r = await db.peerReview.findUnique({ where: { id: reviewId }, select: { answers: true, shared: true } });
  if (!r) return;
  const used = [...readReviewAnswers(r.answers).files, ...readReviewAnswers(r.shared).files].map((f) => f.versionId);
  await db.peerReviewFile.deleteMany({ where: { reviewId, fileVersionId: { notIn: used } } });
}

/** Sends the feedback: the reviewed team sees it at once. Can be changed and sent again until the review deadline. */
export async function submitReview(input: { reviewId: string }): Promise<PeerReviewResult> {
  try {
    const data = z.object({ reviewId: id }).parse(input);
    const { review, activity, settings, viewer, user } = await requireReviewer(data.reviewId, true);
    const answers = readReviewAnswers(review.answers);
    const problems = reviewProblems(settings, answers);
    if (problems.length > 0) return { ok: false, error: await localizeError('Please answer every question before sending your review.'), problems };
    const now = new Date();
    await db.peerReview.update({ where: { id: review.id }, data: { shared: answers as object, submittedAt: now, lastSavedById: user.id } });
    await cleanReviewFiles(review.id);
    await audit(db, {
      offeringId: activity.offeringId, actorId: user.id, action: 'review.submit', entity: 'Activity', entityId: activity.id,
      details: { reviewId: review.id, late: settings.dueAt ? now > new Date(settings.dueAt) : false },
    });
    refresh(activity.offeringId, activity.id);
    return { ok: true, review: await loadGivingView(activity, viewer, review.id) };
  } catch (error) {
    return fail(error);
  }
}

/** The page polls this to pick up what teammates wrote. */
export async function getReview(input: { reviewId: string }): Promise<PeerReviewResult> {
  try {
    const data = z.object({ reviewId: id }).parse(input);
    const { review, activity, viewer } = await requireReviewer(data.reviewId, false);
    return { ok: true, review: await loadGivingView(activity, viewer, review.id) };
  } catch (error) {
    return fail(error);
  }
}
