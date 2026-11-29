import 'server-only';

// =============================================================================
// Workspace Q · grading (F7 step 1): server-side reads. Staff get every
// team's or student's grade; a student gets only their own mark, and only
// once staff have released the activity's marks.
// =============================================================================

import type { PrismaClient } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { markFor, readGrading, type GradingConfig, type RubricCriterion } from '@/lib/grading';

export const gradingDb = prisma as PrismaClient;

const nameOf = (u: { name: string | null } | null | undefined) => u?.name?.trim() || 'Unnamed';

export interface GradeView {
  mark: number | null;
  rubric: Record<string, string>;
  comment: string;
  /** Students receiving the mark, with names */
  members: { id: string; name: string }[];
  adjustments: { userId: string; name: string; mark: number; reason: string }[];
  gradedAt: string | null;
  gradedBy: string | null;
}

/** Staff: every grade of an activity, by owner key ("team:…" / "user:…"). */
export async function loadGrades(activityId: string): Promise<Map<string, GradeView>> {
  const grades = await gradingDb.activityGrade.findMany({
    where: { activityId },
    include: { adjustments: { include: { user: { select: { name: true } } }, orderBy: { createdAt: 'asc' } } },
  });
  const ids = new Set<string>();
  for (const g of grades) {
    g.memberIds.forEach((id) => ids.add(id));
    if (g.gradedById) ids.add(g.gradedById);
  }
  const users = new Map(
    (await gradingDb.user.findMany({ where: { id: { in: [...ids] } }, select: { id: true, name: true } })).map((u) => [u.id, nameOf(u)]),
  );
  return new Map(
    grades.map((g) => [
      g.ownerKey,
      {
        mark: g.mark,
        rubric: (g.rubric ?? {}) as Record<string, string>,
        comment: g.comment,
        members: g.memberIds.map((id) => ({ id, name: users.get(id) ?? 'Unnamed' })),
        adjustments: g.adjustments.map((a) => ({ userId: a.userId, name: nameOf(a.user), mark: a.mark, reason: a.reason })),
        gradedAt: g.gradedAt?.toISOString() ?? null,
        gradedBy: g.gradedById ? users.get(g.gradedById) ?? null : null,
      },
    ]),
  );
}

export interface MyGrade {
  mark: number | null;
  /** The team's mark when this student's own mark was adjusted */
  teamMark: number | null;
  reason: string | null;
  comment: string;
  /** The rubric with the levels picked (null when marked directly) */
  rubric: { criteria: RubricCriterion[]; picks: Record<string, string> } | null;
}

/** The released grade of this activity that is for this student, or null. */
export async function loadMyGrade(
  activity: { id: string; grading: unknown; gradesReleasedAt: Date | null },
  userId: string,
): Promise<MyGrade | null> {
  const grading = readGrading(activity.grading);
  if (!grading || !activity.gradesReleasedAt) return null;
  const grades = await gradingDb.activityGrade.findMany({
    where: { activityId: activity.id, OR: [{ memberIds: { has: userId } }, { adjustments: { some: { userId } } }] },
    include: { adjustments: true },
    orderBy: { updatedAt: 'desc' },
  });
  for (const g of grades) {
    const mine = markFor(g, userId);
    if (!mine) continue;
    if (mine.mark === null && !g.comment.trim()) continue; // nothing to show yet
    return {
      ...mine,
      comment: g.comment,
      rubric: grading.mode === 'rubric' ? { criteria: grading.criteria, picks: (g.rubric ?? {}) as Record<string, string> } : null,
    };
  }
  return null;
}

/** Class page (learner): the released mark of each activity, for this student. */
export async function loadMyMarks(offeringId: string, userId: string): Promise<Map<string, number>> {
  const grades = await gradingDb.activityGrade.findMany({
    where: {
      offeringId,
      activity: { visible: true, gradesReleasedAt: { not: null } },
      OR: [{ memberIds: { has: userId } }, { adjustments: { some: { userId } } }],
    },
    include: { adjustments: true, activity: { select: { grading: true } } },
  });
  const out = new Map<string, number>();
  for (const g of grades) {
    if (!readGrading(g.activity.grading)) continue; // grading switched off since
    const mine = markFor(g, userId);
    if (mine?.mark != null && !out.has(g.activityId)) out.set(g.activityId, mine.mark);
  }
  return out;
}

/** Class page (staff): how many teams or students have a mark, per activity. */
export async function loadGradedCounts(offeringId: string): Promise<Map<string, number>> {
  const grouped = await gradingDb.activityGrade.groupBy({
    by: ['activityId'],
    where: { offeringId, mark: { not: null } },
    _count: { _all: true },
  });
  return new Map(grouped.map((g) => [g.activityId, g._count._all]));
}

// -----------------------------------------------------------------------------
// Marks export (CSV): one row per student who received a mark
// -----------------------------------------------------------------------------

export interface MarkRow {
  student: string;
  email: string;
  team: string;
  mark: number | null;
  teamMark: number | null;
  reason: string;
  comment: string;
}

export async function marksForExport(activity: { id: string; offeringId: string }): Promise<MarkRow[]> {
  const grades = await gradingDb.activityGrade.findMany({
    where: { activityId: activity.id },
    include: { adjustments: true, team: { select: { name: true } } },
  });
  const ids = new Set<string>();
  for (const g of grades) {
    g.memberIds.forEach((id) => ids.add(id));
    g.adjustments.forEach((a) => ids.add(a.userId));
  }
  const users = new Map(
    (await gradingDb.user.findMany({ where: { id: { in: [...ids] } }, select: { id: true, name: true, email: true, deletedAt: true } })).map((u) => [u.id, u]),
  );
  const rows: MarkRow[] = [];
  for (const g of grades) {
    const people = new Set([...g.memberIds, ...g.adjustments.map((a) => a.userId)]);
    for (const userId of people) {
      const mine = markFor(g, userId);
      const u = users.get(userId);
      if (!mine || !u || u.deletedAt) continue;
      rows.push({
        student: nameOf(u),
        email: u.email,
        team: g.team?.name ?? '',
        mark: mine.mark,
        teamMark: mine.teamMark,
        reason: mine.reason ?? '',
        comment: g.comment,
      });
    }
  }
  return rows.sort((a, b) => a.team.localeCompare(b.team) || a.student.localeCompare(b.student));
}

/** One CSV line, Excel-friendly (all fields quoted). */
export function csvLine(values: (string | number | null)[]): string {
  return values.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',');
}

export type { GradingConfig };
