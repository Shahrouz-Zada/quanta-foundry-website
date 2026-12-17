import 'server-only';

// =============================================================================
// Workspace Q · live session board: loading a day's board from the database,
// as staff see it (everything) or as students see it (team scores, the team
// leads, the reporter once named). See lib/live-board.ts for the rules.
// =============================================================================

import type { PrismaClient } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { readAnswers, readConfig, scoreAnswers } from '@/lib/workspace-activities';
import type { FileViewer } from '@/lib/workspace-files';
import {
  effectiveState,
  hasActivity,
  leadOf,
  leadTurns,
  leadsSettled,
  readLeads,
  settleLeads,
  mostImproved,
  parisDay,
  readBoardSettings,
  readReporter,
  readSnapshot,
  teamStats,
  type BoardSettings,
  type EventKind,
  type ReporterState,
  type SnapshotTeam,
} from '@/lib/live-board';

export const boardDb = prisma as PrismaClient;

const nameOf = (u: { name: string | null; email: string }) => u.name?.trim() || u.email.split('@')[0];

/**
 * The class's teams and members right now, in class order: students who
 * joined, and students added by name only (marked `guest`).
 */
export async function currentTeams(offeringId: string): Promise<SnapshotTeam[]> {
  const teams = await boardDb.team.findMany({
    where: { offeringId },
    orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
    select: {
      id: true,
      name: true,
      members: { select: { user: { select: { id: true, name: true, email: true } } } },
      guests: { where: { offeringId }, select: { id: true, name: true } },
    },
  });
  return teams.map((t) => ({
    id: t.id,
    name: t.name,
    members: [
      ...t.members.map((m) => ({ id: m.user.id, name: nameOf(m.user) })),
      ...t.guests.map((g) => ({ id: g.id, name: g.name, guest: true as const })),
    ].sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id)),
  }));
}

/** Lead turns taken before that day (see leadTurns). */
export async function turnsBefore(offeringId: string, day: string) {
  const earlier = await boardDb.boardSession.findMany({
    where: { offeringId, day: { lt: day } },
    select: { day: true, roles: true, quizCountedAt: true, _count: { select: { events: true } } },
  });
  return leadTurns(earlier.map((d) => ({ day: d.day, roles: d.roles, active: d._count.events > 0 || !!d.quizCountedAt })));
}

/**
 * Gives every team of that day its lead when one is missing (new day, team
 * changes, the lead marked absent). With `fresh`, every lead is chosen again
 * by turn. Returns the session as saved.
 */
export async function settleSessionLeads<S extends { id: string; offeringId: string; day: string; teams: unknown; absentIds: string[]; roles: unknown }>(
  session: S,
  fresh = false,
): Promise<S> {
  const teams = readSnapshot(session.teams);
  const absent = new Set(session.absentIds);
  const current = readLeads(session.roles);
  if (!fresh && leadsSettled(teams, absent, current) && Object.keys(current).length === Object.keys((session.roles as object) ?? {}).length) return session;
  const leads = settleLeads(teams, absent, current, await turnsBefore(session.offeringId, session.day), fresh);
  await boardDb.boardSession.update({ where: { id: session.id }, data: { roles: leads } });
  return { ...session, roles: leads };
}

/**
 * The board session of that day, created on first use. Today's snapshot of
 * teams follows the class (team changes show at once); earlier days stay as
 * they were.
 */
export async function ensureBoardSession(offeringId: string, day: string) {
  const existing = await boardDb.boardSession.findUnique({ where: { offeringId_day: { offeringId, day } } });
  if (existing && day !== parisDay()) return existing;
  const teams = await currentTeams(offeringId);
  let session = existing;
  if (!session) {
    session = await boardDb.boardSession.upsert({
      where: { offeringId_day: { offeringId, day } },
      create: { offeringId, day, teams: teams as object },
      update: {},
    });
  } else if (JSON.stringify(readSnapshot(session.teams)) !== JSON.stringify(teams)) {
    session = await boardDb.boardSession.update({ where: { id: session.id }, data: { teams: teams as object } });
  }
  // Today, every team always has its lead: chosen in turn, or by staff.
  return day === parisDay() ? settleSessionLeads(session) : session;
}

