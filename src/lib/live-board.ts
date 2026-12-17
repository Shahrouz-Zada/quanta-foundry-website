// =============================================================================
// Workspace Q · live session board (the Team Race inside Workspace Q).
// Pure rules, no I/O: point values, team scores, team leads, the random reporter,
// the exit-quiz bonus, the class goal and "most improved".
// =============================================================================

import { z } from 'zod';

// -----------------------------------------------------------------------------
// Settings (Offering.boardSettings): same defaults as the Team Race Board file
// -----------------------------------------------------------------------------

export const boardSettingsSchema = z.object({
  /** Good answer (team) */
  answer: z.number().int().min(0).max(20).default(1),
  /** Milestone finished (team) */
  milestone: z.number().int().min(0).max(20).default(2),
  /** A student's contribution (counts toward "All in") */
  member: z.number().int().min(0).max(20).default(1),
  /** Random reporter: nailed it / partly */
  nailed: z.number().int().min(0).max(20).default(3),
  partly: z.number().int().min(0).max(20).default(1),
  /** Every present member of the team contributed */
  allIn: z.number().int().min(0).max(20).default(3),
  /** Exit quiz: points for a team whose average is perfect */
  quizPoints: z.number().int().min(0).max(30).default(6),
  /** Exit quiz typed by hand (no quiz activity): results are out of this */
  quizMax: z.number().int().min(1).max(100).default(5),
  /** Class goal, all teams together (0 = off) */
  target: z.number().int().min(0).max(9999).default(0),
});
export type BoardSettings = z.output<typeof boardSettingsSchema>;
export const DEFAULT_BOARD_SETTINGS: BoardSettings = boardSettingsSchema.parse({});

/** Reads stored settings, never throwing: anything unreadable gets its default. */
export function readBoardSettings(raw: unknown): BoardSettings {
  const base: Record<string, unknown> = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const out: Record<string, number> = { ...DEFAULT_BOARD_SETTINGS };
  for (const key of Object.keys(DEFAULT_BOARD_SETTINGS) as (keyof BoardSettings)[]) {
    const one = boardSettingsSchema.shape[key].safeParse(base[key]);
    if (one.success) out[key] = one.data;
  }
  return out as BoardSettings;
}

// -----------------------------------------------------------------------------
// Points
// -----------------------------------------------------------------------------

export const EVENT_KINDS = ['answer', 'milestone', 'member', 'reporter-nailed', 'reporter-partly', 'reporter-miss'] as const;
export type EventKind = (typeof EVENT_KINDS)[number];

export function pointsFor(kind: EventKind, s: BoardSettings): number {
  switch (kind) {
    case 'answer': return s.answer;
    case 'milestone': return s.milestone;
    case 'member': return s.member;
    case 'reporter-nailed': return s.nailed;
    case 'reporter-partly': return s.partly;
    case 'reporter-miss': return 0;
  }
}

/** Points tied to one student (shown as their personal count to staff) */
export const PERSONAL_KINDS: readonly EventKind[] = ['member', 'reporter-nailed', 'reporter-partly', 'reporter-miss'];

// -----------------------------------------------------------------------------
// One day's teams and scores
// -----------------------------------------------------------------------------

export interface SnapshotMember {
  id: string;
  name: string;
  /** Added by name only: not joined Workspace Q yet (see ClassGuest) */
  guest?: boolean;
}
export interface SnapshotTeam {
  id: string;
  name: string;
  members: SnapshotMember[];
}

/** Reads BoardSession.teams, never throwing. */
export function readSnapshot(raw: unknown): SnapshotTeam[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((t): t is SnapshotTeam => !!t && typeof t.id === 'string' && typeof t.name === 'string' && Array.isArray(t.members))
    .map((t) => ({
      id: t.id,
      name: t.name,
      members: t.members
        .filter((m) => m && typeof m.id === 'string')
        .map((m) => ({ id: m.id, name: typeof m.name === 'string' ? m.name : '', ...(m.guest === true ? { guest: true } : {}) })),
    }));
}

export interface ScoreEvent {
  teamId: string;
  userId: string | null;
  points: number;
}

export interface TeamStats {
  teamId: string;
  score: number;
  /** Points from events only */
  base: number;
  /** userId → personal points */
  perMember: Map<string, number>;
  present: number;
  /** Present members with at least one personal point */
  contributed: number;
  allIn: boolean;
  allInBonus: number;
  /** Average exit-quiz result of present members (0..1), once the quiz is counted */
  quizAverage: number | null;
  quizBonus: number;
}

