import 'server-only';

// =============================================================================
// Q Builders Phase 3: who is a partner, what partners see (students open to
// opportunities, their projects and certificates), meeting requests.
// =============================================================================

import { auth } from '@/auth';
import { buildersDb as db, publicProjects, type PublicProject } from '@/lib/builders-server';
import { isPlatformAdmin } from '@/lib/courses';
import { readPublished } from '@/lib/builders';
import { sortAwards } from '@/lib/certificates';
import { OPEN_STATUSES, partnerStatus } from '@/lib/partners';

// -----------------------------------------------------------------------------
// Who is asking
// -----------------------------------------------------------------------------

export interface PartnerViewer {
  user: { id: string; name: string | null; email: string };
  admin: boolean;
  partner: { id: string; company: string } | null;
}

/** The signed-in person, whether they are an administrator, and the partner they are (if invited). */
export async function partnerViewer(): Promise<PartnerViewer | null> {
  const session = await auth();
  if (!session?.user?.id) return null;
  const user = await db.user.findUnique({ where: { id: session.user.id }, select: { id: true, name: true, email: true, globalRole: true, deletedAt: true } });
  if (!user || user.deletedAt) return null;
  const partner = await db.partner.findFirst({ where: { email: user.email.toLowerCase(), removedAt: null }, select: { id: true, company: true } });
  return { user: { id: user.id, name: user.name, email: user.email }, admin: isPlatformAdmin(user), partner };
}

/** One line per visit: page reloads within 30 minutes count as the same visit. */
export async function logVisit(partnerId: string, now = new Date()) {
  const recent = await db.partnerVisit.findFirst({ where: { partnerId, createdAt: { gt: new Date(now.getTime() - 30 * 60 * 1000) } }, select: { id: true } });
  if (!recent) await db.partnerVisit.create({ data: { partnerId, createdAt: now } });
}

// -----------------------------------------------------------------------------
// What partners see
// -----------------------------------------------------------------------------

export interface TalentView {
  userId: string;
  name: string;
  headline: string;
  lookingFor: string[];
  availability: string;
  location: string;
  workMode: string;
  skills: string[];
  linkedinUrl: string;
  /** Published projects they are named on */
  projects: { slug: string; title: string; course: string; year: number; awards: string[]; featured: boolean }[];
  /** Valid certificates whose public page is on */
  certificates: { code: string; kind: string; courseName: string; projectTitle: string; awards: string[] }[];
}

const nameOf = (u: { name: string | null; email: string }) => u.name?.trim() || u.email.split('@')[0];

/** Students open to opportunities (all of them, or one for a preview). */
export async function talent(onlyUserId?: string): Promise<TalentView[]> {
  const users = await db.user.findMany({
    where: { openToOpportunities: true, deletedAt: null, ...(onlyUserId ? { id: onlyUserId } : {}) },
    select: {
      id: true, name: true, email: true, talentProfile: true,
      showcaseCredits: {
        where: { named: true, project: { publishedAt: { not: null } } },
        select: { project: { select: { slug: true, published: true, featured: true, awards: { select: { kind: true } } } } },
      },
      certificates: {
        where: { revokedAt: null, publicLink: true },
        orderBy: { issuedAt: 'desc' },
        select: { code: true, kind: true, courseName: true, projectTitle: true, awards: true },
      },
    },
  });
  const list = users.map((u): TalentView => {
    const p = u.talentProfile;
    return {
      userId: u.id,
      name: nameOf(u),
      headline: p?.headline ?? '',
      lookingFor: p?.lookingFor ?? [],
      availability: p?.availability ?? '',
      location: p?.location ?? '',
      workMode: p?.workMode ?? '',
      skills: p?.skills ?? [],
      linkedinUrl: p?.linkedinUrl ?? '',
      projects: u.showcaseCredits
        .filter((c) => c.project.slug)
        .map((c) => {
          const pub = readPublished(c.project.published);
          return { slug: c.project.slug!, title: pub?.title ?? '', course: pub?.course ?? '', year: pub?.year ?? 0, awards: sortAwards(c.project.awards.map((a) => a.kind)), featured: c.project.featured };
        }),
      certificates: u.certificates.map((c) => ({ ...c, awards: sortAwards(c.awards) })),
    };
  });
  // Students with a featured or awarded project first, then by name.
  const rank = (t: TalentView) => (t.projects.some((p) => p.featured || p.awards.length) ? 1 : 0);
  return list.sort((a, b) => rank(b) - rank(a) || a.name.localeCompare(b.name));
}

export interface PartnerProject extends PublicProject {
  /** Named members open to opportunities (they have a card on the page) */
  open: { userId: string; name: string }[];
}

