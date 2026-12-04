import 'server-only';

// =============================================================================
// Q Builders: loading and saving choices and project pages; publishing copies
// the page and its images so it survives the class's data deletion.
// =============================================================================

import { Prisma, type PrismaClient } from '@prisma/client';
import { del, put } from '@vercel/blob';
import { prisma } from '@/lib/prisma';
import { readStored } from '@/lib/privacy-server';
import type { FileViewer } from '@/lib/workspace-files';
import {
  CONSENT_KINDS,
  creditName,
  imageType,
  readDraftImages,
  readPublished,
  slugFor,
  type BuilderChoices,
  type ConsentKind,
  type DraftImage,
  type PublishedProject,
} from '@/lib/builders';
import { sortAwards } from '@/lib/certificates';

export const buildersDb = prisma as PrismaClient;

const nameOf = (u: { name: string | null; email: string }) => u.name?.trim() || u.email.split('@')[0];

// -----------------------------------------------------------------------------
// Choices
// -----------------------------------------------------------------------------

export async function loadChoices(userId: string): Promise<BuilderChoices & { updatedAt: string | null }> {
  const u = await buildersDb.user.findUniqueOrThrow({
    where: { id: userId },
    select: { buildersNews: true, keepAccount: true, openToOpportunities: true, buildersUpdatedAt: true },
  });
  return { news: u.buildersNews, keepAccount: u.keepAccount, opportunities: u.openToOpportunities, updatedAt: u.buildersUpdatedAt?.toISOString() ?? null };
}

/** Saves the choices that changed, with one consent line each (what, yes or no, when, from where). */
export async function saveChoices(userId: string, next: BuilderChoices, source: 'end-of-course' | 'my-data', offeringId: string | null) {
  const before = await loadChoices(userId);
  const changed = CONSENT_KINDS.filter((k) => before[k] !== next[k]);
  if (changed.length === 0) return before;
  const now = new Date();
  await buildersDb.$transaction([
    buildersDb.user.update({
      where: { id: userId },
      data: { buildersNews: next.news, keepAccount: next.keepAccount, openToOpportunities: next.opportunities, buildersUpdatedAt: now },
    }),
    buildersDb.builderConsent.createMany({
      data: changed.map((kind: ConsentKind) => ({ userId, kind, granted: next[kind], source, offeringId })),
    }),
    // No longer open to opportunities: partners' requests still waiting are closed.
    ...(before.opportunities && !next.opportunities
      ? [buildersDb.meetRequest.updateMany({ where: { studentId: userId, status: { in: ['new', 'asked'] } }, data: { status: 'closed', staffNote: 'The student is no longer open to opportunities.' } })]
      : []),
  ]);
  return loadChoices(userId);
}

// -----------------------------------------------------------------------------
// Project pages inside a class
// -----------------------------------------------------------------------------

/** Whose project page this student works on: their team's, or their own without a team. */
export const projectOwnerKey = (viewer: FileViewer) => (viewer.teamId ? `team:${viewer.teamId}` : `user:${viewer.userId}`);

/** The people who decide about being named: today's team members, and anyone who already answered. */
export async function eligibleMembers(offeringId: string, ownerKey: string, projectId: string | null) {
  const ids = new Set<string>();
  if (ownerKey.startsWith('team:')) {
    const members = await buildersDb.teamMember.findMany({ where: { offeringId, teamId: ownerKey.slice(5) }, select: { userId: true } });
    members.forEach((m) => ids.add(m.userId));
  } else ids.add(ownerKey.slice(5));
  if (projectId) (await buildersDb.showcaseCredit.findMany({ where: { projectId }, select: { userId: true } })).forEach((c) => ids.add(c.userId));
  const users = await buildersDb.user.findMany({ where: { id: { in: [...ids] }, deletedAt: null }, select: { id: true, name: true, email: true } });
  return users.map((u) => ({ id: u.id, name: nameOf(u) })).sort((a, b) => a.name.localeCompare(b.name));
}

export interface CreditView {
  userId: string;
  name: string;
  /** null = hasn't answered (counts as not named) */
  named: boolean | null;
  nameStyle: 'full' | 'first';
  linkedinUrl: string;
  note: string;
}

