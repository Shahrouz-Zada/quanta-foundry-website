import 'server-only';

// =============================================================================
// Workspace Q · privacy — deleting a class's student data on its deletion
// date, deleting one person's account, and exporting a student's work.
//
// What "student data" means here: enrolments of students and observers, teams,
// files (and their stored copies), activity answers, discussions, the class
// activity log. Teaching content (sessions, materials, activities) is the
// instructor's and stays, so the class can be taught again.
//
// Deleting an account erases what identifies the person and deletes what was
// theirs alone. What they made together with a team (team files, team
// answers) stays with the team, shown as by "Unnamed".
// =============================================================================

import type { Prisma, PrismaClient } from '@prisma/client';
import { get } from '@vercel/blob';
import { prisma } from '@/lib/prisma';
import { isPlatformAdmin } from '@/lib/courses';
import { readAnswers, readConfig } from '@/lib/workspace-activities';
import { linksMarkdown, submissionMarkdown } from '@/lib/privacy';
import { readPeerReview, readReviewAnswers } from '@/lib/peer-review';
import { markFor, readGrading } from '@/lib/grading';
import { uniqueNamer, zipSafeName, type ZipEntry } from '@/lib/zip-stream';

export const privacyDb = prisma as PrismaClient;

type Tx = Prisma.TransactionClient;
export type DeleteBlobs = (pathnames: string[]) => Promise<void>;

const TX_OPTIONS = { timeout: 60_000, maxWait: 10_000 };

// -----------------------------------------------------------------------------
// One person's account
// -----------------------------------------------------------------------------

export type AccountCheck = { ok: true } | { ok: false; reason: 'not-found' | 'staff' | 'already-deleted' };

/** Staff and admins can't delete their account here (their classes depend on it). */
export async function canDeleteAccount(userId: string): Promise<AccountCheck> {
  const user = await privacyDb.user.findUnique({
    where: { id: userId },
    select: { email: true, globalRole: true, deletedAt: true, enrollments: { select: { role: true } } },
  });
  if (!user) return { ok: false, reason: 'not-found' };
  if (user.deletedAt) return { ok: false, reason: 'already-deleted' };
  if (isPlatformAdmin(user) || user.enrollments.some((e) => e.role === 'INSTRUCTOR')) return { ok: false, reason: 'staff' };
  return { ok: true };
}

/**
 * Deletes everything that is one person's alone and erases what identifies
 * them. Returns the stored files to remove once the database change is saved.
 */