/**
 * A team's score for one day: its points, the "All in" bonus when every
 * present member contributed, and the exit-quiz bonus (from the average of
 * present members, once counted; a present member without a result counts 0).
 */
export function teamStats(
  team: SnapshotTeam,
  events: ScoreEvent[],
  absent: ReadonlySet<string>,
  settings: BoardSettings,
  quiz: { counted: boolean; results: ReadonlyMap<string, number> } | null,
): TeamStats {
  const mine = events.filter((e) => e.teamId === team.id);
  const base = mine.reduce((sum, e) => sum + e.points, 0);
  const perMember = new Map(team.members.map((m) => [m.id, 0]));
  for (const e of mine) if (e.userId && perMember.has(e.userId)) perMember.set(e.userId, perMember.get(e.userId)! + e.points);
  const presentIds = team.members.map((m) => m.id).filter((id) => !absent.has(id));
  const contributed = presentIds.filter((id) => (perMember.get(id) ?? 0) > 0).length;
  const allIn = presentIds.length > 0 && contributed === presentIds.length;
  const allInBonus = allIn ? settings.allIn : 0;
  let quizAverage: number | null = null;
  let quizBonus = 0;
  if (quiz?.counted && presentIds.length > 0) {
    quizAverage = presentIds.reduce((sum, id) => sum + clamp01(quiz.results.get(id) ?? 0), 0) / presentIds.length;
    quizBonus = Math.round(quizAverage * settings.quizPoints);
  }
  return { teamId: team.id, score: base + allInBonus + quizBonus, base, perMember, present: presentIds.length, contributed, allIn, allInBonus, quizAverage, quizBonus };
}

const clamp01 = (v: number) => (Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0);

/** Whether anything happened that day (used for season averages and "most improved"). */
export function hasActivity(events: ScoreEvent[], quizCounted: boolean): boolean {
  return events.length > 0 || quizCounted;
}

/**
 * The team that beat its own usual score by the most today (compared with its
 * average over the earlier days that had activity). Null when nobody improved.
 */
export function mostImproved(
  today: { teamId: string; score: number }[],
  earlier: Map<string, number>[],
): { teamId: string; delta: number; usual: number } | null {
  if (earlier.length === 0) return null;
  let best: { teamId: string; delta: number; usual: number } | null = null;
  for (const t of today) {
    const usual = earlier.reduce((sum, day) => sum + (day.get(t.teamId) ?? 0), 0) / earlier.length;
    const delta = Math.round(t.score - usual);
    if (delta > 0 && (!best || delta > best.delta)) best = { teamId: t.teamId, delta, usual: Math.round(usual) };
  }
  return best;
}

// -----------------------------------------------------------------------------
// Team leads (one per team and day, in turn) and the random reporter
// -----------------------------------------------------------------------------

/** BoardSession.roles holds member id → LEAD for each team's lead that day. */
export const LEAD = 'lead';

/** Earlier days used five roles: their "Facilitator" did the lead's job, so it counts as a turn. */
export const countsAsLead = (role: unknown) => role === LEAD || role === 'Facilitator';

/** Each team's lead of one day (member id → "lead"), from what is stored. */
export function readLeads(raw: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (raw && typeof raw === 'object') for (const [k, v] of Object.entries(raw as Record<string, unknown>)) if (countsAsLead(v)) out[k] = LEAD;
  return out;
}

export interface LeadTurns {
  /** member id → number of earlier class days they led */
  count: Map<string, number>;
  /** member id → the last day they led */
  last: Map<string, string>;
}

/**
 * Lead turns already taken, from earlier days. Only days that were a real
 * class count (points given or the exit quiz counted), so opening the board on
 * a day without class doesn't use anybody's turn.
 */
export function leadTurns(days: { day: string; roles: unknown; active: boolean }[]): LeadTurns {
  const count = new Map<string, number>();
  const last = new Map<string, string>();
  for (const d of days) {
    if (!d.active) continue;
    for (const id of Object.keys(readLeads(d.roles))) {
      count.set(id, (count.get(id) ?? 0) + 1);
      if (!last.has(id) || last.get(id)! < d.day) last.set(id, d.day);
    }
  }
  return { count, last };
}

/**
 * Whose turn it is to lead the team: a present member with the fewest turns so
 * far; among them, the one who led longest ago (never first); then team order.
 * So everyone leads once before anyone leads twice, and a student who was
 * absent on their turn leads the next time they are there. Null when nobody
 * in the team is present.
 */
