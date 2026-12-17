import 'server-only';

// =============================================================================
// Workspace Q · students added by name only: moving a name's live-board
// history to the student's account once they join (linking), and removing a
// name. See lib/class-guests.ts for the rules and the prisma ClassGuest model.
// =============================================================================

import { Prisma, type PrismaClient } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { readSnapshot, type SnapshotTeam } from '@/lib/live-board';

export const guestsDb = prisma as PrismaClient;

type Tx = Prisma.TransactionClient;

const objectOf = (raw: unknown): Record<string, unknown> => (raw && typeof raw === 'object' && !Array.isArray(raw) ? { ...(raw as Record<string, unknown>) } : {});
const byName = (a: { id: string; name: string }, b: { id: string; name: string }) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id);

/**
 * Every live-board day of the class: what was the name's (attendance, lead
 * turns, typed quiz results, the reporter, personal points) becomes the
 * account's. On a day where both appear, the account's own entries win and the
 * name's entry is dropped (its points still move to the account).
 */
export async function moveBoardHistory(tx: Tx, offeringId: string, fromId: string, to: { id: string; name: string }): Promise<number> {
  const sessions = await tx.boardSession.findMany({
    where: { offeringId },
    select: { id: true, teams: true, absentIds: true, roles: true, quizManual: true, reporter: true },
  });
  let days = 0;
  for (const s of sessions) {
    const teams = readSnapshot(s.teams);
    const roles = objectOf(s.roles);
    const manual = objectOf(s.quizManual);
    const reporter = objectOf(s.reporter);
    const onBoard = (id: string) => teams.some((t) => t.members.some((m) => m.id === id));
    const touched =
      onBoard(fromId) || s.absentIds.includes(fromId) || fromId in roles || fromId in manual || reporter.userId === fromId;
    if (!touched) continue;
    const both = onBoard(to.id);
    const nextTeams: SnapshotTeam[] = teams.map((t) => ({
      ...t,
      members: (both
        ? t.members.filter((m) => m.id !== fromId)
        : t.members.map((m) => (m.id === fromId ? { id: to.id, name: to.name } : m))
      ).sort(byName),
    }));
    const absent = new Set(s.absentIds);
    if (absent.delete(fromId) && !both) absent.add(to.id);
    for (const map of [roles, manual]) {
      if (fromId in map) {
        if (!(to.id in map) && !both) map[to.id] = map[fromId];
        delete map[fromId];
      }
    }
    await tx.boardSession.update({
      where: { id: s.id },
      data: {
        teams: nextTeams as object,
        absentIds: [...absent],
        roles: roles as Prisma.InputJsonObject,
        quizManual: manual as Prisma.InputJsonObject,
        ...(reporter.userId === fromId ? { reporter: { ...reporter, userId: to.id } as Prisma.InputJsonObject } : {}),
      },
    });
    days++;
  }
  await tx.boardEvent.updateMany({ where: { offeringId, userId: fromId }, data: { userId: to.id } });
  return days;
}

/**
 * A name removed from the class: like a deleted account, its points stay with
 * the team without a name; its attendance, lead turns, typed quiz results and
 * place in each day's team list go.
 */
export async function forgetOnBoard(tx: Tx, offeringId: string, id: string) {
  await tx.boardEvent.updateMany({ where: { offeringId, userId: id }, data: { userId: null } });
  const sessions = await tx.boardSession.findMany({
    where: { offeringId },
    select: { id: true, teams: true, absentIds: true, roles: true, quizManual: true, reporter: true },
  });
  for (const s of sessions) {
    const teams = readSnapshot(s.teams);
    const roles = objectOf(s.roles);
    const manual = objectOf(s.quizManual);
    const reporter = objectOf(s.reporter);
    const touched =
      teams.some((t) => t.members.some((m) => m.id === id)) || s.absentIds.includes(id) || id in roles || id in manual || reporter.userId === id;
    if (!touched) continue;
    delete roles[id];
    delete manual[id];
    await tx.boardSession.update({
      where: { id: s.id },
      data: {
        teams: teams.map((t) => ({ ...t, members: t.members.filter((m) => m.id !== id) })) as object,
        absentIds: s.absentIds.filter((x) => x !== id),
        roles: roles as Prisma.InputJsonObject,
        quizManual: manual as Prisma.InputJsonObject,
        ...(reporter.userId === id ? { reporter: Prisma.DbNull } : {}),
      },
    });
  }
}