type SessionRow = NonNullable<Awaited<ReturnType<typeof boardDb.boardSession.findUnique>>>;

/** Exit-quiz results of one day, 0..1 per student: typed results win over the quiz's own scores. */
async function quizResults(session: SessionRow, settings: BoardSettings) {
  const results = new Map<string, number>();
  const auto = new Map<string, { score: number; max: number }>();
  let max = settings.quizMax;
  let title: string | null = null;
  let quizKind: 'activity' | 'manual' = 'manual';
  if (session.quizActivityId) {
    const activity = await boardDb.activity.findUnique({ where: { id: session.quizActivityId } });
    if (activity && activity.kind === 'QUIZ') {
      quizKind = 'activity';
      title = activity.titleEn;
      const config = readConfig(activity.config);
      max = config.quiz.filter((q) => q.correct.length > 0).reduce((sum, q) => sum + q.points, 0) || 1;
      const subs = await boardDb.activitySubmission.findMany({
        where: { activityId: activity.id, submittedAt: { not: null }, userId: { not: null } },
        select: { userId: true, answers: true },
      });
      for (const s of subs) {
        const score = scoreAnswers('QUIZ', config, readAnswers(s.answers));
        if (score && s.userId) {
          auto.set(s.userId, { score: score.score, max: score.max });
          results.set(s.userId, score.max > 0 ? score.score / score.max : 0);
        }
      }
    }
  }
  const manual = readManual(session.quizManual);
  for (const [userId, value] of Object.entries(manual)) results.set(userId, value / max);
  return { results, auto, manual, max, title, kind: quizKind };
}

export function readManual(raw: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (raw && typeof raw === 'object') {
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) if (typeof v === 'number' && Number.isFinite(v)) out[k] = v;
  }
  return out;
}

function readRoles(raw: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (raw && typeof raw === 'object') for (const [k, v] of Object.entries(raw as Record<string, unknown>)) if (typeof v === 'string') out[k] = v;
  return out;
}

export interface BoardTeamView {
  id: string;
  name: string;
  /** Colour slot on the board */
  index: number;
  score: number;
  allIn: boolean;
  allInBonus: number;
  quizBonus: number | null;
  present: number;
  members: number;
  contributed: number;
}

export interface BoardView {
  version: string;
  day: string;
  today: string;
  serverNow: number;
  role: FileViewer['role'];
  settings: BoardSettings;
  teams: BoardTeamView[];
  goal: { target: number; total: number } | null;
  improved: { teamId: string; name: string; delta: number; usual: number } | null;
  season: { teamId: string; name: string; total: number }[];
  seasonDays: number;
  reporter: { id: string; teamId: string; teamName: string; state: ReporterState; until: number; name: string | null; isMe: boolean; points: number | null } | null;
  /** Each team's lead that day (teams without anyone present have none) */
  leads: { teamId: string; name: string }[];
  quiz: { activityId: string | null; title: string | null; max: number; counted: boolean } | null;
  me: { teamId: string | null; teamName: string | null; lead: boolean; absent: boolean } | null;
  staff: {
    days: string[];
    members: {
      id: string;
      name: string;
      teamId: string;
      absent: boolean;
      points: number;
      lead: boolean;
      /** Added by name only: not joined Workspace Q yet */
      guest: boolean;
      quiz: { auto: number | null; manual: number | null; result: number | null };
    }[];
    events: { id: string; teamName: string; memberName: string | null; kind: EventKind; points: number; at: string }[];
    quizCandidates: { id: string; title: string; session: number | null }[];
  } | null;
}

/** A cheap fingerprint of what the board shows, so polling clients can skip unchanged states. */
export async function boardVersion(offeringId: string, day: string): Promise<string> {
  const s = await boardDb.boardSession.findUnique({ where: { offeringId_day: { offeringId, day } }, select: { updatedAt: true, quizActivityId: true } });
  if (!s) return 'none';
  let quiz = '';
  if (s.quizActivityId) {
    const last = await boardDb.activitySubmission.aggregate({ where: { activityId: s.quizActivityId }, _max: { updatedAt: true }, _count: true });
    quiz = `${last._count}:${last._max.updatedAt?.getTime() ?? 0}`;
  }
  return `${s.updatedAt.getTime()}:${quiz}`;
}