/** Every published project, Featured and awarded first, with the members partners can meet. */
export async function partnerProjects(): Promise<PartnerProject[]> {
  const list = await publicProjects();
  const credits = await db.showcaseCredit.findMany({
    where: { named: true, project: { slug: { in: list.map((p) => p.slug) } }, user: { openToOpportunities: true, deletedAt: null } },
    select: { userId: true, user: { select: { name: true, email: true } }, project: { select: { slug: true } } },
  });
  return list.map((p) => ({
    ...p,
    open: credits.filter((c) => c.project.slug === p.slug).map((c) => ({ userId: c.userId, name: nameOf(c.user) })),
  }));
}

export interface PartnerRequestView {
  id: string;
  /** null once the student is no longer listed */
  studentId: string | null;
  studentName: string | null;
  message: string;
  status: ReturnType<typeof partnerStatus>;
  createdAt: string;
}

/** A partner's own requests, with neutral statuses. */
export async function partnerRequests(partnerId: string): Promise<PartnerRequestView[]> {
  const rows = await db.meetRequest.findMany({
    where: { partnerId },
    orderBy: { createdAt: 'desc' },
    select: { id: true, message: true, status: true, createdAt: true, student: { select: { id: true, name: true, email: true, openToOpportunities: true, deletedAt: true } } },
  });
  return rows.map((r) => {
    const listed = r.student.openToOpportunities && !r.student.deletedAt;
    return {
      id: r.id,
      studentId: listed ? r.student.id : null,
      studentName: listed ? nameOf(r.student) : null,
      message: r.message,
      status: listed || r.status === 'introduced' ? partnerStatus(r.status) : 'notNow',
      createdAt: r.createdAt.toISOString(),
    };
  });
}

export const openRequestExists = async (partnerId: string, studentId: string) =>
  (await db.meetRequest.count({ where: { partnerId, studentId, status: { in: OPEN_STATUSES } } })) > 0;

// -----------------------------------------------------------------------------
// Students: their requests (once Quanta Foundry asked them)
// -----------------------------------------------------------------------------

export interface StudentRequestView {
  id: string;
  company: string;
  message: string;
  status: string;
  createdAt: string;
}

export async function studentRequests(studentId: string): Promise<StudentRequestView[]> {
  const rows = await db.meetRequest.findMany({
    where: { studentId, status: { in: ['asked', 'accepted', 'declined', 'introduced'] } },
    orderBy: { createdAt: 'desc' },
    select: { id: true, message: true, status: true, createdAt: true, partner: { select: { company: true } } },
  });
  return rows.map((r) => ({ id: r.id, company: r.partner.company, message: r.message, status: r.status, createdAt: r.createdAt.toISOString() }));
}

export async function loadProfile(userId: string) {
  return db.talentProfile.findUnique({ where: { userId } });
}

// -----------------------------------------------------------------------------
// Administrators
// -----------------------------------------------------------------------------

export async function adminPartners() {
  const rows = await db.partner.findMany({
    orderBy: [{ removedAt: { sort: 'asc', nulls: 'first' } }, { company: 'asc' }],
    select: {
      id: true, company: true, email: true, createdAt: true, removedAt: true,
      _count: { select: { visits: true, requests: true } },
      visits: { orderBy: { createdAt: 'desc' }, take: 1, select: { createdAt: true } },
    },
  });
  return rows.map((p) => ({
    id: p.id,
    company: p.company,
    email: p.email,
    createdAt: p.createdAt.toISOString(),
    removedAt: p.removedAt?.toISOString() ?? null,
    visits: p._count.visits,
    lastVisit: p.visits[0]?.createdAt.toISOString() ?? null,
    requests: p._count.requests,
  }));
}

export async function adminRequests() {
  const rows = await db.meetRequest.findMany({
    orderBy: { createdAt: 'desc' },
    take: 300,
    select: {
      id: true, message: true, status: true, staffNote: true, createdAt: true, answeredAt: true,
      partner: { select: { company: true, email: true } },
      student: { select: { id: true, name: true, email: true, openToOpportunities: true, deletedAt: true } },
    },
  });
  return rows.map((r) => ({
    id: r.id,
    message: r.message,
    status: r.status,
    staffNote: r.staffNote,
    createdAt: r.createdAt.toISOString(),
    answeredAt: r.answeredAt?.toISOString() ?? null,
    company: r.partner.company,
    partnerEmail: r.partner.email,
    studentName: nameOf(r.student),
    // The student's email is shown to staff only once they accepted (to make the introduction).
    studentEmail: r.status === 'accepted' || r.status === 'introduced' ? r.student.email : null,
    stillOpen: r.student.openToOpportunities && !r.student.deletedAt,
  }));
}