async function eraseAccountTx(tx: Tx, userId: string, now: Date): Promise<{ pathnames: string[]; classes: string[] }> {
  const [currentUser, enrolments] = await Promise.all([
    tx.user.findUnique({ where: { id: userId }, select: { email: true } }),
    tx.enrollment.findMany({ where: { userId }, select: { offeringId: true } }),
  ]);
  const lowerEmail = currentUser?.email ? currentUser.email.trim().toLowerCase() : null;
  const classes = enrolments.map((e) => e.offeringId);

  // Personal files (not team files) and their stored copies.
  const personal = await tx.studentFileVersion.findMany({
    where: { file: { ownerId: userId, teamId: null } },
    select: { id: true, blobPathname: true },
  });
  const pending = await tx.pendingUpload.findMany({ where: { userId }, select: { blobPathname: true } });
  await tx.activitySubmissionFile.deleteMany({ where: { fileVersionId: { in: personal.map((v) => v.id) } } });
  await tx.peerReviewFile.deleteMany({ where: { fileVersionId: { in: personal.map((v) => v.id) } } });
  await tx.peerReview.updateMany({ where: { lastSavedById: userId }, data: { lastSavedById: null } });
  await tx.studentFile.deleteMany({ where: { ownerId: userId, teamId: null } });
  await tx.pendingUpload.deleteMany({ where: { userId } });

  // Their marks: individual grades, own marks on team work, and their name on team marks.
  await tx.activityGrade.deleteMany({ where: { userId } });
  await tx.activityGradeAdjustment.deleteMany({ where: { userId } });
  await tx.$executeRaw`UPDATE "ActivityGrade" SET "memberIds" = array_remove("memberIds", ${userId}) WHERE ${userId} = ANY("memberIds")`;

  // Live board: their personal points stay as team points, without their name;
  // attendance, lead turns, typed quiz results and their place in the day's team list go.
  await tx.boardEvent.updateMany({ where: { userId }, data: { userId: null } });
  await tx.boardEvent.updateMany({ where: { createdById: userId }, data: { createdById: null } });
  await tx.$executeRaw`UPDATE "BoardSession" SET "absentIds" = array_remove("absentIds", ${userId}) WHERE ${userId} = ANY("absentIds")`;
  await tx.$executeRaw`UPDATE "BoardSession" SET "roles" = "roles" - ${userId}, "quizManual" = "quizManual" - ${userId} WHERE "roles" ? ${userId} OR "quizManual" ? ${userId}`;
  await tx.$executeRaw`UPDATE "BoardSession" SET "reporter" = NULL WHERE "reporter"->>'userId' = ${userId}`;
  const boardDays = await tx.$queryRaw<{ id: string; teams: unknown }[]>`SELECT "id", "teams" FROM "BoardSession" WHERE "teams"::text LIKE ${'%' + userId + '%'}`;
  for (const b of boardDays) {
    const teams = Array.isArray(b.teams)
      ? (b.teams as { members?: { id: string }[] }[]).map((t) => ({ ...t, members: (t.members ?? []).filter((m) => m.id !== userId) }))
      : [];
    await tx.boardSession.update({ where: { id: b.id }, data: { teams } });
  }

  // Q Builders: their name goes from every project page; their choices and their history go.
  await tx.showcaseCredit.deleteMany({ where: { userId } });
  await tx.builderConsent.deleteMany({ where: { userId } });
  await tx.showcaseProject.updateMany({ where: { createdById: userId }, data: { createdById: null } });
  // Their certificates (and so their verification pages) go.
  await tx.certificate.deleteMany({ where: { userId } });
  // Their profile for partners and partners' requests to meet them go.
  await tx.talentProfile.deleteMany({ where: { userId } });
  await tx.meetRequest.deleteMany({ where: { studentId: userId } });

  // Pinned Lab Tools: their personal shortcuts, pins and hidden recommendations go;
  // course recommendations they created stay with the class, without their name.
  await tx.labToolPin.deleteMany({ where: { userId } });
  await tx.labToolHidden.deleteMany({ where: { userId } });
  await tx.labTool.deleteMany({ where: { ownerId: userId } });
  await tx.labTool.updateMany({ where: { createdById: userId }, data: { createdById: null } });

  // Quanta Community: voluntary registration and availability poll votes go when an account is erased.
  const communityIdentity = lowerEmail ? [{ userId }, { email: lowerEmail }] : [{ userId }];
  await tx.communityPollResponse.deleteMany({ where: { OR: communityIdentity } });
  await tx.communityMember.deleteMany({ where: { OR: communityIdentity } });

  // Individual activity answers, and the conversations about them.
  await tx.activitySubmission.deleteMany({ where: { userId } });
  await tx.discussionThread.deleteMany({ where: { ownerKey: `user:${userId}` } });

  // Messages elsewhere (team boards, team files): the text is erased.
  await tx.discussionMessage.updateMany({
    where: { authorId: userId, deletedAt: null },
    data: { body: '', deletedAt: now, deletedById: userId, updatedAt: now },
  });
  await tx.discussionRead.deleteMany({ where: { userId } });

  // Older Workspace Q session data (prediction locks, progress, briefs).
  await tx.predictionLockAudit.deleteMany({ where: { response: { userId } } });
  await tx.response.deleteMany({ where: { userId } });
  await tx.progress.deleteMany({ where: { userId } });
  await tx.artifactVersion.deleteMany({ where: { artifact: { project: { ownerId: userId } } } });
  await tx.artifact.deleteMany({ where: { project: { ownerId: userId } } });
  await tx.projectMember.deleteMany({ where: { OR: [{ userId }, { project: { ownerId: userId } }] } });
  await tx.project.deleteMany({ where: { ownerId: userId } });

  // Memberships, sign-in links, and finally who they were.
  await tx.teamMember.deleteMany({ where: { userId } });
  await tx.joinAttempt.deleteMany({ where: { userId } });
  await tx.enrollment.deleteMany({ where: { userId } });
  await tx.account.deleteMany({ where: { userId } });
  await tx.user.update({
    where: { id: userId },
    data: {
      name: null, email: `deleted-${userId}@deleted.invalid`, emailVerified: null, image: null, deletedAt: now,
      buildersNews: false, keepAccount: false, openToOpportunities: false, buildersUpdatedAt: now,
    },
  });

  for (const offeringId of classes) {
    await tx.workspaceAuditLog.create({
      data: { offeringId, actorId: userId, action: 'account.delete', entity: 'Enrollment', entityId: userId },
    });
  }
  return { pathnames: [...personal.map((v) => v.blobPathname), ...pending.map((p) => p.blobPathname)], classes };
}

