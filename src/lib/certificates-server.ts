import 'server-only';

// =============================================================================
// Q Builders Phase 2: cohort awards and certificates (issue, withdraw, verify).
// A certificate copies what it says when it is issued.
// =============================================================================

import { buildersDb as db, refreshCertificateAwards } from '@/lib/builders-server';
import { certificateCode, certificateKey, isAwardKind, sortAwards, type AwardKind, type CertificateKind } from '@/lib/certificates';

const nameOf = (u: { name: string | null; email: string }) => u.name?.trim() || u.email.split('@')[0];

// -----------------------------------------------------------------------------
// Awards
// -----------------------------------------------------------------------------

/**
 * Gives an award of the class to a published project (it moves if another
 * project had it), or takes it back.
 */
export async function setAward(projectId: string, kind: AwardKind, on: boolean) {
  const p = await db.showcaseProject.findUniqueOrThrow({ where: { id: projectId }, select: { id: true, offeringId: true, publishedAt: true } });
  const before = await db.showcaseAward.findUnique({ where: { offeringId_kind: { offeringId: p.offeringId, kind } } });
  if (on) {
    if (!p.publishedAt) throw new Error('not published');
    await db.showcaseAward.upsert({
      where: { offeringId_kind: { offeringId: p.offeringId, kind } },
      create: { offeringId: p.offeringId, projectId: p.id, kind },
      update: { projectId: p.id },
    });
  } else {
    await db.showcaseAward.deleteMany({ where: { offeringId: p.offeringId, kind, projectId: p.id } });
  }
  await refreshCertificateAwards([p.id, ...(before ? [before.projectId] : [])]);
}

/** Who has each award in a class: kind → project id. */
export async function classAwards(offeringId: string): Promise<Partial<Record<AwardKind, string>>> {
  const rows = await db.showcaseAward.findMany({ where: { offeringId }, select: { kind: true, projectId: true } });
  return Object.fromEntries(rows.filter((r) => isAwardKind(r.kind)).map((r) => [r.kind, r.projectId]));
}

// -----------------------------------------------------------------------------
// Issuing and withdrawing
// -----------------------------------------------------------------------------

async function uniqueCode(): Promise<string> {
  for (let i = 0; i < 10; i++) {
    const code = certificateCode();
    if (!(await db.certificate.findUnique({ where: { code } }))) return code;
  }
  throw new Error('Could not make a unique certificate code');
}

export interface Issuer {
  id: string;
  name: string;
}

/**
 * Course certificates for the chosen students of the class. A withdrawn
 * certificate chosen again is valid again, with the same code.
 */
export async function issueCourseCertificates(offeringId: string, userIds: string[], issuer: Issuer): Promise<number> {
  const offering = await db.offering.findUniqueOrThrow({ where: { id: offeringId }, select: { name: true } });
  const students = await db.enrollment.findMany({
    where: { offeringId, role: 'LEARNER', userId: { in: userIds }, user: { deletedAt: null } },
    select: { user: { select: { id: true, name: true, email: true } } },
  });
  let issued = 0;
  for (const { user } of students) {
    const key = certificateKey('course', offeringId, user.id);
    const existing = await db.certificate.findUnique({ where: { key } });
    if (existing && !existing.revokedAt) continue;
    const fields = { name: nameOf(user), courseName: offering.name, issuedById: issuer.id, issuerName: issuer.name, issuedAt: new Date(), revokedAt: null };
    if (existing) await db.certificate.update({ where: { id: existing.id }, data: fields });
    else await db.certificate.create({ data: { key, code: await uniqueCode(), kind: 'course', userId: user.id, offeringId, ...fields } });
    issued++;
  }
  return issued;
}

/** Members named on the class's published pages who don't have a project certificate yet. */
async function projectCandidates(offeringId: string) {
  const credits = await db.showcaseCredit.findMany({
    where: { named: true, user: { deletedAt: null }, project: { offeringId, publishedAt: { not: null } } },
    select: { userId: true, projectId: true, user: { select: { name: true, email: true } }, project: { select: { title: true, published: true } } },
  });
  const keys = credits.map((c) => certificateKey('project', c.projectId, c.userId));
  const existing = new Set((await db.certificate.findMany({ where: { key: { in: keys } }, select: { key: true } })).map((c) => c.key));
  return credits.filter((c) => !existing.has(certificateKey('project', c.projectId, c.userId)));
}

