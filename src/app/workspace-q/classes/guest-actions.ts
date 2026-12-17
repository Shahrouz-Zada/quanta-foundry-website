'use server';

// =============================================================================
// Workspace Q · students added by name only (ClassGuest): server actions for
// the class's staff. Add names (one per line), put them in teams, rename or
// remove them, and link a name to the student's account once they join: the
// name's live-board history then moves to the account.
// =============================================================================

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { localizeError } from '@/lib/server-messages-server';
import { audit, getClassViewer } from '@/lib/workspace-files-server';
import { forgetOnBoard, guestsDb as db, moveBoardHistory } from '@/lib/class-guests-server';
import { GUEST_NAME_MAX, MAX_GUESTS, cleanName, normalizeName, parseGuestLines } from '@/lib/class-guests';

export type GuestResult =
  | { ok: true; added?: number; skipped?: string[]; teamName?: string | null; keptTeam?: boolean }
  | { ok: false; error: string };

class UserError extends Error {}

function failEn(error: unknown): { ok: false; error: string } {
  if (error instanceof UserError) return { ok: false, error: error.message };
  if (error instanceof z.ZodError) return { ok: false, error: error.issues[0]?.message ?? 'Invalid input.' };
  console.error('Class guests action failed:', error);
  const code = (error as { code?: unknown } | null)?.code;
  if (code === 'P2025') return { ok: false, error: 'This item no longer exists. Refresh the page.' };
  return { ok: false, error: 'Something went wrong. Please try again.' };
}

async function fail(error: unknown): Promise<{ ok: false; error: string }> {
  const result = failEn(error);
  return { ...result, error: await localizeError(result.error) };
}

const id = z.string().min(1).max(64);
const nameOf = (u: { name: string | null; email: string }) => u.name?.trim() || u.email.split('@')[0];

async function requireStaff(offeringId: string) {
  const check = await getClassViewer(offeringId);
  if (check.status !== 'ok' || check.viewer.role !== 'staff') throw new UserError('You don’t have permission to do this.');
  return check;
}

/** The name and its class, for staff of that class only. */
async function staffGuest(guestId: string) {
  const guest = await db.classGuest.findUnique({ where: { id: guestId } });
  if (!guest) throw new UserError('This student is no longer on the list. Refresh the page.');
  const check = await requireStaff(guest.offeringId);
  return { guest, check };
}

async function teamOfClass(offeringId: string, teamId: string | null | undefined) {
  if (!teamId) return null;
  const team = await db.team.findUnique({ where: { id: teamId }, select: { id: true, offeringId: true, name: true } });
  if (!team || team.offeringId !== offeringId) throw new UserError('This team no longer exists. Refresh the page.');
  return team;
}

function refresh(offeringId: string) {
  revalidatePath(`/workspace-q/${offeringId}/manage`);
  revalidatePath(`/workspace-q/${offeringId}/board`);
}

/** Names already used in the class (students who joined, and names added before). */
async function takenNames(offeringId: string, exceptGuestId?: string) {
  const [learners, guests] = await Promise.all([
    db.enrollment.findMany({ where: { offeringId, role: 'LEARNER' }, select: { user: { select: { name: true, email: true } } } }),
    db.classGuest.findMany({ where: { offeringId, ...(exceptGuestId ? { id: { not: exceptGuestId } } : {}) }, select: { name: true } }),
  ]);
  return new Set([...learners.map((e) => normalizeName(nameOf(e.user))), ...guests.map((g) => normalizeName(g.name))]);
}

/**
 * Adds students by name, one per line ("Name" or "Name, email"). Names
 * already in the class are skipped (and listed), so two people are never
 * confused on the board.
 */
export async function addGuests(input: { offeringId: string; text: string; teamId?: string | null }): Promise<GuestResult> {
  try {
    const data = z.object({ offeringId: id, text: z.string().max(20000, 'That text is too long.'), teamId: id.nullable().optional() }).parse(input);
    const check = await requireStaff(data.offeringId);
    const offeringId = check.offering.id;
    const { lines, problems } = parseGuestLines(data.text);
    if (problems.length > 0) throw new UserError(problems[0]);
    if (lines.length === 0) throw new UserError('Please enter a name.');
    const team = await teamOfClass(offeringId, data.teamId);
    const count = await db.classGuest.count({ where: { offeringId } });
    if (count + lines.length > MAX_GUESTS) throw new UserError(`A class can have at most ${MAX_GUESTS} students added by name.`);
    const taken = await takenNames(offeringId);
    const skipped: string[] = [];
    const fresh = lines.filter((l) => {
      const key = normalizeName(l.name);
      if (taken.has(key)) {
        skipped.push(l.name);
        return false;
      }
      taken.add(key);
      return true;
    });
    if (fresh.length > 0) {
      await db.$transaction(async (tx) => {
        await tx.classGuest.createMany({
          data: fresh.map((l) => ({ offeringId, name: l.name, email: l.email, teamId: team?.id ?? null, createdById: check.user.id })),
        });
        await audit(tx, { offeringId, actorId: check.user.id, action: 'guest.add', entity: 'ClassGuest', entityId: offeringId, details: { count: fresh.length } });
      });
    }
    refresh(offeringId);
    return { ok: true, added: fresh.length, skipped };
  } catch (error) {
    return fail(error);
  }
}

