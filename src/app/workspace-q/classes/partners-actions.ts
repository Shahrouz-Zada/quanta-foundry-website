'use server';

// =============================================================================
// Q Builders Phase 3: partners. Administrators invite partners and handle
// meeting requests; partners ask to meet students; students keep their
// profile and answer requests. Every action checks who asks.
// =============================================================================

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { auth } from '@/auth';
import { localizeError } from '@/lib/server-messages-server';
import { buildersDb as db } from '@/lib/builders-server';
import { cleanLinkedIn } from '@/lib/builders';
import { partnerViewer, openRequestExists } from '@/lib/partners-server';
import { MAX_MESSAGE, STAFF_MOVES, cleanEmail, isEmail, profileSchema, type ProfileInput } from '@/lib/partners';

export type PartnersResult = { ok: true } | { ok: false; error: string };

class UserError extends Error {}

async function fail(error: unknown): Promise<{ ok: false; error: string }> {
  let message = 'Something went wrong. Please try again.';
  if (error instanceof UserError) message = error.message;
  else if (error instanceof z.ZodError) message = error.issues[0]?.message ?? 'Invalid input.';
  else console.error('Partners action failed:', error);
  return { ok: false, error: await localizeError(message) };
}

const id = z.string().min(1).max(64);

function refresh() {
  revalidatePath('/partners');
  revalidatePath('/partners/manage');
  revalidatePath('/workspace-q/account');
}

async function admin() {
  const v = await partnerViewer();
  if (!v?.admin) throw new UserError('You don’t have permission to do this.');
  return v;
}

// -----------------------------------------------------------------------------
// Administrators
// -----------------------------------------------------------------------------

export async function addPartner(input: { company: string; email: string }): Promise<PartnersResult> {
  try {
    const data = z
      .object({ company: z.string().trim().min(1, 'Enter the company’s name.').max(120), email: z.string().trim().max(254) })
      .parse(input);
    const v = await admin();
    const email = cleanEmail(data.email);
    if (!isEmail(email)) throw new UserError('Enter a valid email address.');
    const existing = await db.partner.findUnique({ where: { email } });
    if (existing && !existing.removedAt) throw new UserError('This email already has access.');
    if (existing) await db.partner.update({ where: { id: existing.id }, data: { company: data.company, removedAt: null, addedById: v.user.id } });
    else await db.partner.create({ data: { company: data.company, email, addedById: v.user.id } });
    refresh();
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

/** Removes (or gives back) a partner's access. Their history stays. */
export async function setPartnerAccess(input: { partnerId: string; active: boolean }): Promise<PartnersResult> {
  try {
    const data = z.object({ partnerId: id, active: z.boolean() }).parse(input);
    await admin();
    await db.partner.update({ where: { id: data.partnerId }, data: { removedAt: data.active ? null : new Date() } });
    refresh();
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

/** Staff move a request on: ask the student, close it, or mark the introduction as made. */
export async function moveRequest(input: { requestId: string; to: 'asked' | 'closed' | 'introduced'; note?: string }): Promise<PartnersResult> {
  try {
    const data = z.object({ requestId: id, to: z.enum(['asked', 'closed', 'introduced']), note: z.string().trim().max(500).optional().default('') }).parse(input);
    await admin();
    const r = await db.meetRequest.findUnique({ where: { id: data.requestId }, include: { student: { select: { openToOpportunities: true, deletedAt: true } } } });
    if (!r) throw new UserError('This request no longer exists. Refresh the page.');
    if (!STAFF_MOVES[r.status]?.includes(data.to)) throw new UserError('This request has already moved on. Refresh the page.');
    if (data.to === 'asked' && (!r.student.openToOpportunities || r.student.deletedAt)) throw new UserError('This student is no longer open to opportunities.');
    await db.meetRequest.update({ where: { id: r.id }, data: { status: data.to, ...(data.to === 'closed' ? { staffNote: data.note } : {}) } });
    refresh();
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

// -----------------------------------------------------------------------------
// Partners
// -----------------------------------------------------------------------------

export async function sendMeetRequest(input: { studentId: string; message: string }): Promise<PartnersResult> {
  try {
    const data = z
      .object({ studentId: id, message: z.string().trim().min(1, 'Write a short message.').max(MAX_MESSAGE, `The message can be up to ${MAX_MESSAGE} characters.`) })
      .parse(input);
    const v = await partnerViewer();
    if (!v?.partner) throw new UserError('Only invited partners can do this.');
    const student = await db.user.findUnique({ where: { id: data.studentId }, select: { openToOpportunities: true, deletedAt: true } });
    if (!student || !student.openToOpportunities || student.deletedAt) throw new UserError('This student is no longer open to opportunities.');
    if (await openRequestExists(v.partner.id, data.studentId)) throw new UserError('You have already asked to meet this student.');
    await db.meetRequest.create({ data: { partnerId: v.partner.id, studentId: data.studentId, message: data.message } });
    refresh();
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

// -----------------------------------------------------------------------------
// Students
// -----------------------------------------------------------------------------

export async function saveTalentProfile(input: ProfileInput): Promise<PartnersResult> {
  try {
    const data = profileSchema.parse(input);
    const session = await auth();
    if (!session?.user?.id) throw new UserError('Sign in first.');
    const fields = { ...data, linkedinUrl: data.linkedinUrl ? cleanLinkedIn(data.linkedinUrl)! : '' };
    await db.talentProfile.upsert({ where: { userId: session.user.id }, create: { userId: session.user.id, ...fields }, update: fields });
    refresh();
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

/** The student accepts or declines a partner's request that Quanta Foundry passed on. */
export async function answerMeetRequest(input: { requestId: string; accept: boolean }): Promise<PartnersResult> {
  try {
    const data = z.object({ requestId: id, accept: z.boolean() }).parse(input);
    const session = await auth();
    if (!session?.user?.id) throw new UserError('Sign in first.');
    const r = await db.meetRequest.updateMany({
      where: { id: data.requestId, studentId: session.user.id, status: 'asked' },
      data: { status: data.accept ? 'accepted' : 'declined', answeredAt: new Date() },
    });
    if (r.count !== 1) throw new UserError('This request has already moved on. Refresh the page.');
    refresh();
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}