export function nextLead(team: SnapshotTeam, absent: ReadonlySet<string>, turns: LeadTurns, skip: ReadonlySet<string> = new Set()): string | null {
  const present = team.members.filter((m) => !absent.has(m.id) && !skip.has(m.id));
  if (present.length === 0) return null;
  const order = new Map(team.members.map((m, i) => [m.id, i]));
  const sorted = [...present].sort(
    (a, b) =>
      (turns.count.get(a.id) ?? 0) - (turns.count.get(b.id) ?? 0) ||
      (turns.last.get(a.id) ?? '').localeCompare(turns.last.get(b.id) ?? '') ||
      order.get(a.id)! - order.get(b.id)!,
  );
  return sorted[0].id;
}

/** The present member who leads the team that day, if any. */
export function leadOf(team: SnapshotTeam, absent: ReadonlySet<string>, leads: Record<string, string>): string | null {
  return team.members.find((m) => leads[m.id] === LEAD && !absent.has(m.id))?.id ?? null;
}

/** Whether every team with someone present has exactly one present lead from its own members. */
export function leadsSettled(teams: SnapshotTeam[], absent: ReadonlySet<string>, leads: Record<string, string>): boolean {
  const members = new Set(teams.flatMap((t) => t.members.map((m) => m.id)));
  if (Object.keys(leads).some((id) => !members.has(id) || absent.has(id))) return false;
  return teams.every((t) => {
    const n = t.members.filter((m) => leads[m.id] === LEAD).length;
    const anyone = t.members.some((m) => !absent.has(m.id));
    return anyone ? n === 1 : n === 0;
  });
}

/**
 * One lead per team: a lead who is still a present member of their team keeps
 * the role (unless `fresh`); every other team gets the member whose turn it is.
 */
export function settleLeads(
  teams: SnapshotTeam[],
  absent: ReadonlySet<string>,
  current: Record<string, string>,
  turns: LeadTurns,
  fresh = false,
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const t of teams) {
    const keep = fresh ? null : leadOf(t, absent, readLeads(current));
    const id = keep ?? nextLead(t, absent, turns);
    if (id) out[id] = LEAD;
  }
  return out;
}

export const THINK_CHOICES = [0, 30, 60, 90] as const;

export type ReporterState = 'thinking' | 'asking' | 'result';
export interface Reporter {
  id: string;
  teamId: string;
  userId: string;
  state: ReporterState;
  /** End of the think time (ms since epoch) */
  until: number;
  points?: number;
}

export function readReporter(raw: unknown): Reporter | null {
  const r = raw as Partial<Reporter> | null;
  if (!r || typeof r !== 'object' || typeof r.teamId !== 'string' || typeof r.userId !== 'string' || typeof r.id !== 'string') return null;
  const state: ReporterState = r.state === 'asking' || r.state === 'result' ? r.state : 'thinking';
  return { id: r.id, teamId: r.teamId, userId: r.userId, state, until: Number(r.until) || 0, ...(typeof r.points === 'number' ? { points: r.points } : {}) };
}

/** "thinking" turns into "asking" once the think time is over. */
export function effectiveState(r: Reporter, now = Date.now()): ReporterState {
  return r.state === 'thinking' && now >= r.until ? 'asking' : r.state;
}

/**
 * Picks a reporter at random: any present student of the chosen team (or of
 * a random team with present students). Anyone can be picked, even someone
 * who already scored. Null when nobody is present.
 */
export function pickReporter(
  teams: SnapshotTeam[],
  absent: ReadonlySet<string>,
  teamId: string | 'any',
  random: () => number = Math.random,
): { teamId: string; userId: string } | null {
  const candidates = teams
    .filter((t) => teamId === 'any' || t.id === teamId)
    .map((t) => ({ t, present: t.members.filter((m) => !absent.has(m.id)) }))
    .filter((x) => x.present.length > 0);
  if (candidates.length === 0) return null;
  const pick = candidates[Math.floor(random() * candidates.length)];
  const m = pick.present[Math.floor(random() * pick.present.length)];
  return { teamId: pick.t.id, userId: m.id };
}

// -----------------------------------------------------------------------------
// Days
// -----------------------------------------------------------------------------

/** Today's date in Paris, "2026-12-03": one board session per class and day. */
export function parisDay(now = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
  const p = (t: string) => parts.find((x) => x.type === t)?.value ?? '';
  return `${p('year')}-${p('month')}-${p('day')}`;
}

export const isDay = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T12:00:00Z`));