export interface ProjectView {
  id: string | null;
  ownerKey: string;
  ownerLabel: string;
  title: string;
  pitch: string;
  problem: string;
  demoUrl: string;
  liveUrl: string;
  repoUrl: string;
  tags: string[];
  images: DraftImage[];
  status: 'draft' | 'submitted' | 'changes';
  reviewNote: string;
  submittedAt: string | null;
  publishedAt: string | null;
  slug: string | null;
  featured: boolean;
  /** Cohort awards (kinds), best first */
  awards: string[];
  /** The page has changes not yet published */
  pendingChanges: boolean;
  credits: CreditView[];
}

type ProjectRow = NonNullable<Awaited<ReturnType<typeof buildersDb.showcaseProject.findFirst>>>;

async function ownerLabel(ownerKey: string) {
  if (ownerKey.startsWith('team:')) {
    const t = await buildersDb.team.findUnique({ where: { id: ownerKey.slice(5) }, select: { name: true } });
    return t?.name ?? '—';
  }
  const u = await buildersDb.user.findUnique({ where: { id: ownerKey.slice(5) }, select: { name: true, email: true } });
  return u ? nameOf(u) : '—';
}

/** Whether the page being edited differs from what the public sees. */
function differs(p: ProjectRow): boolean {
  const pub = readPublished(p.published);
  if (!pub) return true;
  const imgs = readDraftImages(p.images);
  return (
    pub.title !== p.title || pub.pitch !== p.pitch || pub.problem !== p.problem || pub.demoUrl !== p.demoUrl || pub.liveUrl !== p.liveUrl ||
    pub.repoUrl !== p.repoUrl || pub.tags.join('\n') !== p.tags.join('\n') || pub.images.length !== imgs.length ||
    pub.images.some((img, i) => img.fileName !== imgs[i]?.fileName)
  );
}

export async function projectView(offeringId: string, ownerKey: string, row: ProjectRow | null): Promise<ProjectView> {
  const members = await eligibleMembers(offeringId, ownerKey, row?.id ?? null);
  const credits = row ? await buildersDb.showcaseCredit.findMany({ where: { projectId: row.id } }) : [];
  const awards = row ? await buildersDb.showcaseAward.findMany({ where: { projectId: row.id }, select: { kind: true } }) : [];
  const byUser = new Map(credits.map((c) => [c.userId, c]));
  return {
    id: row?.id ?? null,
    ownerKey,
    ownerLabel: await ownerLabel(ownerKey),
    title: row?.title ?? '',
    pitch: row?.pitch ?? '',
    problem: row?.problem ?? '',
    demoUrl: row?.demoUrl ?? '',
    liveUrl: row?.liveUrl ?? '',
    repoUrl: row?.repoUrl ?? '',
    tags: row?.tags ?? [],
    images: readDraftImages(row?.images),
    status: (row?.status as ProjectView['status']) ?? 'draft',
    reviewNote: row?.reviewNote ?? '',
    submittedAt: row?.submittedAt?.toISOString() ?? null,
    publishedAt: row?.publishedAt?.toISOString() ?? null,
    slug: row?.slug ?? null,
    featured: row?.featured ?? false,
    awards: sortAwards(awards.map((a) => a.kind)),
    pendingChanges: row ? row.publishedAt === null || differs(row) : false,
    credits: members.map((m) => {
      const c = byUser.get(m.id);
      return {
        userId: m.id,
        name: m.name,
        named: c ? c.named : null,
        nameStyle: c?.nameStyle === 'first' ? 'first' : 'full',
        linkedinUrl: c?.linkedinUrl ?? '',
        note: c?.note ?? '',
      };
    }),
  };
}

export async function loadMyProject(offeringId: string, viewer: FileViewer): Promise<ProjectView> {
  const ownerKey = projectOwnerKey(viewer);
  const row = await buildersDb.showcaseProject.findUnique({ where: { offeringId_ownerKey: { offeringId, ownerKey } } });
  const view = await projectView(offeringId, ownerKey, row);
  // A member's note is for staff: teammates don't see each other's.
  return { ...view, credits: view.credits.map((c) => (c.userId === viewer.userId ? c : { ...c, note: '' })) };
}

