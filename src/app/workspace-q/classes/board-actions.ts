'use server';

// =============================================================================
// Workspace Q · live session board: server actions. Staff run the board
// (points, attendance, team leads, reporter, exit quiz, settings); everyone in the
// class can read it. Every action checks again who is asking.
// =============================================================================

import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { readConfig } from '@/lib/workspace-activities';
import { localizeError } from '@/lib/server-messages-server';
import { audit, getClassViewer } from '@/lib/workspace-files-server';
import { boardDb as db, boardVersion, ensureBoardSession, loadBoardView, readManual, settleSessionLeads, type BoardView } from '@/lib/live-board-server';
import {
  LEAD,
  THINK_CHOICES,
  boardSettingsSchema,
  effectiveState,
  isDay,
  parisDay,
  pickReporter as drawReporter,
  pointsFor,
  readBoardSettings,
  readReporter,
  readSnapshot,
  type EventKind,
} from '@/lib/live-board';

export type BoardResult = { ok: true; view?: BoardView } | { ok: false; error: string };

class UserError extends Error {}

function failEn(error: unknown): { ok: false; error: string } {
  if (error instanceof UserError) return { ok: false, error: error.message };
  if (error instanceof z.ZodError) return { ok: false, error: error.issues[0]?.message ?? 'Invalid input.' };
  console.error('Live board action failed:', error);
  return { ok: false, error: 'Something went wrong. Please try again.' };
}

async function fail(error: unknown): Promise<{ ok: false; error: string }> {
  const result = failEn(error);
  return { ...result, error: await localizeError(result.error) };
}

const id = z.string().min(1).max(64);
const day = z.string().refine(isDay, 'Invalid date.');

/** Staff of this class, and that day's board session. */
async function staffBoard(offeringId: string, boardDay: string) {
  const check = await getClassViewer(offeringId);
  if (check.status !== 'ok' || check.viewer.role !== 'staff') throw new UserError('You don’t have permission to do this.');
  const session = await ensureBoardSession(check.offering.id, boardDay);
  return { check, session, offeringId: check.offering.id };
}

async function view(offeringId: string, boardDay: string): Promise<BoardResult> {
  const check = await getClassViewer(offeringId);
  if (check.status !== 'ok') return { ok: true };
  return { ok: true, view: await loadBoardView(check.offering.id, boardDay, check.viewer) };
}

/** Marks the session as changed, so every screen picks the change up. */
const touch = (sessionId: string) => db.boardSession.update({ where: { id: sessionId }, data: { updatedAt: new Date() } });

// -----------------------------------------------------------------------------
// Reading (everyone in the class)
// -----------------------------------------------------------------------------

/**
 * The board as this viewer sees it. Students and observers always get today's
 * board. With `since`, an unchanged board answers `{ ok: true }` only.
 */
export async function getBoard(input: { offeringId: string; day?: string; since?: string }): Promise<BoardResult & { unchanged?: boolean }> {
  try {
    const data = z.object({ offeringId: id, day: day.optional(), since: z.string().max(200).optional() }).parse(input);
    const check = await getClassViewer(data.offeringId);
    if (check.status !== 'ok') throw new UserError('You don’t have permission to do this.');
    const boardDay = check.viewer.role === 'staff' && data.day ? data.day : parisDay();
    if (data.since && data.since === (await boardVersion(check.offering.id, boardDay))) {
      return { ok: true, unchanged: true };
    }
    return { ok: true, view: await loadBoardView(check.offering.id, boardDay, check.viewer) };
  } catch (error) {
    return fail(error);
  }
}

// -----------------------------------------------------------------------------
// Points
// -----------------------------------------------------------------------------