export async function deleteAccount(userId: string, deleteBlobs: DeleteBlobs): Promise<AccountCheck> {
  const check = await canDeleteAccount(userId);
  if (!check.ok) return check;
  const { pathnames } = await privacyDb.$transaction((tx) => eraseAccountTx(tx, userId, new Date()), TX_OPTIONS);
  await deleteBlobs(pathnames);
  return { ok: true };
}

// -----------------------------------------------------------------------------
// A class's student data
// -----------------------------------------------------------------------------

export interface PurgeResult {
  students: number;
  files: number;
  answers: number;
  threads: number;
  teams: number;
  accountsErased: number;
}

/**
 * Deletes all student data of a class (see the top of this file) and closes
 * joining. Students left with no class at all have their account erased too.
 */
export async function purgeClassData(offeringId: string, actorId: string | null, deleteBlobs: DeleteBlobs): Promise<PurgeResult | null> {
  const offering = await privacyDb.offering.findUnique({ where: { id: offeringId }, select: { id: true, dataDeletedAt: true } });
  if (!offering) return null;
  const now = new Date();

  const result = await privacyDb.$transaction(async (tx) => {
    const learners = (
      await tx.enrollment.findMany({ where: { offeringId, role: { in: ['LEARNER', 'OBSERVER'] } }, select: { userId: true } })
    ).map((e) => e.userId);
    const versions = await tx.studentFileVersion.findMany({ where: { file: { offeringId } }, select: { blobPathname: true } });
    const pending = await tx.pendingUpload.findMany({ where: { offeringId }, select: { blobPathname: true } });

    const threads = await tx.discussionThread.deleteMany({ where: { offeringId } });
    await tx.activityGrade.deleteMany({ where: { offeringId } }); // own marks go with them
    const answers = await tx.activitySubmission.deleteMany({ where: { offeringId } });
    await tx.peerReview.deleteMany({ where: { offeringId } }); // peer reviews, their attachments and conversations
    const files = await tx.studentFile.deleteMany({ where: { offeringId } });
    await tx.boardSession.deleteMany({ where: { offeringId } }); // live board days and their points
    await tx.classGuest.deleteMany({ where: { offeringId } }); // students added by name only
    // Q Builders: pages that were never published go; published pages stay (the team chose to show them),
    // without their link to the team's Files.
    await tx.showcaseProject.deleteMany({ where: { offeringId, publishedAt: null } });
    await tx.showcaseProject.updateMany({ where: { offeringId }, data: { images: [], teamId: null, status: 'draft', reviewNote: '' } });
    await tx.teamAudit.deleteMany({ where: { offeringId } });
    await tx.teamMember.deleteMany({ where: { offeringId } });
    const teams = await tx.team.deleteMany({ where: { offeringId } });
    await tx.pendingUpload.deleteMany({ where: { offeringId } });
    // Pinned Lab Tools: the course's recommendations are teaching content and stay (like materials);
    // everyone's pins and hidden entries pointing at them go.
    await tx.labToolPin.deleteMany({ where: { tool: { offeringId } } });
    await tx.labToolHidden.deleteMany({ where: { tool: { offeringId } } });

    // Older Workspace Q session data of this class's students.
    const ofClass = { offeringSession: { offeringId }, userId: { in: learners } };
    await tx.predictionLockAudit.deleteMany({ where: { response: ofClass } });
    await tx.response.deleteMany({ where: ofClass });
    await tx.progress.deleteMany({ where: ofClass });
    const artifactWhere = { offeringSession: { offeringId }, project: { ownerId: { in: learners } } };
    await tx.artifactVersion.deleteMany({ where: { artifact: artifactWhere } });
    await tx.artifact.deleteMany({ where: artifactWhere });

    await tx.enrollment.deleteMany({ where: { offeringId, role: { in: ['LEARNER', 'OBSERVER'] } } });
    await tx.workspaceAuditLog.deleteMany({ where: { offeringId } });
    await tx.offering.update({ where: { id: offeringId }, data: { dataDeletedAt: now, joinCode: null, joinCodeExpiresAt: null } });

    // Students who now have no class at all: their account goes too.
    const leftovers = await tx.user.findMany({
      // Kept: students who asked to keep their account, those named on a published project page,
      // those holding a certificate, and members of Quanta Community (independent of classes).
      where: {
        id: { in: learners }, deletedAt: null, enrollments: { none: {} }, globalRole: { not: 'ADMIN' }, keepAccount: false,
        showcaseCredits: { none: { named: true, project: { publishedAt: { not: null } } } },
        certificates: { none: { revokedAt: null } },
        communityMemberships: { none: {} },
      },
      select: { id: true, email: true, globalRole: true },
    });
    const extraPaths: string[] = [];
    let accountsErased = 0;
    for (const u of leftovers) {
      if (isPlatformAdmin(u)) continue;
      const erased = await eraseAccountTx(tx, u.id, now);
      extraPaths.push(...erased.pathnames);
      accountsErased++;
    }

    const counts = { students: learners.length, files: files.count, answers: answers.count, threads: threads.count, teams: teams.count, accountsErased };
    // A new log starts with this one line, which holds no personal data.
    await tx.workspaceAuditLog.create({
      data: { offeringId, actorId: actorId ?? 'system', action: 'class.data_deleted', entity: 'Offering', entityId: offeringId, details: counts },
    });
    return { counts, pathnames: [...versions.map((v) => v.blobPathname), ...pending.map((p) => p.blobPathname), ...extraPaths] };
  }, TX_OPTIONS);

  await deleteBlobs(result.pathnames);
  return result.counts;
}