export async function loadClassProjects(offeringId: string): Promise<ProjectView[]> {
  const rows = await buildersDb.showcaseProject.findMany({ where: { offeringId }, orderBy: [{ submittedAt: 'asc' }, { createdAt: 'asc' }] });
  return Promise.all(rows.map((r) => projectView(offeringId, r.ownerKey, r)));
}

// -----------------------------------------------------------------------------
// Publishing
// -----------------------------------------------------------------------------

const showcasePath = (projectId: string, index: number, fileName: string) =>
  `showcase/${projectId}/${index + 1}-${fileName.replace(/[^\w.\-]+/g, '_').slice(-80)}`;

/**
 * Copies the page as it is now into the public version, with its images
 * (copied out of the team's Files, so they stay after the class is cleared).
 */
export async function publishProject(projectId: string, token: string) {
  const p = await buildersDb.showcaseProject.findUniqueOrThrow({ where: { id: projectId }, include: { offering: { select: { name: true } } } });
  const before = readPublished(p.published);
  const images: PublishedProject['images'] = [];
  const draftImages = readDraftImages(p.images);
  const versions = await buildersDb.studentFileVersion.findMany({ where: { id: { in: draftImages.map((i) => i.versionId) } }, select: { id: true, blobPathname: true } });
  for (const [i, img] of draftImages.entries()) {
    const v = versions.find((x) => x.id === img.versionId);
    const bytes = v ? await readStored(v.blobPathname, token) : null;
    if (!bytes) throw new Error(`The image ${img.fileName} could not be read. Choose it again.`);
    const pathname = showcasePath(p.id, i, img.fileName) + `-${Date.now().toString(36)}`;
    await put(pathname, Buffer.from(bytes), { access: 'private', token, contentType: imageType(img.fileName), addRandomSuffix: false });
    images.push({ fileName: img.fileName, pathname, contentType: imageType(img.fileName) });
  }
  const members = await eligibleMembers(p.offeringId, p.ownerKey, p.id);
  const published: PublishedProject = {
    title: p.title, pitch: p.pitch, problem: p.problem, demoUrl: p.demoUrl, liveUrl: p.liveUrl, repoUrl: p.repoUrl, tags: p.tags,
    images, course: p.offering.name, year: (p.publishedAt ?? new Date()).getFullYear(), teamSize: Math.max(1, members.length),
  };
  let slug = p.slug;
  for (let tries = 0; !slug && tries < 5; tries++) {
    const candidate = slugFor(p.title);
    if (!(await buildersDb.showcaseProject.findUnique({ where: { slug: candidate } }))) slug = candidate;
  }
  await buildersDb.showcaseProject.update({
    where: { id: p.id },
    data: { published: published as object, publishedAt: p.publishedAt ?? new Date(), slug, status: 'draft', reviewNote: '' },
  });
  // The previous public images are replaced.
  const old = (before?.images ?? []).map((i) => i.pathname);
  if (old.length) await del(old, { token }).catch((e) => console.error('Q Builders: could not delete old images', e));
}

/** Project certificates not withdrawn list the project's awards as they are now. */
export async function refreshCertificateAwards(projectIds: string[]) {
  for (const projectId of new Set(projectIds)) {
    const awards = await buildersDb.showcaseAward.findMany({ where: { projectId }, select: { kind: true } });
    await buildersDb.certificate.updateMany({
      where: { projectId, kind: 'project', revokedAt: null },
      data: { awards: sortAwards(awards.map((a) => a.kind)) },
    });
  }
}

export async function unpublishProject(projectId: string, token: string | null) {
  const p = await buildersDb.showcaseProject.findUniqueOrThrow({ where: { id: projectId } });
  const old = (readPublished(p.published)?.images ?? []).map((i) => i.pathname);
  await buildersDb.showcaseProject.update({ where: { id: p.id }, data: { published: Prisma.DbNull, publishedAt: null, featured: false } });
  // Awards go to published pages only.
  await buildersDb.showcaseAward.deleteMany({ where: { projectId: p.id } });
  await refreshCertificateAwards([p.id]);
  if (old.length && token) await del(old, { token }).catch((e) => console.error('Q Builders: could not delete images', e));
}