export async function addPoint(input: { offeringId: string; day: string; teamId: string; kind: 'answer' | 'milestone' | 'member'; userId?: string | null }): Promise<BoardResult> {
  try {
    const data = z
      .object({ offeringId: id, day, teamId: id, kind: z.enum(['answer', 'milestone', 'member']), userId: id.nullable().optional() })
      .parse(input);
    const { check, session, offeringId } = await staffBoard(data.offeringId, data.day);
    const team = readSnapshot(session.teams).find((t) => t.id === data.teamId);
    if (!team) throw new UserError('This team is not on the board. Refresh the page.');
    const userId = data.kind === 'member' ? data.userId ?? null : null;
    if (data.kind === 'member' && (!userId || !team.members.some((m) => m.id === userId))) {
      throw new UserError('This student is not in that team. Refresh the page.');
    }
    const settings = readBoardSettings((await db.offering.findUniqueOrThrow({ where: { id: offeringId }, select: { boardSettings: true } })).boardSettings);
    await db.$transaction([
      db.boardEvent.create({
        data: { boardSessionId: session.id, offeringId, teamId: team.id, userId, kind: data.kind, points: pointsFor(data.kind, settings), createdById: check.user.id },
      }),
      touch(session.id),
    ]);
    return view(offeringId, data.day);
  } catch (error) {
    return fail(error);
  }
}

export async function removePoint(input: { offeringId: string; eventId: string }): Promise<BoardResult> {
  try {
    const data = z.object({ offeringId: id, eventId: id }).parse(input);
    const event = await db.boardEvent.findUnique({ where: { id: data.eventId }, include: { boardSession: { select: { day: true, offeringId: true } } } });
    if (!event || event.boardSession.offeringId !== data.offeringId) throw new UserError('This point no longer exists. Refresh the page.');
    const { session, offeringId } = await staffBoard(data.offeringId, event.boardSession.day);
    await db.$transaction([db.boardEvent.delete({ where: { id: event.id } }), touch(session.id)]);
    return view(offeringId, event.boardSession.day);
  } catch (error) {
    return fail(error);
  }
}

export async function undoLastPoint(input: { offeringId: string; day: string }): Promise<BoardResult> {
  try {
    const data = z.object({ offeringId: id, day }).parse(input);
    const { session, offeringId } = await staffBoard(data.offeringId, data.day);
    const last = await db.boardEvent.findFirst({ where: { boardSessionId: session.id }, orderBy: { createdAt: 'desc' } });
    if (last) await db.$transaction([db.boardEvent.delete({ where: { id: last.id } }), touch(session.id)]);
    return view(offeringId, data.day);
  } catch (error) {
    return fail(error);
  }
}

// -----------------------------------------------------------------------------
// Attendance and team leads
// -----------------------------------------------------------------------------

export async function setAbsent(input: { offeringId: string; day: string; userId: string; absent: boolean }): Promise<BoardResult> {
  try {
    const data = z.object({ offeringId: id, day, userId: id, absent: z.boolean() }).parse(input);
    const { session, offeringId } = await staffBoard(data.offeringId, data.day);
    if (!readSnapshot(session.teams).some((t) => t.members.some((m) => m.id === data.userId))) {
      throw new UserError('This student is not on the board. Refresh the page.');
    }
    const absentIds = new Set(session.absentIds);
    if (data.absent) absentIds.add(data.userId);
    else absentIds.delete(data.userId);
    const saved = await db.boardSession.update({ where: { id: session.id }, data: { absentIds: [...absentIds] } });
    // A lead marked absent hands over to the next member in turn (on an earlier
    // day, only if that day had leads: days from before leads stay as they were).
    if (data.day === parisDay() || Object.values(readLeadsOnly(saved.roles)).length > 0) await settleSessionLeads(saved);
    return view(offeringId, data.day);
  } catch (error) {
    return fail(error);
  }
}

/** Staff choose a team's lead for that day (a present member of the team). */
export async function setLead(input: { offeringId: string; day: string; teamId: string; userId: string }): Promise<BoardResult> {
  try {
    const data = z.object({ offeringId: id, day, teamId: id, userId: id }).parse(input);
    const { session, offeringId } = await staffBoard(data.offeringId, data.day);
    const team = readSnapshot(session.teams).find((t) => t.id === data.teamId);
    if (!team || !team.members.some((m) => m.id === data.userId)) throw new UserError('This student is not in that team. Refresh the page.');
    if (session.absentIds.includes(data.userId)) throw new UserError('This student is marked absent. Mark them present first.');
    const roles = readLeadsOnly(session.roles);
    for (const m of team.members) delete roles[m.id];
    roles[data.userId] = LEAD;
    await db.boardSession.update({ where: { id: session.id }, data: { roles } });
    return view(offeringId, data.day);
  } catch (error) {
    return fail(error);
  }
}