export async function projectCertificatesToIssue(offeringId: string): Promise<number> {
  return (await projectCandidates(offeringId)).length;
}

/** Project certificates for every member named on a published page of the class (new ones only). */
export async function issueProjectCertificates(offeringId: string, issuer: Issuer): Promise<number> {
  const offering = await db.offering.findUniqueOrThrow({ where: { id: offeringId }, select: { name: true } });
  const todo = await projectCandidates(offeringId);
  for (const c of todo) {
    const awards = await db.showcaseAward.findMany({ where: { projectId: c.projectId }, select: { kind: true } });
    const published = c.project.published as { title?: string } | null;
    await db.certificate.create({
      data: {
        key: certificateKey('project', c.projectId, c.userId),
        code: await uniqueCode(),
        kind: 'project',
        userId: c.userId,
        offeringId,
        projectId: c.projectId,
        name: nameOf(c.user),
        courseName: offering.name,
        projectTitle: published?.title || c.project.title,
        awards: sortAwards(awards.map((a) => a.kind)),
        issuedById: issuer.id,
        issuerName: issuer.name,
      },
    });
  }
  return todo.length;
}

export async function withdrawCertificate(certificateId: string) {
  await db.certificate.update({ where: { id: certificateId }, data: { revokedAt: new Date() } });
}

// -----------------------------------------------------------------------------
// Reading
// -----------------------------------------------------------------------------

export interface CertificateView {
  id: string;
  code: string;
  kind: CertificateKind;
  userId: string;
  offeringId: string | null;
  name: string;
  courseName: string;
  projectTitle: string;
  awards: string[];
  issuerName: string;
  issuedAt: string;
  publicLink: boolean;
  revokedAt: string | null;
}

type Row = NonNullable<Awaited<ReturnType<typeof db.certificate.findFirst>>>;
const view = (c: Row): CertificateView => ({
  id: c.id,
  code: c.code,
  kind: c.kind === 'project' ? 'project' : 'course',
  userId: c.userId,
  offeringId: c.offeringId,
  name: c.name,
  courseName: c.courseName,
  projectTitle: c.projectTitle,
  awards: sortAwards(c.awards),
  issuerName: c.issuerName,
  issuedAt: c.issuedAt.toISOString(),
  publicLink: c.publicLink,
  revokedAt: c.revokedAt?.toISOString() ?? null,
});

/** Staff: every certificate of the class, withdrawn ones included. */
export async function classCertificates(offeringId: string): Promise<CertificateView[]> {
  const rows = await db.certificate.findMany({ where: { offeringId }, orderBy: [{ kind: 'asc' }, { name: 'asc' }] });
  return rows.map(view);
}

/** The holder's valid certificates. */
export async function myCertificates(userId: string): Promise<CertificateView[]> {
  const rows = await db.certificate.findMany({ where: { userId, revokedAt: null }, orderBy: { issuedAt: 'desc' } });
  return rows.map(view);
}

export async function certificateById(id: string): Promise<CertificateView | null> {
  const row = await db.certificate.findUnique({ where: { id } });
  return row ? view(row) : null;
}

/**
 * The public verification page: nothing when the code is unknown or the
 * holder turned the page off; only "withdrawn" (no name) when staff withdrew it.
 */
export async function verifyCertificate(code: string): Promise<{ state: 'valid'; certificate: CertificateView } | { state: 'withdrawn' } | null> {
  const row = await db.certificate.findUnique({ where: { code } });
  if (!row || !row.publicLink) return null;
  if (row.revokedAt) return { state: 'withdrawn' };
  return { state: 'valid', certificate: view(row) };
}

export async function setPublicLink(certificateId: string, userId: string, on: boolean): Promise<boolean> {
  const r = await db.certificate.updateMany({ where: { id: certificateId, userId }, data: { publicLink: on } });
  return r.count === 1;
}
