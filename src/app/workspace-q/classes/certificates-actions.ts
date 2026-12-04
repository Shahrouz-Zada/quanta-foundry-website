'use server';

// =============================================================================
// Q Builders Phase 2: awards and certificates. Staff give awards and issue or
// withdraw certificates; a holder can turn a certificate's public page off.
// =============================================================================

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { auth } from '@/auth';
import { localizeError } from '@/lib/server-messages-server';
import { audit, getClassViewer } from '@/lib/workspace-files-server';
import { buildersDb as db } from '@/lib/builders-server';
import { AWARD_KINDS } from '@/lib/certificates';
import {
  issueCourseCertificates as issueCourse,
  issueProjectCertificates as issueProject,
  setAward,
  setPublicLink,
  withdrawCertificate as withdraw,
} from '@/lib/certificates-server';

export type CertificatesResult = { ok: true; count?: number } | { ok: false; error: string };

class UserError extends Error {}

async function fail(error: unknown): Promise<{ ok: false; error: string }> {
  let message = 'Something went wrong. Please try again.';
  if (error instanceof UserError) message = error.message;
  else if (error instanceof z.ZodError) message = error.issues[0]?.message ?? 'Invalid input.';
  else console.error('Certificates action failed:', error);
  return { ok: false, error: await localizeError(message) };
}

const id = z.string().min(1).max(64);

async function staffOf(offeringId: string) {
  const check = await getClassViewer(offeringId);
  if (check.status !== 'ok' || check.viewer.role !== 'staff') throw new UserError('You don’t have permission to do this.');
  return check;
}

function refresh(offeringId: string) {
  revalidatePath(`/workspace-q/${offeringId}/builders`);
  revalidatePath('/builders');
  revalidatePath('/workspace-q/account');
}

const issuerOf = (user: { id: string; name: string | null; email: string }) => ({ id: user.id, name: user.name?.trim() || '' });

/** Gives a cohort award to a published page (it moves if another page had it), or takes it back. */
export async function setProjectAward(input: { projectId: string; kind: string; on: boolean }): Promise<CertificatesResult> {
  try {
    const data = z.object({ projectId: id, kind: z.enum(AWARD_KINDS), on: z.boolean() }).parse(input);
    const p = await db.showcaseProject.findUnique({ where: { id: data.projectId }, select: { id: true, offeringId: true, publishedAt: true } });
    if (!p) throw new UserError('This project page no longer exists. Refresh the page.');
    const check = await staffOf(p.offeringId);
    if (data.on && !p.publishedAt) throw new UserError('Only published pages can receive an award.');
    await setAward(p.id, data.kind, data.on);
    await audit(db, {
      offeringId: p.offeringId, actorId: check.user.id, action: data.on ? 'builders.award' : 'builders.award_remove', entity: 'ShowcaseProject', entityId: p.id, details: { kind: data.kind },
    });
    refresh(p.offeringId);
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

/** Course certificates for the chosen students. */
export async function issueCourseCertificates(input: { offeringId: string; userIds: string[] }): Promise<CertificatesResult> {
  try {
    const data = z.object({ offeringId: id, userIds: z.array(id).min(1, 'Choose at least one student.').max(500) }).parse(input);
    const check = await staffOf(data.offeringId);
    const count = await issueCourse(check.offering.id, data.userIds, issuerOf(check.user));
    await audit(db, { offeringId: check.offering.id, actorId: check.user.id, action: 'certificates.issue_course', entity: 'Offering', entityId: check.offering.id, details: { count } });
    refresh(check.offering.id);
    return { ok: true, count };
  } catch (error) {
    return fail(error);
  }
}

/** Project certificates for every member named on a published page of the class. */
export async function issueProjectCertificates(input: { offeringId: string }): Promise<CertificatesResult> {
  try {
    const data = z.object({ offeringId: id }).parse(input);
    const check = await staffOf(data.offeringId);
    const count = await issueProject(check.offering.id, issuerOf(check.user));
    await audit(db, { offeringId: check.offering.id, actorId: check.user.id, action: 'certificates.issue_project', entity: 'Offering', entityId: check.offering.id, details: { count } });
    refresh(check.offering.id);
    return { ok: true, count };
  } catch (error) {
    return fail(error);
  }
}

export async function withdrawCertificate(input: { certificateId: string }): Promise<CertificatesResult> {
  try {
    const data = z.object({ certificateId: id }).parse(input);
    const c = await db.certificate.findUnique({ where: { id: data.certificateId }, select: { id: true, offeringId: true } });
    if (!c || !c.offeringId) throw new UserError('This certificate no longer exists. Refresh the page.');
    const check = await staffOf(c.offeringId);
    await withdraw(c.id);
    await audit(db, { offeringId: c.offeringId, actorId: check.user.id, action: 'certificates.withdraw', entity: 'Certificate', entityId: c.id });
    refresh(c.offeringId);
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

/** The holder turns their certificate's public verification page on or off. */
export async function setCertificateLink(input: { certificateId: string; on: boolean }): Promise<CertificatesResult> {
  try {
    const data = z.object({ certificateId: id, on: z.boolean() }).parse(input);
    const session = await auth();
    if (!session?.user?.id) throw new UserError('Sign in first.');
    if (!(await setPublicLink(data.certificateId, session.user.id, data.on))) throw new UserError('This certificate no longer exists. Refresh the page.');
    revalidatePath('/workspace-q/account');
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}