// -----------------------------------------------------------------------------
// Public pages
// -----------------------------------------------------------------------------

export interface PublicProject {
  slug: string;
  featured: boolean;
  publishedAt: string;
  project: PublishedProject;
  /** Members who chose to be named, as they chose */
  credits: { name: string; linkedinUrl: string }[];
  /** Cohort awards (kinds), best first */
  awards: string[];
}

async function toPublic(rows: { id: string; slug: string | null; featured: boolean; publishedAt: Date | null; published: unknown }[]): Promise<PublicProject[]> {
  const credits = await buildersDb.showcaseCredit.findMany({
    where: { projectId: { in: rows.map((r) => r.id) }, named: true, user: { deletedAt: null } },
    include: { user: { select: { name: true, email: true } } },
    orderBy: { createdAt: 'asc' },
  });
  const awards = await buildersDb.showcaseAward.findMany({ where: { projectId: { in: rows.map((r) => r.id) } }, select: { projectId: true, kind: true } });
  return rows
    .filter((r) => r.slug && r.publishedAt && r.published)
    .map((r) => ({
      slug: r.slug!,
      featured: r.featured,
      publishedAt: r.publishedAt!.toISOString(),
      project: readPublished(r.published)!,
      credits: credits
        .filter((c) => c.projectId === r.id)
        .map((c) => ({ name: creditName(c.user.name?.trim() || null, c.nameStyle), linkedinUrl: c.linkedinUrl }))
        .filter((c) => c.name),
      awards: sortAwards(awards.filter((a) => a.projectId === r.id).map((a) => a.kind)),
    }));
}

/** Published projects: Featured first, then those with an award, then the newest. */
export async function publicProjects(): Promise<PublicProject[]> {
  const rows = await buildersDb.showcaseProject.findMany({
    where: { publishedAt: { not: null } },
    orderBy: [{ featured: 'desc' }, { publishedAt: 'desc' }],
    select: { id: true, slug: true, featured: true, publishedAt: true, published: true },
    take: 200,
  });
  const list = await toPublic(rows);
  const rank = (p: PublicProject) => (p.featured ? 2 : 0) + (p.awards.length ? 1 : 0);
  return list.sort((a, b) => rank(b) - rank(a) || b.publishedAt.localeCompare(a.publishedAt));
}

export async function publicProject(slug: string): Promise<PublicProject | null> {
  const row = await buildersDb.showcaseProject.findUnique({
    where: { slug },
    select: { id: true, slug: true, featured: true, publishedAt: true, published: true },
  });
  if (!row?.publishedAt) return null;
  return (await toPublic([row]))[0] ?? null;
}

// -----------------------------------------------------------------------------
// Staff: the opted-in list of a class
// -----------------------------------------------------------------------------

export async function optedInRows(offeringId: string) {
  const learners = await buildersDb.enrollment.findMany({
    where: { offeringId, role: 'LEARNER', user: { deletedAt: null, OR: [{ buildersNews: true }, { keepAccount: true }, { openToOpportunities: true }] } },
    select: { user: { select: { name: true, email: true, buildersNews: true, keepAccount: true, openToOpportunities: true, buildersUpdatedAt: true } } },
  });
  return learners
    .map((e) => e.user)
    .sort((a, b) => nameOf(a).localeCompare(nameOf(b)))
    .map((u) => ({
      name: nameOf(u),
      email: u.email,
      news: u.buildersNews,
      keepAccount: u.keepAccount,
      opportunities: u.openToOpportunities,
      updatedAt: u.buildersUpdatedAt,
    }));
}

/** The published pages that show this person's name (for "My data"). */
export async function myPublicCredits(userId: string) {
  const rows = await buildersDb.showcaseCredit.findMany({
    where: { userId, named: true, project: { publishedAt: { not: null } } },
    select: { projectId: true, project: { select: { slug: true, published: true } } },
  });
  return rows
    .filter((r) => r.project.slug)
    .map((r) => ({ projectId: r.projectId, slug: r.project.slug!, title: readPublished(r.project.published)?.title ?? '' }));
}
