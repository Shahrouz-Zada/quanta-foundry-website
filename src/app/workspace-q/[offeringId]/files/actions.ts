'use server';

// =============================================================================
// Workspace Q · Files (spec F10) — server actions.
// Every action finds out who the caller is in this class first and checks the
// rules in lib/workspace-files.ts; hiding buttons on the page protects nothing.
// =============================================================================

import { revalidatePath } from 'next/cache';
import { localizeError } from '@/lib/server-messages-server';
import { del, head } from '@vercel/blob';
import { z } from 'zod';
import {
  accessFacts,
  audit,
  filesDb as db,
  getClassViewer,
  loadFile,
  storageUsedBytes,
  studentFilesToken,
} from '@/lib/workspace-files-server';
import {
  MAX_LINKS_PER_SPACE,
  MAX_STUDENT_FILE_BYTES,
  allowedShareLevels,
  defaultLinkTitle,
  normalizeStudentLink,
  canDeleteFile,
  canEditFile,
  isValidStudentBlobPathname,
  storageQuotaBytes,
  type FileViewer,
} from '@/lib/workspace-files';
import { titleFromFileName } from '@/lib/course-files';

export type ActionResult = { ok: true; fileId?: string } | { ok: false; error: string };

class UserError extends Error {}

function failEn(error: unknown): { ok: false; error: string } {
  if (error instanceof UserError) return { ok: false, error: error.message };
  if (error instanceof z.ZodError) return { ok: false, error: error.issues[0]?.message ?? 'Invalid input.' };
  console.error('Workspace files action failed:', error);
  const code = (error as { code?: unknown } | null)?.code;
  if (code === 'P2025') return { ok: false, error: 'This item no longer exists. Refresh the page.' };
  if (code === 'P2002') return { ok: false, error: 'That was already saved. Refresh the page.' };
  return { ok: false, error: 'Something went wrong. Please try again.' };
}

/** The refusal in the visitor's language (messages are written in English, see lib/server-messages.ts). */
async function fail(error: unknown): Promise<{ ok: false; error: string }> {
  const result = failEn(error);
  return { ...result, error: await localizeError(result.error) };
}

const id = z.string().min(1).max(64);
const title = z.string().trim().min(1, 'Please enter a name.').max(200, 'That name is too long.');
const shareLevel = z.enum(['STAFF', 'TEAM', 'CLASS']);

function refresh(offeringId: string) {
  revalidatePath(`/workspace-q/${offeringId}/files`);
  revalidatePath(`/workspace-q/${offeringId}/manage`);
}

async function requireViewer(offeringId: string, roles: FileViewer['role'][]) {
  const check = await getClassViewer(offeringId);
  if (check.status !== 'ok' || !roles.includes(check.viewer.role)) {
    throw new UserError('You don’t have permission to do this.');
  }
  return check;
}

async function deleteBlobs(pathnames: string[]) {
  const token = studentFilesToken();
  if (pathnames.length === 0 || !token) return;
  try {
    await del(pathnames, { token });
  } catch (error) {
    // The database rows are gone, so nothing can reach these files any more;
    // log so they can be cleaned up.
    console.error('Could not delete student files from storage:', pathnames, error);
  }
}

// -----------------------------------------------------------------------------
// Files
// -----------------------------------------------------------------------------

const registerSchema = z.object({
  offeringId: id,
  pathname: z.string().min(1).max(400),
  fileName: z.string().trim().min(1).max(255),
  space: z.enum(['personal', 'team']),
  shareLevel: shareLevel.optional(),
  fileId: id.optional(), // new version of an existing file
});

/**
 * Called by the page right after a file reached storage. Needs the pending
 * upload this student started (so nobody can claim someone else's upload),
 * reads the real size from storage (never the browser's figure), checks the
 * quota while holding a lock on that storage space (so parallel saves can't
 * get past it), and saves the file or its new version.
 */