/** The whole board of one day, shaped for the viewer. */
export async function loadBoardView(offeringId: string, day: string, viewer: FileViewer): Promise<BoardView> {
  const staff = viewer.role === 'staff';
  const today = parisDay();
  const offering = await boardDb.offering.findUniqueOrThrow({ where: { id: offeringId }, select: { boardSettings: true } });
  const settings = readBoardSettings(offering.boardSettings);
  if (staff || day === today) await ensureBoardSession(offeringId, day);
  const version = await boardVersion(offeringId, day);

  // Every day of the class, for the season totals and "most improved".
  const all = await boardDb.boardSession.findMany({
    where: { offeringId },
    orderBy: { day: 'asc' },
    include: { events: { orderBy: { createdAt: 'asc' } } },
  });
  const scored = new Map<string, Map<string, number>>(); // day → teamId → score
  for (const s of all) {
    const q = s.quizCountedAt ? await quizResults(s, settings) : null;
    const snapshot = readSnapshot(s.teams);
    const absent = new Set(s.absentIds);
    const events = s.events.map((e) => ({ teamId: e.teamId, userId: e.userId, points: e.points }));
    if (!hasActivity(events, !!s.quizCountedAt)) continue;
    scored.set(s.day, new Map(snapshot.map((t) => [t.id, teamStats(t, events, absent, settings, q ? { counted: true, results: q.results } : null).score])));
  }

  const current = all.find((s) => s.day === day) ?? null;
  const snapshot = current ? readSnapshot(current.teams) : await currentTeams(offeringId);
  const absent = new Set(current?.absentIds ?? []);
  const events = current?.events ?? [];
  const quiz = current ? await quizResults(current, settings) : null;
  const counted = !!current?.quizCountedAt;
  const stats = snapshot.map((t) =>
    teamStats(t, events.map((e) => ({ teamId: e.teamId, userId: e.userId, points: e.points })), absent, settings, quiz ? { counted, results: quiz.results } : null),
  );
  const teams: BoardTeamView[] = snapshot.map((t, index) => {
    const st = stats[index];
    return {
      id: t.id, name: t.name, index, score: st.score, allIn: st.allIn, allInBonus: st.allInBonus,
      quizBonus: counted && st.quizAverage !== null ? st.quizBonus : null,
      present: st.present, members: t.members.length, contributed: st.contributed,
    };
  });

  const earlier = [...scored.entries()].filter(([d]) => d < day).map(([, m]) => m);
  const todayActive = scored.has(day);
  const imp = todayActive ? mostImproved(teams.map((t) => ({ teamId: t.id, score: t.score })), earlier) : null;
  const teamNames = new Map(snapshot.map((t) => [t.id, t.name]));
  const classTeams = await currentTeams(offeringId);
  const season = classTeams.map((t) => ({
    teamId: t.id, name: t.name, total: [...scored.values()].reduce((sum, m) => sum + (m.get(t.id) ?? 0), 0),
  }));
  const total = teams.reduce((sum, t) => sum + t.score, 0);

  const nameById = new Map(snapshot.flatMap((t) => t.members.map((m) => [m.id, m.name] as const)));
  const teamOf = new Map(snapshot.flatMap((t) => t.members.map((m) => [m.id, t.id] as const)));
  const leads = readLeads(current?.roles);
  const leadIds = new Set(snapshot.map((t) => leadOf(t, absent, leads)).filter((x): x is string => !!x));

  const r = current ? readReporter(current.reporter) : null;
  let reporter: BoardView['reporter'] = null;
  if (r && day === today) {
    const state = effectiveState(r);
    const named = staff || state !== 'thinking';
    reporter = {
      id: r.id, teamId: r.teamId, teamName: teamNames.get(r.teamId) ?? '', state, until: r.until,
      name: named ? nameById.get(r.userId) ?? null : null,
      isMe: named && r.userId === viewer.userId,
      points: r.points ?? null,
    };
  }

  const myTeam = viewer.teamId ?? teamOf.get(viewer.userId) ?? null;
  const view: BoardView = {
    version,
    day,
    today,
    serverNow: Date.now(),
    role: viewer.role,
    settings,
    teams,
    goal: settings.target > 0 ? { target: settings.target, total } : null,
    improved: imp ? { ...imp, name: teamNames.get(imp.teamId) ?? '' } : null,
    season,
    seasonDays: scored.size,
    reporter,
    leads: snapshot.flatMap((t) => {
      const id = leadOf(t, absent, leads);
      return id ? [{ teamId: t.id, name: nameById.get(id) ?? '' }] : [];
    }),
    quiz: quiz && (quiz.kind === 'activity' || staff) ? { activityId: current?.quizActivityId ?? null, title: quiz.title, max: quiz.max, counted } : null,
    me:
      viewer.role === 'staff'
        ? null
        : { teamId: myTeam, teamName: myTeam ? teamNames.get(myTeam) ?? null : null, lead: leadIds.has(viewer.userId), absent: absent.has(viewer.userId) },
    staff: null,
  };

  if (staff) {
    const personal = new Map<string, number>();
    for (const e of events) if (e.userId) personal.set(e.userId, (personal.get(e.userId) ?? 0) + e.points);
    const candidates = await boardDb.activity.findMany({
      where: { offeringId, kind: 'QUIZ', submitter: 'INDIVIDUAL' },
      orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
      select: { id: true, titleEn: true, session: { select: { number: true } } },
    });
    view.staff = {
      days: all.filter((s) => s.events.length > 0 || s.quizCountedAt || s.day === today).map((s) => s.day).reverse(),
      members: snapshot.flatMap((t) =>
        t.members.map((m) => ({
          id: m.id,
          name: m.name,
          teamId: t.id,
          absent: absent.has(m.id),
          points: personal.get(m.id) ?? 0,
          lead: leadIds.has(m.id),
          guest: !!m.guest,
          quiz: {
            auto: quiz?.auto.get(m.id)?.score ?? null,
            manual: quiz && m.id in quiz.manual ? quiz.manual[m.id] : null,
            result: quiz?.results.has(m.id) ? quiz.results.get(m.id)! : null,
          },
        })),
      ),
      events: [...events].reverse().slice(0, 200).map((e) => ({
        id: e.id,
        teamName: teamNames.get(e.teamId) ?? '—',
        memberName: e.userId ? nameById.get(e.userId) ?? null : null,
        kind: e.kind as EventKind,
        points: e.points,
        at: e.createdAt.toISOString(),
      })),
      quizCandidates: candidates.map((c) => ({ id: c.id, title: c.titleEn, session: c.session?.number ?? null })),
    };
  }
  return view;
}