/** Every team's lead chosen again by turn (undoes staff's own choices for that day). */
export async function rotateLeads(input: { offeringId: string; day: string }): Promise<BoardResult> {
  try {
    const data = z.object({ offeringId: id, day }).parse(input);
    const { session, offeringId } = await staffBoard(data.offeringId, data.day);
    await settleSessionLeads(session, true);
    return view(offeringId, data.day);
  } catch (error) {
    return fail(error);
  }
}

/** The leads stored for a day, other entries dropped. */
function readLeadsOnly(raw: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (raw && typeof raw === 'object') for (const [k, v] of Object.entries(raw as Record<string, unknown>)) if (v === LEAD) out[k] = LEAD;
  return out;
}

// -----------------------------------------------------------------------------
// Random reporter (today only)
// -----------------------------------------------------------------------------

export async function pickReporter(input: { offeringId: string; teamId: string | 'any'; think: number }): Promise<BoardResult> {
  try {
    const data = z
      .object({ offeringId: id, teamId: z.union([z.literal('any'), id]), think: z.number().refine((n) => (THINK_CHOICES as readonly number[]).includes(n), 'Invalid think time.') })
      .parse(input);
    const today = parisDay();
    const { session, offeringId } = await staffBoard(data.offeringId, today);
    const pick = drawReporter(readSnapshot(session.teams), new Set(session.absentIds), data.teamId);
    if (!pick) throw new UserError('Nobody to pick: the team has no student present.');
    const reporter = {
      id: crypto.randomUUID(), teamId: pick.teamId, userId: pick.userId,
      state: data.think > 0 ? 'thinking' : 'asking', until: Date.now() + data.think * 1000,
    };
    await db.boardSession.update({ where: { id: session.id }, data: { reporter } });
    return view(offeringId, today);
  } catch (error) {
    return fail(error);
  }
}

export async function revealReporter(input: { offeringId: string }): Promise<BoardResult> {
  try {
    const data = z.object({ offeringId: id }).parse(input);
    const today = parisDay();
    const { session, offeringId } = await staffBoard(data.offeringId, today);
    const r = readReporter(session.reporter);
    if (r && r.state === 'thinking') await db.boardSession.update({ where: { id: session.id }, data: { reporter: { ...r, state: 'asking', until: Date.now() } } });
    return view(offeringId, today);
  } catch (error) {
    return fail(error);
  }
}

/** Nailed it / partly / not yet (points to the reporter and the team), or cancel. */
export async function resolveReporter(input: { offeringId: string; result: 'nailed' | 'partly' | 'miss' | 'cancel' }): Promise<BoardResult> {
  try {
    const data = z.object({ offeringId: id, result: z.enum(['nailed', 'partly', 'miss', 'cancel']) }).parse(input);
    const today = parisDay();
    const { check, session, offeringId } = await staffBoard(data.offeringId, today);
    const r = readReporter(session.reporter);
    if (!r || effectiveState(r) === 'result') return view(offeringId, today);
    if (data.result === 'cancel') {
      await db.boardSession.update({ where: { id: session.id }, data: { reporter: Prisma.DbNull } });
      return view(offeringId, today);
    }
    const kind = `reporter-${data.result}` as EventKind;
    const settings = readBoardSettings((await db.offering.findUniqueOrThrow({ where: { id: offeringId }, select: { boardSettings: true } })).boardSettings);
    const points = pointsFor(kind, settings);
    await db.$transaction([
      db.boardEvent.create({ data: { boardSessionId: session.id, offeringId, teamId: r.teamId, userId: r.userId, kind, points, createdById: check.user.id } }),
      db.boardSession.update({ where: { id: session.id }, data: { reporter: { ...r, state: 'result', points } } }),
    ]);
    return view(offeringId, today);
  } catch (error) {
    return fail(error);
  }
}

// -----------------------------------------------------------------------------
// Exit quiz
// -----------------------------------------------------------------------------