export async function registerUpload(input: z.input<typeof registerSchema>): Promise<ActionResult> {
  // Set only once we know the path is this student's own unsaved upload in
  // this class: only then may a failure below remove it from storage.
  let cleanupPathname = '';
  try {
    const data = registerSchema.parse(input);
    const { viewer, user } = await requireViewer(data.offeringId, ['learner']);
    if (!isValidStudentBlobPathname(data.pathname, data.offeringId)) throw new UserError('Invalid file location.');

    const token = studentFilesToken();
    if (!token) throw new UserError('File storage is not connected yet.');

    const pending = await db.pendingUpload.findUnique({ where: { blobPathname: data.pathname } });
    if (!pending || pending.userId !== user.id || pending.offeringId !== data.offeringId) {
      throw new UserError('This upload has expired. Please upload the file again.');
    }
    cleanupPathname = data.pathname;

    let existing = null;
    let teamId: string | null = null;
    if (data.fileId) {
      existing = await loadFile(data.fileId);
      if (!existing || existing.offeringId !== data.offeringId || !canEditFile(viewer, accessFacts(existing))) {
        throw new UserError('You can’t upload a new version of this file.');
      }
      if (existing.externalUrl) throw new UserError('This is a link: change its address instead.');
      teamId = existing.teamId;
    } else if (data.space === 'team') {
      if (!viewer.teamId) throw new UserError('You are not in a team yet.');
      teamId = viewer.teamId;
    }
    const level = data.shareLevel ?? (teamId ? 'TEAM' : 'STAFF');
    if (!existing && !allowedShareLevels(Boolean(teamId)).includes(level)) {
      throw new UserError('That sharing option isn’t available here.');
    }

    const blob = await head(data.pathname, { token }).catch(() => null);
    if (!blob) throw new UserError('The upload didn’t finish. Please try again.');
    if (blob.size > MAX_STUDENT_FILE_BYTES) throw new UserError('Files can be up to 20 MB.');

    const version = {
      blobPathname: data.pathname,
      fileName: data.fileName,
      contentType: blob.contentType || null,
      sizeBytes: blob.size,
      uploadedById: user.id,
    };
    const space = teamId ? ({ kind: 'team', teamId } as const) : ({ kind: 'personal', userId: viewer.userId } as const);

    let savedFileId = existing?.id;
    await db.$transaction(async (tx) => {
      // One save at a time per storage space, so the quota check below can't race.
      const lockKey = `workspace-files:${data.offeringId}:${teamId ?? viewer.userId}`;
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`;
      const used = await storageUsedBytes(data.offeringId, space, tx);
      if (used + blob.size > storageQuotaBytes()) {
        throw new UserError('Not enough space left. Delete some files first.');
      }
      // Consuming the pending record also stops a second save of the same upload.
      const consumed = await tx.pendingUpload.deleteMany({ where: { id: pending.id } });
      if (consumed.count !== 1) throw new UserError('That upload was already saved.');

      if (existing) {
        await tx.studentFileVersion.create({ data: { ...version, fileId: existing.id } });
        await tx.studentFile.update({ where: { id: existing.id }, data: { updatedAt: new Date() } });
        await audit(tx, {
          offeringId: data.offeringId,
          actorId: user.id,
          action: 'file.version',
          entity: 'StudentFile',
          entityId: existing.id,
          details: { fileName: data.fileName, sizeBytes: blob.size },
        });
        return;
      }
      const file = await tx.studentFile.create({
        data: {
          offeringId: data.offeringId,
          ownerId: user.id,
          teamId,
          title: titleFromFileName(data.fileName).slice(0, 200) || 'Untitled',
          shareLevel: level,
          versions: { create: version },
        },
      });
      savedFileId = file.id;
      await audit(tx, {
        offeringId: data.offeringId,
        actorId: user.id,
        action: 'file.upload',
        entity: 'StudentFile',
        entityId: file.id,
        details: { fileName: data.fileName, sizeBytes: blob.size, shareLevel: level, teamId },
      });
    });

    refresh(data.offeringId);
    return { ok: true, fileId: savedFileId };
  } catch (error) {
    if (cleanupPathname) await discardUnsavedUpload(cleanupPathname);
    return fail(error);
  }
}

/**
 * The file reached storage but won't be saved: remove it so it doesn't take
 * space. Checks first that no saved version uses it (a parallel save of the
 * same upload may have won), so a saved file is never deleted.
 */
async function discardUnsavedUpload(pathname: string) {
  try {
    const saved = await db.studentFileVersion.findUnique({ where: { blobPathname: pathname }, select: { id: true } });
    if (saved) return;
    await deleteBlobs([pathname]);
    await db.pendingUpload.deleteMany({ where: { blobPathname: pathname } });
  } catch (error) {
    console.error('Could not discard an unsaved upload:', pathname, error);
  }
}

// -----------------------------------------------------------------------------
// Web links (GitHub, a deployed site, a demo…): entries in Files without a
// stored file. Same spaces, sharing and audit rules as files; the address is
// checked here and never fetched.
// -----------------------------------------------------------------------------

const linkUrl = z.string().max(2100, 'That address is too long.');
const linkTitle = z.string().trim().max(200, 'That name is too long.');

/** Adds a link to the student's own files or to their team's files. */
export async function addLink(input: {
  offeringId: string;
  space: 'personal' | 'team';
  url: string;
  title?: string;
  shareLevel?: string;
}): Promise<ActionResult> {
  try {
    const data = z
      .object({ offeringId: id, space: z.enum(['personal', 'team']), url: linkUrl, title: linkTitle.optional(), shareLevel: shareLevel.optional() })
      .parse(input);
    const { viewer, user } = await requireViewer(data.offeringId, ['learner']);
    const checked = normalizeStudentLink(data.url);
    if (!checked.ok) throw new UserError(checked.error);
    let teamId: string | null = null;
    if (data.space === 'team') {
      if (!viewer.teamId) throw new UserError('You are not in a team yet.');
      teamId = viewer.teamId;
    }
    const level = data.shareLevel ?? (teamId ? 'TEAM' : 'STAFF');
    if (!allowedShareLevels(Boolean(teamId)).includes(level)) throw new UserError('That sharing option isn’t available here.');
    const spaceWhere = teamId ? { offeringId: data.offeringId, teamId } : { offeringId: data.offeringId, teamId: null, ownerId: user.id };
    let savedId = '';
    await db.$transaction(async (tx) => {
      const lockKey = `workspace-files:${data.offeringId}:${teamId ?? viewer.userId}`;
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`;
      const links = await tx.studentFile.count({ where: { ...spaceWhere, externalUrl: { not: null } } });
      if (links >= MAX_LINKS_PER_SPACE) throw new UserError(`A space can hold up to ${MAX_LINKS_PER_SPACE} links.`);
      const file = await tx.studentFile.create({
        data: {
          offeringId: data.offeringId,
          ownerId: user.id,
          teamId,
          title: data.title || defaultLinkTitle(checked.url) || 'Link',
          shareLevel: level,
          externalUrl: checked.url,
        },
      });
      savedId = file.id;
      await audit(tx, {
        offeringId: data.offeringId,
        actorId: user.id,
        action: 'file.link',
        entity: 'StudentFile',
        entityId: file.id,
        details: { url: checked.url, shareLevel: level, teamId },
      });
    });
    refresh(data.offeringId);
    return { ok: true, fileId: savedId };
  } catch (error) {
    return fail(error);
  }
}