/** Every class day as rows for the CSV export: one row per student and day. */
export async function boardExportRows(offeringId: string) {
  const offering = await boardDb.offering.findUniqueOrThrow({ where: { id: offeringId }, select: { boardSettings: true } });
  const settings = readBoardSettings(offering.boardSettings);
  const days = await boardDb.boardSession.findMany({ where: { offeringId }, orderBy: { day: 'asc' }, include: { events: true } });
  const rows: (string | number | null)[][] = [];
  for (const s of days) {
    const events = s.events.map((e) => ({ teamId: e.teamId, userId: e.userId, points: e.points }));
    if (!hasActivity(events, !!s.quizCountedAt)) continue;
    const q = await quizResults(s, settings);
    const absent = new Set(s.absentIds);
    const roles = readRoles(s.roles);
    for (const t of readSnapshot(s.teams)) {
      const st = teamStats(t, events, absent, settings, { counted: !!s.quizCountedAt, results: q.results });
      for (const m of t.members) {
        const result = q.results.get(m.id);
        rows.push([
          s.day, t.name, m.name, absent.has(m.id) ? 'absent' : 'present', roles[m.id] ?? '', st.perMember.get(m.id) ?? 0,
          result === undefined ? '' : Math.round(result * 100), st.score, st.allIn ? 'yes' : 'no', s.quizCountedAt ? st.quizBonus : '',
        ]);
      }
    }
  }
  return rows;
}