export async function setBoardQuiz(input: { offeringId: string; day: string; activityId: string | null }): Promise<BoardResult> {
  try {
    const data = z.object({ offeringId: id, day, activityId: id.nullable() }).parse(input);
    const { session, offeringId } = await staffBoard(data.offeringId, data.day);
    if (data.activityId) {
      const activity = await db.activity.findUnique({ where: { id: data.activityId } });
      if (!activity || activity.offeringId !== offeringId || activity.kind !== 'QUIZ' || activity.submitter !== 'INDIVIDUAL') {
        throw new UserError('Choose an individual quiz of this class.');
      }
    }
    // Typed results are in the old quiz's points: they don't carry over.
    await db.boardSession.update({ where: { id: session.id }, data: { quizActivityId: data.activityId, quizManual: {} } });
    return view(offeringId, data.day);
  } catch (error) {
    return fail(error);
  }
}

/** A result typed by staff (null = back to the quiz's own score). */
export async function setQuizResult(input: { offeringId: string; day: string; userId: string; value: number | null }): Promise<BoardResult> {
  try {
    const data = z.object({ offeringId: id, day, userId: id, value: z.number().min(0).max(1000).nullable() }).parse(input);
    const { session, offeringId } = await staffBoard(data.offeringId, data.day);
    if (!readSnapshot(session.teams).some((t) => t.members.some((m) => m.id === data.userId))) {
      throw new UserError('This student is not on the board. Refresh the page.');
    }
    let max = readBoardSettings((await db.offering.findUniqueOrThrow({ where: { id: offeringId }, select: { boardSettings: true } })).boardSettings).quizMax;
    if (session.quizActivityId) {
      const a = await db.activity.findUnique({ where: { id: session.quizActivityId } });
      max = a ? readConfig(a.config).quiz.filter((q) => q.correct.length > 0).reduce((sum, q) => sum + q.points, 0) || 1 : max;
    }
    if (data.value !== null && data.value > max) throw new UserError(`Enter a result between 0 and ${max}.`);
    const manual = readManual(session.quizManual);
    if (data.value === null) delete manual[data.userId];
    else manual[data.userId] = data.value;
    await db.boardSession.update({ where: { id: session.id }, data: { quizManual: manual } });
    return view(offeringId, data.day);
  } catch (error) {
    return fail(error);
  }
}

/** Counting the quiz adds each team's bonus to the board (present members; no result counts 0). */
export async function setQuizCounted(input: { offeringId: string; day: string; counted: boolean }): Promise<BoardResult> {
  try {
    const data = z.object({ offeringId: id, day, counted: z.boolean() }).parse(input);
    const { session, offeringId } = await staffBoard(data.offeringId, data.day);
    await db.boardSession.update({ where: { id: session.id }, data: { quizCountedAt: data.counted ? new Date() : null } });
    return view(offeringId, data.day);
  } catch (error) {
    return fail(error);
  }
}

// -----------------------------------------------------------------------------
// Settings (point values, quiz bonus, class goal)
// -----------------------------------------------------------------------------

export async function saveBoardSettings(input: { offeringId: string; settings: unknown }): Promise<BoardResult> {
  try {
    const data = z.object({ offeringId: id, settings: z.unknown() }).parse(input);
    const check = await getClassViewer(data.offeringId);
    if (check.status !== 'ok' || check.viewer.role !== 'staff') throw new UserError('You don’t have permission to do this.');
    const parsed = boardSettingsSchema.safeParse(data.settings);
    if (!parsed.success) throw new UserError('Some values are out of range. Points go from 0 to 20.');
    await db.offering.update({ where: { id: check.offering.id }, data: { boardSettings: parsed.data } });
    await audit(db, { offeringId: check.offering.id, actorId: check.user.id, action: 'board.settings', entity: 'Offering', entityId: check.offering.id, details: parsed.data });
    // Points already given keep their value; bonuses (All in, quiz) follow the new settings.
    const today = parisDay();
    const s = await db.boardSession.findUnique({ where: { offeringId_day: { offeringId: check.offering.id, day: today } } });
    if (s) await touch(s.id);
    return view(check.offering.id, today);
  } catch (error) {
    return fail(error);
  }
}
