'use server';

// =============================================================================
// Workspace Q · grading (F7 step 1): server actions, staff only. Set how an
// activity is marked, save a team's or student's grade (mark out of 20,
// rubric picks, comment, who receives it, individual adjustments), and
// release the marks to students. Every action checks again who is asking.
// =============================================================================

import { revalidatePath } from 'next/cache';
import { localizeError } from '@/lib/server-messages-server';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { audit, getClassViewer } from '@/lib/workspace-files-server';
import { activitiesDb as db, loadActivity } from '@/lib/workspace-activities-server';
import {
  MAX_COMMENT,
  MAX_REASON,
  cleanPicks,
  gradingSchema,
  isValidMark,
  readGrading,
  roundMark,
} from '@/lib/grading';

export type GradingResult = { ok: true } | { ok: false; error: string };

class UserError extends Error {}

function failEn(error: unknown): { ok: false; error: string } {
  if (error instanceof UserError) return { ok: false, error: error.message };
  if (error instanceof z.ZodError) return { ok: false, error: error.issues[0]?.message ?? 'Invalid input.' };
  console.error('Workspace grading action failed:', error);
  return { ok: false, error: 'Something went wrong. Please try again.' };
}

/** The refusal in the visitor's language (messages are written in English, see lib/server-messages.ts). */
async function fail(error: unknown): Promise<{ ok: false; error: string }> {
  const result = failEn(error);
  return { ...result, error: await localizeError(result.error) };
}

const id = z.string().min(1).max(64);

async function staffActivity(activityId: string) {
  const activity = await loadActivity(activityId);
  if (!activity) throw new UserError('This activity no longer exists. Refresh the page.');
  const check = await getClassViewer(activity.offeringId);
  if (check.status !== 'ok' || check.viewer.role !== 'staff') throw new UserError('You don’t have permission to do this.');
  return { activity, user: check.user };
}

function refresh(offeringId: string, activityId: string) {
  revalidatePath(`/workspace-q/${offeringId}`);
  revalidatePath(`/workspace-q/${offeringId}/activities/${activityId}`);
}

// -----------------------------------------------------------------------------
// How the activity is marked
// -----------------------------------------------------------------------------

