// =============================================================================
// Workspace Q · grading (spec F7, step 1): pure rules, no I/O.
// How an activity is marked (a mark out of 20, or a rubric whose total is
// scaled to 20), what a saved grade may contain, and which mark a student
// gets from a team grade. Marks are always out of 20.
// =============================================================================

import { z } from 'zod';

export const MARK_MAX = 20;
export const MAX_CRITERIA = 12;
export const MAX_LEVELS = 6;
export const MAX_COMMENT = 5000;
export const MAX_REASON = 300;

const itemId = z.string().regex(/^[a-z0-9]{1,24}$/, 'Invalid item id.');

export const levelSchema = z.object({
  id: itemId,
  label: z.string().trim().min(1, 'Every level needs a name, e.g. “Good”.').max(120, 'A level name is too long.'),
  points: z.number().min(0, 'Points can’t be negative.').max(100, 'At most 100 points per level.'),
  description: z.string().trim().max(500, 'A level description is too long.').optional().transform((v) => v || undefined),
});
export interface RubricLevel {
  id: string;
  label: string;
  points: number;
  description?: string;
}

export const criterionSchema = z.object({
  id: itemId,
  title: z.string().trim().min(1, 'Every criterion needs a title, e.g. “Analysis”.').max(200, 'A criterion title is too long.'),
  levels: z.array(levelSchema).min(2, 'A criterion needs at least two levels.').max(MAX_LEVELS, `At most ${MAX_LEVELS} levels per criterion.`),
});
export interface RubricCriterion {
  id: string;
  title: string;
  levels: RubricLevel[];
}

export const gradingSchema = z
  .object({
    mode: z.enum(['direct', 'rubric']),
    criteria: z.array(criterionSchema).max(MAX_CRITERIA, `At most ${MAX_CRITERIA} criteria.`).optional().default([]),
  })
  .refine((g) => g.mode === 'direct' || g.criteria.length > 0, 'Add at least one criterion, or mark out of 20 directly.')
  .refine((g) => g.mode === 'direct' || rubricMax(g.criteria) > 0, 'The rubric’s highest levels must be worth more than 0 points.')
  .refine((g) => new Set(g.criteria.map((c) => c.id)).size === g.criteria.length, 'Two criteria have the same id.');
export interface GradingConfig {
  mode: 'direct' | 'rubric';
  criteria: RubricCriterion[];
}

/** Activity.grading as stored: null (not graded) or a valid config. Anything broken reads as "mark out of 20". */
export function readGrading(raw: unknown): GradingConfig | null {
  if (raw === null || raw === undefined) return null;
  const parsed = gradingSchema.safeParse(raw);
  return parsed.success ? parsed.data : { mode: 'direct', criteria: [] };
}

// -----------------------------------------------------------------------------
// Marks
// -----------------------------------------------------------------------------

/** Marks keep two decimals at most (14.25, 13.5…). */
export function roundMark(v: number): number {
  return Math.round(v * 100) / 100;
}

/** Rounds to the nearest quarter point, the usual French step for a suggested mark. */
export function toQuarter(v: number): number {
  return Math.round(v * 4) / 4;
}

/** A mark a person typed: "14,5", "14.5", " 15 " → number, or an error message. Empty → null. */
export function parseMark(input: string): { ok: true; mark: number | null } | { ok: false; error: string } {
  const text = input.trim().replace(',', '.');
  if (text === '') return { ok: true, mark: null };
  if (!/^\d{1,2}(\.\d{1,2})?$/.test(text)) return { ok: false, error: 'Enter a mark between 0 and 20, e.g. 14.5.' };
  const mark = Number(text);
  if (mark < 0 || mark > MARK_MAX) return { ok: false, error: 'Enter a mark between 0 and 20, e.g. 14.5.' };
  return { ok: true, mark: roundMark(mark) };
}

export function isValidMark(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= MARK_MAX && roundMark(v) === v;
}

/** "14.5" in English, "14,5" in French; no trailing zeros. */
export function formatMark(v: number, lang: string = 'en'): string {
  const text = String(roundMark(v));
  return lang === 'fr' ? text.replace('.', ',') : text;
}

// -----------------------------------------------------------------------------
// Rubric arithmetic
// -----------------------------------------------------------------------------

export function criterionMax(c: RubricCriterion): number {
  return Math.max(0, ...c.levels.map((l) => l.points));
}

export function rubricMax(criteria: RubricCriterion[]): number {
  return criteria.reduce((sum, c) => sum + criterionMax(c), 0);
}

/** Only picks that name a real criterion and one of its levels are kept. */
export function cleanPicks(criteria: RubricCriterion[], picks: Record<string, unknown>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const c of criteria) {
    const v = picks[c.id];
    if (typeof v === 'string' && c.levels.some((l) => l.id === v)) out[c.id] = v;
  }
  return out;
}

export interface RubricTotal {
  points: number;
  max: number;
  /** Every criterion has a level picked */
  complete: boolean;
  /** The total scaled to 20 and rounded to the quarter point; null until complete */
  suggested: number | null;
}

export function rubricTotal(criteria: RubricCriterion[], picks: Record<string, string>): RubricTotal {
  let points = 0;
  let picked = 0;
  for (const c of criteria) {
    const level = c.levels.find((l) => l.id === picks[c.id]);
    if (level) {
      points += level.points;
      picked++;
    }
  }
  const max = rubricMax(criteria);
  const complete = criteria.length > 0 && picked === criteria.length;
  return { points: roundMark(points), max, complete, suggested: complete && max > 0 ? Math.min(MARK_MAX, toQuarter((points / max) * MARK_MAX)) : null };
}

/** A quiz or card-sort score turned into a suggested mark out of 20. */
export function scoreToMark(score: number, max: number): number | null {
  if (max <= 0) return null;
  return Math.min(MARK_MAX, toQuarter((score / max) * MARK_MAX));
}

// -----------------------------------------------------------------------------
// What one student gets
// -----------------------------------------------------------------------------

export interface GradeLike {
  mark: number | null;
  memberIds: string[];
  adjustments: { userId: string; mark: number; reason: string }[];
}

export interface StudentMark {
  /** The mark this student receives (their adjusted mark if there is one) */
  mark: number | null;
  /** The team's mark, when it differs because of an adjustment */
  teamMark: number | null;
  reason: string | null;
}

/** null = this grade isn't for this student (not in the team when it was graded, nor adjusted). */
export function markFor(grade: GradeLike, userId: string): StudentMark | null {
  const adj = grade.adjustments.find((a) => a.userId === userId);
  if (adj) return { mark: adj.mark, teamMark: grade.mark, reason: adj.reason };
  if (!grade.memberIds.includes(userId)) return null;
  return { mark: grade.mark, teamMark: null, reason: null };
}

/** Rubric template staff can start from. */
export function starterRubric(newId: () => string, tx: (en: string) => string = (en) => en): RubricCriterion[] {
  // tx: the staff member's language (the rubric is saved as they see it, and they can edit it).
  const levels = () => [
    { id: newId(), label: tx('Excellent'), points: 4 },
    { id: newId(), label: tx('Good'), points: 3 },
    { id: newId(), label: tx('Fair'), points: 2 },
    { id: newId(), label: tx('Weak'), points: 1 },
  ];
  return [
    { id: newId(), title: tx('Understanding of the problem'), levels: levels() },
    { id: newId(), title: tx('Method and analysis'), levels: levels() },
    { id: newId(), title: tx('Clarity of the result'), levels: levels() },
  ];
}