/** Corrects a name or its email. */
export async function updateGuest(input: { guestId: string; name: string; email?: string | null }): Promise<GuestResult> {
  try {
    const data = z
      .object({
        guestId: id,
        name: z.string().max(GUEST_NAME_MAX, 'That name is too long.'),
        email: z.string().trim().toLowerCase().max(254).email('Check the email address.').nullable().optional().or(z.literal('')),
      })
      .parse(input);
    const { guest, check } = await staffGuest(data.guestId);
    const name = cleanName(data.name);
    if (!name) throw new UserError('Please enter a name.');
    if ((await takenNames(guest.offeringId, guest.id)).has(normalizeName(name))) {
      throw new UserError('This name is already in the class. Add an initial to tell the two apart.');
    }
    await db.$transaction(async (tx) => {
      await tx.classGuest.update({ where: { id: guest.id }, data: { name, email: data.email ? data.email : null } });
      await audit(tx, { offeringId: guest.offeringId, actorId: check.user.id, action: 'guest.edit', entity: 'ClassGuest', entityId: guest.id });
    });
    refresh(guest.offeringId);
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

/** Puts a name in a team (or none). */
export async function setGuestTeam(input: { guestId: string; teamId: string | null }): Promise<GuestResult> {
  try {
    const data = z.object({ guestId: id, teamId: id.nullable() }).parse(input);
    const { guest, check } = await staffGuest(data.guestId);
    const team = await teamOfClass(guest.offeringId, data.teamId);
    await db.$transaction(async (tx) => {
      await tx.classGuest.update({ where: { id: guest.id }, data: { teamId: team?.id ?? null } });
      await audit(tx, { offeringId: guest.offeringId, actorId: check.user.id, action: 'guest.team', entity: 'ClassGuest', entityId: guest.id, details: { teamId: team?.id ?? null } });
    });
    refresh(guest.offeringId);
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

/** Removes a name. Like a deleted account: its points stay with the team, without the name. */
export async function removeGuest(input: { guestId: string }): Promise<GuestResult> {
  try {
    const data = z.object({ guestId: id }).parse(input);
    const { guest, check } = await staffGuest(data.guestId);
    await db.$transaction(async (tx) => {
      await forgetOnBoard(tx, guest.offeringId, guest.id);
      await tx.classGuest.delete({ where: { id: guest.id } });
      await audit(tx, { offeringId: guest.offeringId, actorId: check.user.id, action: 'guest.remove', entity: 'ClassGuest', entityId: guest.id });
    });
    refresh(guest.offeringId);
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

/**
 * Links a name to a student who joined the class: the name's attendance,
 * points, lead turns and typed quiz results move to the student's account, and
 * the name goes. A student without a team joins the name's team; a student who
 * already has a team keeps it. This cannot be undone.
 */
export async function linkGuest(input: { guestId: string; userId: string }): Promise<GuestResult> {
  try {
    const data = z.object({ guestId: id, userId: id }).parse(input);
    const { guest, check } = await staffGuest(data.guestId);
    const enrolment = await db.enrollment.findUnique({
      where: { offeringId_userId: { offeringId: guest.offeringId, userId: data.userId } },
      select: { role: true, user: { select: { id: true, name: true, email: true, deletedAt: true } } },
    });
    if (enrolment?.role !== 'LEARNER' || enrolment.user.deletedAt) throw new UserError('Choose a student who has joined this class.');
    const user = enrolment.user;
    const current = await db.teamMember.findUnique({
      where: { offeringId_userId: { offeringId: guest.offeringId, userId: user.id } },
      select: { team: { select: { name: true } } },
    });
    const team = guest.teamId ? await db.team.findUnique({ where: { id: guest.teamId }, select: { id: true, name: true, offeringId: true } }) : null;
    await db.$transaction(async (tx) => {
      await moveBoardHistory(tx, guest.offeringId, guest.id, { id: user.id, name: nameOf(user) });
      if (!current && team && team.offeringId === guest.offeringId) {
        await tx.teamMember.create({ data: { teamId: team.id, offeringId: guest.offeringId, userId: user.id } });
      }
      await tx.classGuest.delete({ where: { id: guest.id } });
      await audit(tx, {
        offeringId: guest.offeringId, actorId: check.user.id, action: 'guest.link', entity: 'ClassGuest', entityId: guest.id, details: { userId: user.id },
      });
    });
    refresh(guest.offeringId);
    return { ok: true, teamName: current?.team.name ?? team?.name ?? null, keptTeam: !!current };
  } catch (error) {
    return fail(error);
  }
}
