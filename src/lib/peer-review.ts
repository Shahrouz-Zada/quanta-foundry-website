// =============================================================================
// Workspace Q · peer review on activities: pure rules, no I/O.
// Staff turn it on for a team activity and pair teams (reviewer → reviewed).
// The reviewer team sees only what the other team submitted for that activity
// and sends feedback (text, links, files); the reviewed team sees it as soon
// as the reviewers submit. Names are shown (not anonymous).
// =============================================================================

import { z } from 'zod';
import { normalizeLabToolUrl } from '@/lib/lab-tools';
import type { ActivityKind, ActivitySubmitter, AttachedFile } from '@/lib/workspace-activities';

export const MAX_REVIEW_QUESTIONS = 8;
export const MAX_REVIEW_LINKS = 5;
export const MAX_REVIEW_FILES = 3;
export const REVIEW_TEXT_MAX = 10_000;

export interface ReviewQuestion {
  id: string;
  labelEn: string;
  labelFr: string | null;
}

export interface PeerReviewSettings {
  enabled: boolean;
  /** When reviewers can see the other team's work: after the hand-in deadline, or as soon as that team submits */
  opens: 'deadline' | 'submitted';
  /** Review deadline (ISO), or null for none */
  dueAt: string | null;
  instructionsEn: string;
  instructionsFr: string | null;
  questions: ReviewQuestion[];
  /** Reviewers may add web links / attach files */
  links: boolean;
  files: boolean;
}

export const DEFAULT_REVIEW_QUESTIONS: ReviewQuestion[] = [
  { id: 'q1', labelEn: 'What works well in their work?', labelFr: 'Qu’est-ce qui fonctionne bien dans leur travail ?' },
  { id: 'q2', labelEn: 'What should they improve, and how?', labelFr: 'Que devraient-ils améliorer, et comment ?' },
];

export const DEFAULT_PEER_REVIEW: PeerReviewSettings = {
  enabled: true,
  opens: 'deadline',
  dueAt: null,
  instructionsEn: '',
  instructionsFr: null,
  questions: DEFAULT_REVIEW_QUESTIONS,
  links: true,
  files: true,
};

/** Only team work that is read by people (not quizzes or card sorts) is reviewed by another team. */
export function peerReviewApplies(a: { kind: ActivityKind; submitter: ActivitySubmitter }): boolean {
  return a.submitter === 'TEAM' && a.kind !== 'QUIZ' && a.kind !== 'CARD_SORT';
}

const questionSchema = z.object({
  id: z.string().regex(/^[A-Za-z0-9_-]{1,40}$/, 'Invalid question.'),
  labelEn: z.string().trim().min(1, 'Each question needs a text in English.').max(500, 'A question is too long (500 characters at most).'),
  labelFr: z.string().trim().max(500, 'A question is too long (500 characters at most).').nullish(),
});

/** What staff send from the settings form. `dueAt` is checked separately (Paris time). */
export const peerReviewInputSchema = z.object({
  enabled: z.boolean(),
  opens: z.enum(['deadline', 'submitted']),
  instructionsEn: z.string().max(5000, 'The instructions are too long.'),
  instructionsFr: z.string().max(5000, 'The instructions are too long.').nullish(),
  questions: z.array(questionSchema).min(1, 'Add at least one question for the reviewers.').max(MAX_REVIEW_QUESTIONS, `At most ${MAX_REVIEW_QUESTIONS} questions.`),
  links: z.boolean(),
  files: z.boolean(),
});

/** Stored settings, never throwing: null when peer review was never set up. */
export function readPeerReview(raw: unknown): PeerReviewSettings | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const parsed = peerReviewInputSchema.safeParse({ ...r, instructionsEn: typeof r.instructionsEn === 'string' ? r.instructionsEn : '' });
  if (!parsed.success) return null;
  const dueAt = typeof r.dueAt === 'string' && !Number.isNaN(Date.parse(r.dueAt)) ? r.dueAt : null;
  return {
    ...parsed.data,
    instructionsFr: parsed.data.instructionsFr?.trim() || null,
    questions: parsed.data.questions.map((q) => ({ id: q.id, labelEn: q.labelEn, labelFr: q.labelFr?.trim() || null })),
    dueAt,
  };
}