/** Classes whose deletion date has passed and whose data is still there. */
export async function classesDueForDeletion(now = new Date(), limit = 5): Promise<string[]> {
  const rows = await privacyDb.offering.findMany({
    where: { dataDeleteAfter: { lte: now }, dataDeletedAt: null },
    orderBy: { dataDeleteAfter: 'asc' },
    take: limit,
    select: { id: true },
  });
  return rows.map((r) => r.id);
}

// -----------------------------------------------------------------------------
// "Download my work": one student, one class
// -----------------------------------------------------------------------------

export async function readStored(pathname: string, token: string): Promise<Uint8Array | null> {
  try {
    const stored = await get(pathname, { access: 'private', token, useCache: false });
    if (!stored || stored.statusCode !== 200 || !stored.stream) return null;
    return new Uint8Array(await new Response(stored.stream).arrayBuffer());
  } catch (error) {
    console.error('Export: could not read a stored file', pathname, error);
    return null;
  }
}

const stamp = (d: Date) => d.toISOString().slice(0, 16).replace('T', ' ').replace(':', 'h');

/**
 * The files of a student's export, read one by one as the ZIP is sent.
 * Contents: their own files (every version), their team's files (current
 * versions), their answers (individual and team), the messages they wrote,
 * and a short profile.
 */