export async function setGrading(input: { activityId: string; grading: unknown }): Promise<GradingResult> {
  try {
    const data = z.object({ activityId: id, grading: z.unknown() }).parse(input);
    const { activity, user } = await staffActivity(data.activityId);
    let grading: z.output<typeof gradingSchema> | null = null;
    if (data.grading !== null) {
      grading = gradingSchema.parse(data.grading);
      if (grading.mode === 'direct') grading = { mode: 'direct', criteria: [] };
    } else if ((await db.activityGrade.count({ where: { activityId: activity.id } })) > 0) {
      throw new UserError('Marks have already been given for this activity. Clear them before turning grading off.');
    }
    await db.activity.update({
      where: { id: activity.id },
      data: grading ? { grading } : { grading: Prisma.DbNull, gradesReleasedAt: null },
    });
    await audit(db, {
      offeringId: activity.offeringId, actorId: user.id, action: 'grading.setup', entity: 'Activity', entityId: activity.id,
      details: grading ? { mode: grading.mode, criteria: grading.criteria.length } : { mode: 'off' },
    });
    refresh(activity.offeringId, activity.id);
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

// -----------------------------------------------------------------------------
// One team's (or student's) grade
// -----------------------------------------------------------------------------

const ownerKey = z.string().regex(/^(team|user):[A-Za-z0-9_-]{1,64}$/, 'Invalid team or student.');

const saveSchema = z.object({
  activityId: id,
  ownerKey,
  mark: z.number().nullable(),
  rubric: z.record(z.string(), z.string()).optional().default({}),
  comment: z.string().max(MAX_COMMENT, `The comment is too long (at most ${MAX_COMMENT} characters).`).optional().default(''),
  recipients: z.array(id).max(50).optional().default([]),
  adjustments: z
    .array(
      z.object({
        userId: id,
        mark: z.number(),
        reason: z.string().trim().min(1, 'Give a short reason for each adjusted mark (the student sees it).').max(MAX_REASON, `A reason is too long (at most ${MAX_REASON} characters).`),
      }),
    )
    .max(50)
    .optional()
    .default([]),
});

export async function saveGrade(input: z.input<typeof saveSchema>): Promise<GradingResult> {
  try {
    const data = saveSchema.parse(input);
    const { activity, user } = await staffActivity(data.activityId);
    const grading = readGrading(activity.grading);
    if (!grading) throw new UserError('This activity isn’t graded. Turn on grading in its settings first.');
    if (data.mark !== null && !isValidMark(roundMark(data.mark))) throw new UserError('Enter a mark between 0 and 20.');
    const mark = data.mark === null ? null : roundMark(data.mark);

    // Whose grade is this? A team of this class, or a student of this class (or one who answered it).
    const [kind, ownerId] = data.ownerKey.split(':') as ['team' | 'user', string];
    if ((kind === 'team') !== (activity.submitter === 'TEAM')) throw new UserError('Invalid team or student.');
    const existing = await db.activityGrade.findUnique({ where: { activityId_ownerKey: { activityId: activity.id, ownerKey: data.ownerKey } } });
    let recipients: string[];
    if (kind === 'team') {
      const team = await db.team.findUnique({ where: { id: ownerId }, include: { members: { select: { userId: true } } } });
      if (!team || team.offeringId !== activity.offeringId) throw new UserError('This team no longer exists. Refresh the page.');
      // Who may receive a team mark: today's members, and those who received it before.
      const allowed = new Set([...team.members.map((m) => m.userId), ...(existing?.memberIds ?? [])]);
      recipients = [...new Set(data.recipients)];
      if (recipients.some((r) => !allowed.has(r))) throw new UserError('Someone in the list is no longer in this team. Refresh the page.');
    } else {
      const enrolled = await db.enrollment.findFirst({ where: { offeringId: activity.offeringId, userId: ownerId, role: 'LEARNER' } });
      const answered = await db.activitySubmission.count({ where: { activityId: activity.id, ownerKey: data.ownerKey } });
      if (!enrolled && !answered && !existing) throw new UserError('This student is no longer in the class. Refresh the page.');
      recipients = [ownerId];
    }

    const adjustments = kind === 'team' ? data.adjustments : [];
    const seen = new Set<string>();
    for (const a of adjustments) {
      if (!recipients.includes(a.userId)) throw new UserError('An adjusted mark is for a student who doesn’t receive this mark.');
      if (seen.has(a.userId)) throw new UserError('A student has two adjusted marks.');
      seen.add(a.userId);
      if (!isValidMark(roundMark(a.mark))) throw new UserError('Adjusted marks must be between 0 and 20.');
    }

    const rubric = grading.mode === 'rubric' ? cleanPicks(grading.criteria, data.rubric) : {};
    const comment = data.comment.trim();
    const empty = mark === null && !comment && Object.keys(rubric).length === 0 && adjustments.length === 0;

    await db.$transaction(async (tx) => {
      if (empty) {
        if (existing) await tx.activityGrade.delete({ where: { id: existing.id } });
      } else {
        const grade = await tx.activityGrade.upsert({
          where: { activityId_ownerKey: { activityId: activity.id, ownerKey: data.ownerKey } },
          create: {
            activityId: activity.id, offeringId: activity.offeringId, ownerKey: data.ownerKey,
            teamId: kind === 'team' ? ownerId : null, userId: kind === 'user' ? ownerId : null,
            mark, rubric, comment, memberIds: recipients, gradedById: user.id, gradedAt: new Date(),
          },
          update: { mark, rubric, comment, memberIds: recipients, gradedById: user.id, gradedAt: new Date() },
        });
        await tx.activityGradeAdjustment.deleteMany({ where: { gradeId: grade.id, userId: { notIn: adjustments.map((a) => a.userId) } } });
        for (const a of adjustments) {
          await tx.activityGradeAdjustment.upsert({
            where: { gradeId_userId: { gradeId: grade.id, userId: a.userId } },
            create: { gradeId: grade.id, userId: a.userId, mark: roundMark(a.mark), reason: a.reason, createdById: user.id },
            update: { mark: roundMark(a.mark), reason: a.reason, createdById: user.id },
          });
        }
      }
      await audit(tx, {
        offeringId: activity.offeringId, actorId: user.id, action: empty ? 'grade.clear' : 'grade.save', entity: 'ActivityGrade',
        entityId: existing?.id ?? activity.id,
        details: { activityId: activity.id, ownerKey: data.ownerKey, mark, recipients: recipients.length, adjusted: adjustments.length, released: activity.gradesReleasedAt !== null },
      });
    });
    refresh(activity.offeringId, activity.id);
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

export async function clearGrade(input: { activityId: string; ownerKey: string }): Promise<GradingResult> {
  return saveGrade({ activityId: input.activityId, ownerKey: input.ownerKey, mark: null, rubric: {}, comment: '', recipients: [], adjustments: [] });
}

// -----------------------------------------------------------------------------
// Release
// -----------------------------------------------------------------------------

export async function setGradesReleased(input: { activityId: string; released: boolean }): Promise<GradingResult> {
  try {
    const data = z.object({ activityId: id, released: z.boolean() }).parse(input);
    const { activity, user } = await staffActivity(data.activityId);
    if (!readGrading(activity.grading)) throw new UserError('This activity isn’t graded.');
    await db.activity.update({ where: { id: activity.id }, data: { gradesReleasedAt: data.released ? new Date() : null } });
    await audit(db, {
      offeringId: activity.offeringId, actorId: user.id, action: data.released ? 'grade.release' : 'grade.unrelease', entity: 'Activity', entityId: activity.id,
      details: { graded: await db.activityGrade.count({ where: { activityId: activity.id, mark: { not: null } } }) },
    });
    refresh(activity.offeringId, activity.id);
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}