/** Settings that are switched on, for an activity where peer review applies. */
export function activePeerReview(a: { kind: ActivityKind; submitter: ActivitySubmitter; peerReview: unknown }): PeerReviewSettings | null {
  const s = readPeerReview(a.peerReview);
  return s?.enabled && peerReviewApplies(a) ? s : null;
}

// -----------------------------------------------------------------------------
// Feedback
// -----------------------------------------------------------------------------

export interface ReviewLink {
  url: string;
  title: string;
}

export interface ReviewAnswers {
  values: Record<string, string>;
  links: ReviewLink[];
  files: AttachedFile[];
}

export function readReviewAnswers(raw: unknown): ReviewAnswers {
  const r = (raw ?? {}) as Partial<ReviewAnswers>;
  const values: Record<string, string> = {};
  if (r.values && typeof r.values === 'object') for (const [k, v] of Object.entries(r.values)) if (typeof v === 'string') values[k] = v;
  return {
    values,
    links: Array.isArray(r.links)
      ? r.links.filter((l): l is ReviewLink => !!l && typeof l.url === 'string').map((l) => ({ url: l.url, title: typeof l.title === 'string' ? l.title : '' }))
      : [],
    files: Array.isArray(r.files)
      ? r.files
          .filter((f): f is AttachedFile => !!f && typeof f.fileId === 'string' && typeof f.versionId === 'string')
          .map((f) => ({ fileId: f.fileId, versionId: f.versionId, fileName: typeof f.fileName === 'string' ? f.fileName : '' }))
      : [],
  };
}

export function reviewHasContent(a: ReviewAnswers): boolean {
  return Object.values(a.values).some((v) => v.trim() !== '') || a.links.length > 0 || a.files.length > 0;
}

/** Links typed by reviewers: https only, no password, a real host (the Lab Tools rule). */
export function checkReviewLink(input: string): { ok: true; url: string } | { ok: false; error: string } {
  if (!input.trim()) return { ok: false, error: 'Please enter the web address.' };
  return normalizeLabToolUrl(input);
}

/** Before submitting: every question has an answer. */
export function reviewProblems(settings: PeerReviewSettings, a: ReviewAnswers): string[] {
  return settings.questions.filter((q) => !(a.values[q.id] ?? '').trim()).map((q) => q.id);
}

export type ReviewStatus = 'not-started' | 'in-progress' | 'submitted' | 'late';

export function reviewStatus(r: { answers: unknown; submittedAt: Date | string | null }, dueAt: string | null): ReviewStatus {
  if (r.submittedAt) return dueAt && new Date(r.submittedAt) > new Date(dueAt) ? 'late' : 'submitted';
  return reviewHasContent(readReviewAnswers(r.answers)) ? 'in-progress' : 'not-started';
}

/** Reviewers can write until the review deadline (none = always). */
export function reviewOpen(settings: PeerReviewSettings, now = new Date()): boolean {
  return !settings.dueAt || now <= new Date(settings.dueAt);
}

/**
 * Whether the reviewers may see the other team's work: it was submitted and,
 * when reviews open after the deadline, that deadline has passed (no deadline:
 * as soon as it is submitted).
 */
export function workVisible(settings: PeerReviewSettings, activityDueAt: Date | null, submittedAt: Date | null, now = new Date()): boolean {
  if (!submittedAt) return false;
  if (settings.opens === 'submitted' || !activityDueAt) return true;
  return now > activityDueAt;
}

/** "Each team reviews the next one": A → B, B → C, …, last → A. */
export function ringPairs(teamIds: string[]): [string, string][] {
  if (teamIds.length < 2) return [];
  return teamIds.map((id, i) => [id, teamIds[(i + 1) % teamIds.length]] as [string, string]);
}

export const reviewThreadKey = (reviewId: string) => `review:${reviewId}`;