/** Changes a link's name and address (teammates can, for a team link: the deployed address may change). */
export async function updateLink(input: { fileId: string; url: string; title: string }): Promise<ActionResult> {
  try {
    const data = z.object({ fileId: id, url: linkUrl, title }).parse(input);
    const file = await loadFile(data.fileId);
    if (!file) throw new UserError('This file no longer exists. Refresh the page.');
    const { viewer, user } = await requireViewer(file.offeringId, ['learner']);
    if (!file.externalUrl) throw new UserError('This is a file, not a link.');
    if (!canEditFile(viewer, accessFacts(file))) throw new UserError('You can’t change this link.');
    const checked = normalizeStudentLink(data.url);
    if (!checked.ok) throw new UserError(checked.error);
    if (checked.url === file.externalUrl && data.title === file.title) return { ok: true };
    await db.$transaction([
      db.studentFile.update({ where: { id: file.id }, data: { title: data.title, externalUrl: checked.url } }),
      db.workspaceAuditLog.create({
        data: {
          offeringId: file.offeringId, actorId: user.id, action: 'file.link.edit', entity: 'StudentFile', entityId: file.id,
          details: { from: { url: file.externalUrl, title: file.title }, to: { url: checked.url, title: data.title } },
        },
      }),
    ]);
    refresh(file.offeringId);
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

export async function renameFile(input: { fileId: string; title: string }): Promise<ActionResult> {
  try {
    const data = z.object({ fileId: id, title }).parse(input);
    const file = await loadFile(data.fileId);
    if (!file) throw new UserError('This file no longer exists. Refresh the page.');
    const { viewer, user } = await requireViewer(file.offeringId, ['learner']);
    if (!canEditFile(viewer, accessFacts(file))) throw new UserError('You can’t rename this file.');
    await db.$transaction([
      db.studentFile.update({ where: { id: file.id }, data: { title: data.title } }),
      db.workspaceAuditLog.create({
        data: {
          offeringId: file.offeringId, actorId: user.id, action: 'file.rename', entity: 'StudentFile',
          entityId: file.id, details: { from: file.title, to: data.title },
        },
      }),
    ]);
    refresh(file.offeringId);
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

export async function setShareLevel(input: { fileId: string; shareLevel: string }): Promise<ActionResult> {
  try {
    const data = z.object({ fileId: id, shareLevel }).parse(input);
    const file = await loadFile(data.fileId);
    if (!file) throw new UserError('This file no longer exists. Refresh the page.');
    const { viewer, user } = await requireViewer(file.offeringId, ['learner']);
    if (!canEditFile(viewer, accessFacts(file))) throw new UserError('You can’t change who sees this file.');
    if (!allowedShareLevels(Boolean(file.teamId)).includes(data.shareLevel)) {
      throw new UserError('That sharing option isn’t available here.');
    }
    if (file.shareLevel === data.shareLevel) return { ok: true };
    await db.$transaction([
      db.studentFile.update({ where: { id: file.id }, data: { shareLevel: data.shareLevel } }),
      db.workspaceAuditLog.create({
        data: {
          offeringId: file.offeringId, actorId: user.id, action: 'file.share', entity: 'StudentFile',
          entityId: file.id, details: { from: file.shareLevel, to: data.shareLevel },
        },
      }),
    ]);
    refresh(file.offeringId);
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

export async function deleteFile(input: { fileId: string }): Promise<ActionResult> {
  try {
    const data = z.object({ fileId: id }).parse(input);
    const file = await loadFile(data.fileId);
    if (!file) throw new UserError('This file no longer exists. Refresh the page.');
    const { viewer, user } = await requireViewer(file.offeringId, ['learner', 'staff']);
    if (!canDeleteFile(viewer, accessFacts(file))) throw new UserError('You can’t delete this file.');
    const attached = await db.activitySubmissionFile.count({ where: { fileVersion: { fileId: file.id } } });
    if (attached > 0) {
      throw new UserError('This file is attached to an activity. Remove it from the activity first, so submitted work is not lost.');
    }
    if ((await db.peerReviewFile.count({ where: { fileVersion: { fileId: file.id } } })) > 0) {
      throw new UserError('This file is attached to a peer review. Remove it from the review first.');
    }
    await db.$transaction([
      db.studentFile.delete({ where: { id: file.id } }),
      db.workspaceAuditLog.create({
        data: {
          offeringId: file.offeringId, actorId: user.id, action: 'file.delete', entity: 'StudentFile',
          entityId: file.id,
          details: { title: file.title, ownerId: file.ownerId, teamId: file.teamId, versions: file.versions.length, ...(file.externalUrl ? { url: file.externalUrl } : {}) },
        },
      }),
    ]);
    await deleteBlobs(file.versions.map((v) => v.blobPathname));
    refresh(file.offeringId);
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

// -----------------------------------------------------------------------------
// Teams (staff only) — the minimum F10 needs; F3 will extend this.
// -----------------------------------------------------------------------------

const teamName = z.string().trim().min(1, 'Please enter a team name.').max(80, 'That name is too long.');

export async function createTeam(input: { offeringId: string; name: string }): Promise<ActionResult> {
  try {
    const data = z.object({ offeringId: id, name: teamName }).parse(input);
    const { user } = await requireViewer(data.offeringId, ['staff']);
    const count = await db.team.count({ where: { offeringId: data.offeringId } });
    await db.$transaction(async (tx) => {
      const team = await tx.team.create({ data: { offeringId: data.offeringId, name: data.name, order: count } });
      await audit(tx, {
        offeringId: data.offeringId, actorId: user.id, action: 'team.create', entity: 'Team',
        entityId: team.id, details: { name: data.name },
      });
    });
    refresh(data.offeringId);
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

export async function renameTeam(input: { teamId: string; name: string }): Promise<ActionResult> {
  try {
    const data = z.object({ teamId: id, name: teamName }).parse(input);
    const team = await db.team.findUnique({ where: { id: data.teamId } });
    if (!team) throw new UserError('This team no longer exists. Refresh the page.');
    const { user } = await requireViewer(team.offeringId, ['staff']);
    await db.$transaction([
      db.team.update({ where: { id: team.id }, data: { name: data.name } }),
      db.workspaceAuditLog.create({
        data: {
          offeringId: team.offeringId, actorId: user.id, action: 'team.rename', entity: 'Team',
          entityId: team.id, details: { from: team.name, to: data.name },
        },
      }),
    ]);
    refresh(team.offeringId);
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

export async function deleteTeam(input: { teamId: string }): Promise<ActionResult> {
  try {
    const data = z.object({ teamId: id }).parse(input);
    const team = await db.team.findUnique({
      where: { id: data.teamId },
      include: {
        _count: { select: { files: true, auditsGiven: true, auditsReceived: true } },
        members: { select: { userId: true } },
      },
    });
    if (!team) throw new UserError('This team no longer exists. Refresh the page.');
    const { user } = await requireViewer(team.offeringId, ['staff']);
    if (team._count.files > 0) {
      throw new UserError('This team still has files. Delete them first, so no student work is lost by accident.');
    }
    if ((await db.activitySubmission.count({ where: { teamId: team.id } })) > 0) {
      throw new UserError('This team has activity answers, so it can’t be deleted (its work would be lost). Rename it instead.');
    }
    if ((await db.activityGrade.count({ where: { teamId: team.id } })) > 0) {
      throw new UserError('This team has marks, so it can’t be deleted (they would be lost). Rename it instead.');
    }
    if ((await db.peerReview.count({ where: { OR: [{ reviewerTeamId: team.id }, { reviewedTeamId: team.id }], submittedAt: { not: null } } })) > 0) {
      throw new UserError('This team has peer reviews, so it can’t be deleted (they would be lost). Rename it instead.');
    }
    if ((await db.discussionMessage.count({ where: { deletedAt: null, thread: { teamId: team.id } } })) > 0) {
      throw new UserError('This team has discussion messages, so it can’t be deleted (they would be lost). Rename it instead.');
    }
    await db.$transaction([
      db.discussionThread.deleteMany({ where: { teamId: team.id } }), // only empty or fully deleted threads are left
      db.team.delete({ where: { id: team.id } }), // memberships go with it
      db.workspaceAuditLog.create({
        data: {
          offeringId: team.offeringId, actorId: user.id, action: 'team.delete', entity: 'Team',
          entityId: team.id,
          details: {
            name: team.name,
            removedMembers: team.members.map((m) => m.userId),
            // Its audit pairings go with it.
            removedAuditPairings: team._count.auditsGiven + team._count.auditsReceived,
          },
        },
      }),
    ]);
    refresh(team.offeringId);
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

/** Puts a student in a team, moves them, or (teamId null) takes them out of any team. */
export async function assignTeam(input: { offeringId: string; userId: string; teamId: string | null }): Promise<ActionResult> {
  try {
    const data = z.object({ offeringId: id, userId: id, teamId: id.nullable() }).parse(input);
    const { user } = await requireViewer(data.offeringId, ['staff']);
    const enrolment = await db.enrollment.findUnique({
      where: { offeringId_userId: { offeringId: data.offeringId, userId: data.userId } },
    });
    if (enrolment?.role !== 'LEARNER') throw new UserError('Only students of this class can be put in a team.');
    if (data.teamId) {
      const team = await db.team.findUnique({ where: { id: data.teamId } });
      if (!team || team.offeringId !== data.offeringId) throw new UserError('This team no longer exists. Refresh the page.');
    }
    const current = await db.teamMember.findUnique({
      where: { offeringId_userId: { offeringId: data.offeringId, userId: data.userId } },
    });
    if ((current?.teamId ?? null) === data.teamId) return { ok: true };

    await db.$transaction(async (tx) => {
      if (current) await tx.teamMember.delete({ where: { id: current.id } });
      if (data.teamId) {
        await tx.teamMember.create({ data: { teamId: data.teamId, offeringId: data.offeringId, userId: data.userId } });
      }
      await audit(tx, {
        offeringId: data.offeringId, actorId: user.id, action: 'team.assign', entity: 'TeamMember',
        entityId: data.userId, details: { from: current?.teamId ?? null, to: data.teamId },
      });
    });
    refresh(data.offeringId);
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

// -----------------------------------------------------------------------------
// Audit pairings (staff only): one team reads another team's team files
// -----------------------------------------------------------------------------

async function classTeams(offeringId: string, ids: string[]) {
  const teams = await db.team.findMany({ where: { offeringId, id: { in: ids } }, select: { id: true, name: true } });
  return new Map(teams.map((t) => [t.id, t.name]));
}

/** "Team A audits Team B": members of Team A may open Team B's team files, read-only. */
export async function addAuditPairing(input: { offeringId: string; auditorTeamId: string; auditedTeamId: string }): Promise<ActionResult> {
  try {
    const data = z.object({ offeringId: id, auditorTeamId: id, auditedTeamId: id }).parse(input);
    if (data.auditorTeamId === data.auditedTeamId) throw new UserError('A team can’t audit itself. Pick two different teams.');
    const { user } = await requireViewer(data.offeringId, ['staff']);
    const names = await classTeams(data.offeringId, [data.auditorTeamId, data.auditedTeamId]);
    if (names.size !== 2) throw new UserError('This team no longer exists. Refresh the page.');
    const existing = await db.teamAudit.findUnique({
      where: { auditorTeamId_auditedTeamId: { auditorTeamId: data.auditorTeamId, auditedTeamId: data.auditedTeamId } },
    });
    if (existing) throw new UserError(`${names.get(data.auditorTeamId)} already audits ${names.get(data.auditedTeamId)}.`);
    await db.$transaction(async (tx) => {
      const pairing = await tx.teamAudit.create({
        data: { offeringId: data.offeringId, auditorTeamId: data.auditorTeamId, auditedTeamId: data.auditedTeamId, createdById: user.id },
      });
      await audit(tx, {
        offeringId: data.offeringId, actorId: user.id, action: 'audit.add', entity: 'TeamAudit', entityId: pairing.id,
        details: { auditor: names.get(data.auditorTeamId) ?? '', audited: names.get(data.auditedTeamId) ?? '' },
      });
    });
    refresh(data.offeringId);
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

/**
 * Pairs every team with the next one in the list ("each team audits the next
 * one", the last auditing the first). Pairings that already exist are kept.
 */
export async function addAuditRing(input: { offeringId: string }): Promise<ActionResult> {
  try {
    const data = z.object({ offeringId: id }).parse(input);
    const { user } = await requireViewer(data.offeringId, ['staff']);
    const teams = await db.team.findMany({
      where: { offeringId: data.offeringId },
      orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
      select: { id: true, name: true },
    });
    if (teams.length < 2) throw new UserError('Create at least two teams first.');
    const pairs = teams.map((t, i) => ({ auditor: t, audited: teams[(i + 1) % teams.length] }));
    await db.$transaction(async (tx) => {
      const created = await tx.teamAudit.createMany({
        data: pairs.map((p) => ({
          offeringId: data.offeringId, auditorTeamId: p.auditor.id, auditedTeamId: p.audited.id, createdById: user.id,
        })),
        skipDuplicates: true,
      });
      await audit(tx, {
        offeringId: data.offeringId, actorId: user.id, action: 'audit.ring', entity: 'TeamAudit', entityId: data.offeringId,
        details: { added: created.count, pairs: pairs.map((p) => `${p.auditor.name} → ${p.audited.name}`) },
      });
    });
    refresh(data.offeringId);
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

export async function removeAuditPairing(input: { pairingId: string }): Promise<ActionResult> {
  try {
    const data = z.object({ pairingId: id }).parse(input);
    const pairing = await db.teamAudit.findUnique({
      where: { id: data.pairingId },
      include: { auditor: { select: { name: true } }, audited: { select: { name: true } } },
    });
    if (!pairing) throw new UserError('This pairing was already removed. Refresh the page.');
    const { user } = await requireViewer(pairing.offeringId, ['staff']);
    await db.$transaction([
      db.teamAudit.delete({ where: { id: pairing.id } }),
      db.workspaceAuditLog.create({
        data: {
          offeringId: pairing.offeringId, actorId: user.id, action: 'audit.remove', entity: 'TeamAudit', entityId: pairing.id,
          details: { auditor: pairing.auditor.name, audited: pairing.audited.name },
        },
      }),
    ]);
    refresh(pairing.offeringId);
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}