export async function* myDataEntries(userId: string, offeringId: string, token: string): AsyncGenerator<ZipEntry> {
  const now = new Date();
  const [user, offering, enrolment, membership] = await Promise.all([
    privacyDb.user.findUniqueOrThrow({ where: { id: userId }, select: { name: true, email: true } }),
    privacyDb.offering.findUniqueOrThrow({ where: { id: offeringId }, select: { name: true, dataDeleteAfter: true } }),
    privacyDb.enrollment.findUnique({ where: { offeringId_userId: { offeringId, userId } }, select: { role: true, createdAt: true } }),
    privacyDb.teamMember.findUnique({ where: { offeringId_userId: { offeringId, userId } }, select: { team: { select: { id: true, name: true } } } }),
  ]);
  const team = membership?.team ?? null;
  const missing: string[] = [];

  yield {
    name: 'README.txt',
    data: [
      `Your work in "${offering.name}" (Workspace Q, Quanta Foundry)`,
      `Exported on ${now.toISOString()}`,
      '',
      'profile.json      who you are in this class',
      'my-files/         files you uploaded for yourself, with their earlier versions',
      'team-files/       your team’s shared files (current versions)',
      'answers/          your activity answers, and your team’s',
      'marks.md          your released marks and feedback (if any)',
      'peer-reviews.md   the peer reviews your team wrote and the feedback it received (if any)',
      'live-board.md     your attendance, lead turns and points on the live board (if any)',
      'q-builders.md     your Q Builders choices, project pages and certificates (if any)',
      'lab-tools.md      your personal lab tool shortcuts, pins and hidden recommendations (if any)',
      'community.md      your voluntary Quanta Community registration and availability votes (if any)',
      'messages.md       the messages you wrote',
      '',
      offering.dataDeleteAfter ? `This class's student data is deleted on ${offering.dataDeleteAfter.toISOString().slice(0, 10)}.` : '',
    ].join('\r\n'),
    date: now,
  };
  yield {
    name: 'profile.json',
    data: JSON.stringify(
      { name: user.name, email: user.email, class: offering.name, role: enrolment?.role ?? null, team: team?.name ?? null, joinedAt: enrolment?.createdAt ?? null, exportedAt: now },
      null,
      2,
    ),
    date: now,
  };

  // Files
  const own = await privacyDb.studentFile.findMany({
    where: { offeringId, ownerId: userId, teamId: null },
    orderBy: { createdAt: 'asc' },
    select: { title: true, externalUrl: true, updatedAt: true, versions: { orderBy: { createdAt: 'desc' }, select: { blobPathname: true, fileName: true, createdAt: true } } },
  });
  const ownName = uniqueNamer();
  const ownLinks = own.filter((f) => f.externalUrl).map((f) => ({ title: f.title, url: f.externalUrl!, at: f.updatedAt }));
  if (ownLinks.length > 0) yield { name: 'my-files/Links.md', date: now, data: linksMarkdown(ownLinks) };
  for (const f of own) {
    const [current, ...older] = f.versions;
    if (!current) continue;
    const name = ownName(zipSafeName(current.fileName));
    yield { name: `my-files/${name}`, date: current.createdAt, data: async () => (await readStored(current.blobPathname, token)) ?? (missing.push(name), null) };
    for (const v of older) {
      const oldName = ownName(zipSafeName(`${stamp(v.createdAt)} ${v.fileName}`));
      yield { name: `my-files/earlier versions/${oldName}`, date: v.createdAt, data: async () => (await readStored(v.blobPathname, token)) ?? (missing.push(oldName), null) };
    }
  }
  if (team) {
    const teamFiles = await privacyDb.studentFile.findMany({
      where: { offeringId, teamId: team.id },
      orderBy: { createdAt: 'asc' },
      select: { title: true, externalUrl: true, updatedAt: true, versions: { orderBy: { createdAt: 'desc' }, take: 1, select: { blobPathname: true, fileName: true, createdAt: true } } },
    });
    const teamName = uniqueNamer();
    const teamLinks = teamFiles.filter((f) => f.externalUrl).map((f) => ({ title: f.title, url: f.externalUrl!, at: f.updatedAt }));
    if (teamLinks.length > 0) yield { name: 'team-files/Links.md', date: now, data: linksMarkdown(teamLinks) };
    for (const f of teamFiles) {
      const v = f.versions[0];
      if (!v) continue;
      const name = teamName(zipSafeName(v.fileName));
      yield { name: `team-files/${name}`, date: v.createdAt, data: async () => (await readStored(v.blobPathname, token)) ?? (missing.push(name), null) };
    }
  }

  // Peer reviews: what the team wrote (as last saved, and as sent) and the feedback it received (as sent)
  if (team) {
    const reviews = await privacyDb.peerReview.findMany({
      where: { offeringId, OR: [{ reviewerTeamId: team.id }, { reviewedTeamId: team.id, submittedAt: { not: null } }] },
      orderBy: { createdAt: 'asc' },
      select: {
        reviewerTeamId: true, answers: true, shared: true, submittedAt: true,
        activity: { select: { titleEn: true, peerReview: true } },
        reviewerTeam: { select: { name: true } },
        reviewedTeam: { select: { name: true } },
      },
    });
    if (reviews.length > 0) {
      const block = (raw: unknown, questions: { id: string; labelEn: string }[]) => {
        const a = readReviewAnswers(raw);
        return [
          ...questions.map((q) => `**${q.labelEn}**\n\n${(a.values[q.id] ?? '').trim() || '—'}\n`),
          ...(a.links.length ? ['Links: ' + a.links.map((l) => `${l.title ? `${l.title} ` : ''}${l.url}`).join(' · ')] : []),
          ...(a.files.length ? ['Files: ' + a.files.map((f) => f.fileName).join(', ')] : []),
        ].join('\n');
      };
      const lines = ['# Peer reviews', ''];
      for (const r of reviews) {
        const questions = readPeerReview(r.activity.peerReview)?.questions ?? [];
        if (r.reviewerTeamId === team.id) {
          lines.push(`## ${r.activity.titleEn} · your team’s review of ${r.reviewedTeam.name}`, '', r.submittedAt ? `Sent on ${r.submittedAt.toISOString()}` : 'Not sent', '', block(r.shared ?? r.answers, questions), '');
        } else {
          lines.push(`## ${r.activity.titleEn} · feedback from ${r.reviewerTeam.name}`, '', block(r.shared, questions), '');
        }
      }
      yield { name: 'peer-reviews.md', date: now, data: lines.join('\n') };
    }
  }

  // Answers
  const keys = [`user:${userId}`, ...(team ? [`team:${team.id}`] : [])];
  const submissions = await privacyDb.activitySubmission.findMany({
    where: { offeringId, ownerKey: { in: keys }, activity: { visible: true } },
    orderBy: { createdAt: 'asc' },
    select: {
      ownerKey: true, answers: true, submittedAt: true, lastSavedAt: true,
      activity: { select: { titleEn: true, kind: true, config: true } },
    },
  });
  const answerName = uniqueNamer();
  const allAnswers: unknown[] = [];
  for (const s of submissions) {
    const config = readConfig(s.activity.config);
    const answers = readAnswers(s.answers);
    const owner = s.ownerKey.startsWith('team:') ? (team?.name ?? 'team') : 'individual';
    allAnswers.push({ activity: s.activity.titleEn, kind: s.activity.kind, owner, submittedAt: s.submittedAt, answers });
    yield {
      name: `answers/${answerName(zipSafeName(`${s.activity.titleEn}.md`))}`,
      date: s.lastSavedAt,
      data: submissionMarkdown({ activityTitle: s.activity.titleEn, kind: s.activity.kind, owner, submittedAt: s.submittedAt, lastSavedAt: s.lastSavedAt, config, answers }),
    };
  }
  if (allAnswers.length) yield { name: 'answers/answers.json', data: JSON.stringify(allAnswers, null, 2), date: now };

  // Released marks and feedback
  const grades = await privacyDb.activityGrade.findMany({
    where: {
      offeringId,
      activity: { visible: true, gradesReleasedAt: { not: null } },
      OR: [{ memberIds: { has: userId } }, { adjustments: { some: { userId } } }],
    },
    include: { adjustments: true, activity: { select: { titleEn: true, grading: true } } },
    orderBy: { createdAt: 'asc' },
  });
  const markLines = [`# Your marks in "${offering.name}"`, '', 'Marks are out of 20. Only marks your instructor has released are listed.', ''];
  let markCount = 0;
  for (const g of grades) {
    if (!readGrading(g.activity.grading)) continue;
    const mine = markFor(g, userId);
    if (!mine || (mine.mark === null && !g.comment.trim())) continue;
    markCount++;
    markLines.push(`## ${g.activity.titleEn}`, '');
    markLines.push(`- Mark: ${mine.mark === null ? '—' : `${mine.mark}/20`}`);
    if (mine.reason) markLines.push(`- Team mark: ${mine.teamMark ?? '—'}/20`, `- Why your mark differs: ${mine.reason}`);
    if (g.comment.trim()) markLines.push('', g.comment.trim());
    markLines.push('');
  }
  if (markCount) yield { name: 'marks.md', data: markLines.join('\n'), date: now };

  // Live board: attendance, role, personal points and exit-quiz results, day by day
  const boardDays = await privacyDb.boardSession.findMany({
    where: { offeringId },
    orderBy: { day: 'asc' },
    select: { day: true, teams: true, absentIds: true, roles: true, quizManual: true, events: { where: { userId }, select: { kind: true, points: true } } },
  });
  const boardLines = [`# Live board in "${offering.name}"`, '', 'One line per class day where you were on the board: attendance, whether you led your team, the points you earned for your team.', ''];
  let boardCount = 0;
  for (const b of boardDays) {
    const teams = Array.isArray(b.teams) ? (b.teams as { name?: string; members?: { id: string }[] }[]) : [];
    const team = teams.find((t) => (t.members ?? []).some((m) => m.id === userId));
    if (!team && b.events.length === 0) continue;
    boardCount++;
    const role = (b.roles as Record<string, string> | null)?.[userId];
    const typed = (b.quizManual as Record<string, number> | null)?.[userId];
    const points = b.events.reduce((sum, e) => sum + e.points, 0);
    boardLines.push(
      `- **${b.day}** · ${team?.name ?? '—'} · ${b.absentIds.includes(userId) ? 'absent' : 'present'}${role === 'lead' || role === 'Facilitator' ? ' · team lead' : role ? ` · role: ${role}` : ''} · your points: ${points}${typeof typed === 'number' ? ` · exit quiz (typed by staff): ${typed}` : ''}`,
    );
  }
  if (boardCount) yield { name: 'live-board.md', data: boardLines.join('\n'), date: now };

  // Q Builders: their choices (with history) and the project pages they appear on
  const me = await privacyDb.user.findUniqueOrThrow({
    where: { id: userId },
    select: {
      buildersNews: true, keepAccount: true, openToOpportunities: true,
      builderConsents: { orderBy: { createdAt: 'asc' }, select: { kind: true, granted: true, source: true, createdAt: true } },
      showcaseCredits: { where: { project: { offeringId } }, select: { named: true, nameStyle: true, linkedinUrl: true, note: true, project: { select: { title: true, slug: true, publishedAt: true } } } },
      certificates: { where: { offeringId }, orderBy: { issuedAt: 'asc' }, select: { kind: true, code: true, name: true, courseName: true, projectTitle: true, awards: true, issuedAt: true, publicLink: true, revokedAt: true } },
      talentProfile: true,
      meetRequests: { orderBy: { createdAt: 'asc' }, select: { message: true, status: true, createdAt: true, answeredAt: true, partner: { select: { company: true } } } },
    },
  });
  if (me.builderConsents.length || me.showcaseCredits.length || me.certificates.length || me.talentProfile || me.meetRequests.length) {
    const tp = me.talentProfile;
    const yes = (b: boolean) => (b ? 'yes' : 'no');
    const qb = [
      `# Q Builders`,
      '',
      `- News from Q Builders: ${yes(me.buildersNews)}`,
      `- Keep my account after the class's data is deleted: ${yes(me.keepAccount)}`,
      `- Open to opportunities from partners: ${yes(me.openToOpportunities)}`,
      '',
      '## History of your choices',
      '',
      ...me.builderConsents.map((c) => `- ${c.createdAt.toISOString()} · ${c.kind}: ${yes(c.granted)} (${c.source})`),
      '',
      '## Project pages',
      '',
      ...me.showcaseCredits.map(
        (c) =>
          `- ${c.project.title || '(untitled)'} · ${c.project.publishedAt ? `published${c.project.slug ? ` at /builders/${c.project.slug}` : ''}` : 'not published'} · your name: ${c.named ? `shown (${c.nameStyle === 'first' ? 'first name' : 'full name'})` : 'not shown'}${c.linkedinUrl ? ` · LinkedIn: ${c.linkedinUrl}` : ''}${c.note ? ` · note to staff: ${c.note}` : ''}`,
      ),
      '',
      '## Certificates',
      '',
      ...me.certificates.map(
        (c) =>
          `- ${c.kind === 'course' ? `Course certificate: ${c.courseName}` : `Project certificate: ${c.projectTitle} (${c.courseName})`} · name on it: ${c.name}${c.awards.length ? ` · awards: ${c.awards.join(', ')}` : ''} · issued ${c.issuedAt.toISOString().slice(0, 10)} · code ${c.code} · ${c.revokedAt ? 'withdrawn' : c.publicLink ? `public verification page: /certificates/${c.code}` : 'verification page turned off'}`,
      ),
      '',
      '## Your profile for partners',
      '',
      ...(tp
        ? [
            `- Headline: ${tp.headline || '—'}`,
            `- Looking for: ${tp.lookingFor.join(', ') || '—'}`,
            `- Availability: ${tp.availability || '—'}`,
            `- Location: ${tp.location || '—'}${tp.workMode ? ` (${tp.workMode})` : ''}`,
            `- Skills: ${tp.skills.join(', ') || '—'}`,
            `- LinkedIn: ${tp.linkedinUrl || '—'}`,
            `- Shown to partners: ${me.openToOpportunities ? 'yes (you are open to opportunities)' : 'no'}`,
          ]
        : ['- (none)']),
      '',
      '## Partners who asked to meet you',
      '',
      ...me.meetRequests.map(
        (r) =>
          `- ${r.createdAt.toISOString().slice(0, 10)} · ${r.partner.company} · status: ${r.status}${r.answeredAt ? ` (you answered on ${r.answeredAt.toISOString().slice(0, 10)})` : ''} · message: ${r.message.replace(/\s+/g, ' ')}`,
      ),
    ];
    yield { name: 'q-builders.md', data: qb.join('\n'), date: now };
  }

  // Pinned Lab Tools: personal shortcuts, and the tools pinned or hidden in this class
  const [myTools, myPins, myHidden] = await Promise.all([
    privacyDb.labTool.findMany({ where: { ownerId: userId }, orderBy: { position: 'asc' }, select: { name: true, url: true, kind: true, scope: true, createdAt: true } }),
    privacyDb.labToolPin.findMany({
      where: { userId, tool: { OR: [{ offeringId }, { ownerId: userId }] } },
      orderBy: { position: 'asc' },
      select: { pinned: true, position: true, tool: { select: { name: true, url: true, scope: true } } },
    }),
    privacyDb.labToolHidden.findMany({ where: { userId, tool: { offeringId } }, select: { createdAt: true, tool: { select: { name: true, url: true } } } }),
  ]);
  if (myTools.length || myPins.length || myHidden.length) {
    const lt = [
      '# Lab tools',
      '',
      '## Your shortcuts',
      '',
      ...(myTools.length ? myTools.map((t) => `- ${t.name} · ${t.url} · ${t.kind.toLowerCase()} · added ${t.createdAt.toISOString().slice(0, 10)}`) : ['- (none)']),
      '',
      '## Pinned in this class',
      '',
      ...(myPins.some((p) => p.pinned)
        ? myPins.filter((p) => p.pinned).map((p, i) => `${i + 1}. ${p.tool.name} · ${p.tool.url} (${p.tool.scope === 'COURSE' ? 'recommended by the class' : 'yours'})`)
        : ['- (none)']),
      ...(myPins.some((p) => !p.pinned) ? ['', 'Recommendations you unpinned:', ...myPins.filter((p) => !p.pinned).map((p) => `- ${p.tool.name}`)] : []),
      '',
      '## Recommendations you hid',
      '',
      ...(myHidden.length ? myHidden.map((h) => `- ${h.tool.name} · ${h.tool.url} · hidden ${h.createdAt.toISOString().slice(0, 10)}`) : ['- (none)']),
    ];
    yield { name: 'lab-tools.md', data: lt.join('\n'), date: now };
  }

  // Quanta Community: voluntary membership and availability poll responses
  const lowerUserEmail = user.email.trim().toLowerCase();
  const [communityReg, communityPolls] = await Promise.all([
    privacyDb.communityMember.findFirst({
      where: { OR: [{ userId }, { email: lowerUserEmail }] },
    }),
    privacyDb.communityPollResponse.findMany({
      where: { OR: [{ userId }, { email: lowerUserEmail }] },
      orderBy: { updatedAt: 'asc' },
      include: { event: { select: { eventTitleEn: true } } },
    }),
  ]);
  if (communityReg || communityPolls.length) {
    const cm = [
      '# Quanta Community',
      '',
      'Participation in Quanta Community is voluntary and independent of academic classes.',
      '',
      '## Registration',
      '',
      ...(communityReg
        ? [
            `- Name: ${communityReg.name}`,
            `- Email: ${communityReg.email}`,
            `- Affiliation: ${communityReg.affiliation || '—'}`,
            `- Areas of interest: ${communityReg.interests.join(', ') || '—'}`,
            `- Consent to receive future invitations: ${communityReg.inviteConsent ? 'yes' : 'no'} (updated ${communityReg.consentUpdatedAt.toISOString().slice(0, 10)})`,
            `- Registered on: ${communityReg.createdAt.toISOString().slice(0, 10)}`,
          ]
        : ['- (not registered)']),
      '',
      '## Availability poll responses',
      '',
      ...(communityPolls.length
        ? communityPolls.map(
            (p) =>
              `- ${p.event.eventTitleEn || 'Community event'} · selected: ${p.selectedOptionIds.join(', ')} · updated ${p.updatedAt.toISOString().slice(0, 10)}`,
          )
        : ['- (none)']),
    ];
    yield { name: 'community.md', data: cm.join('\n'), date: now };
  }

  // Messages they wrote
  const messages = await privacyDb.discussionMessage.findMany({
    where: { authorId: userId, deletedAt: null, thread: { offeringId } },
    orderBy: { createdAt: 'asc' },
    select: {
      body: true, createdAt: true,
      thread: { select: { kind: true, team: { select: { name: true } }, file: { select: { title: true } }, activity: { select: { titleEn: true } } } },
    },
  });
  const lines = [`# Messages you wrote in "${offering.name}"`, ''];
  for (const m of messages) {
    const where = m.thread.kind === 'TEAM' ? `Team board (${m.thread.team?.name ?? '—'})` : m.thread.kind === 'FILE' ? `File: ${m.thread.file?.title ?? '—'}` : `Activity: ${m.thread.activity?.titleEn ?? '—'}`;
    lines.push(`**${m.createdAt.toISOString().slice(0, 16).replace('T', ' ')}** · ${where}`, '', m.body, '');
  }
  if (!messages.length) lines.push('_No messages._');
  yield { name: 'messages.md', data: lines.join('\n'), date: now };

  if (missing.length) {
    yield { name: 'missing-files.txt', data: `These files could not be read from storage and are not in this archive:\r\n${missing.join('\r\n')}\r\n`, date: now };
  }
}
