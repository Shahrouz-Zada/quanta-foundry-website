'use server';

// =============================================================================
// Q Builders: server actions. Students make their own choices and prepare
// their team's project page; staff open the end-of-course invitation and
// review, publish, feature or unpublish pages. Every action checks who asks.
// =============================================================================

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { auth } from '@/auth';
import { localizeError } from '@/lib/server-messages-server';
import { audit, getClassViewer, studentFilesToken } from '@/lib/workspace-files-server';
import { attachableFiles } from '@/lib/workspace-activities-server';
import {
  buildersDb as db,
  loadChoices,
  loadMyProject,
  projectOwnerKey,
  publishProject,
  saveChoices,
  unpublishProject,
  type ProjectView,
} from '@/lib/builders-server';
import { MAX_IMAGE_BYTES, cleanLinkedIn, draftSchema, isImageName, problemsBeforeSubmit, readDraftImages, type BuilderChoices, type DraftInput } from '@/lib/builders';
import { cleanHttpUrl } from '@/lib/workspace-materials';

export type BuildersResult = { ok: true; project?: ProjectView; choices?: BuilderChoices & { updatedAt: string | null } } | { ok: false; error: string; problems?: string[] };

class UserError extends Error {}

function failEn(error: unknown): { ok: false; error: string } {
  if (error instanceof UserError) return { ok: false, error: error.message };
  if (error instanceof z.ZodError) return { ok: false, error: error.issues[0]?.message ?? 'Invalid input.' };
  console.error('Q Builders action failed:', error);
  return { ok: false, error: 'Something went wrong. Please try again.' };
}

async function fail(error: unknown): Promise<{ ok: false; error: string }> {
  const result = failEn(error);
  return { ...result, error: await localizeError(result.error) };
}

const id = z.string().min(1).max(64);

function refresh(offeringId: string) {
  revalidatePath(`/workspace-q/${offeringId}`);
  revalidatePath(`/workspace-q/${offeringId}/builders`);
  revalidatePath('/builders');
}

// -----------------------------------------------------------------------------
// The end-of-course invitation (staff)
// -----------------------------------------------------------------------------

export async function setBuildersInvite(input: { offeringId: string; open: boolean }): Promise<BuildersResult> {
  try {
    const data = z.object({ offeringId: id, open: z.boolean() }).parse(input);
    const check = await getClassViewer(data.offeringId);
    if (check.status !== 'ok' || check.viewer.role !== 'staff') throw new UserError('You don’t have permission to do this.');
    await db.offering.update({ where: { id: check.offering.id }, data: { buildersInviteOpenAt: data.open ? new Date() : null } });
    await audit(db, { offeringId: check.offering.id, actorId: check.user.id, action: data.open ? 'builders.invite_open' : 'builders.invite_close', entity: 'Offering', entityId: check.offering.id });
    refresh(check.offering.id);
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

// -----------------------------------------------------------------------------
// Each person's own choices
// -----------------------------------------------------------------------------

export async function saveBuilderChoices(input: { offeringId?: string | null; news: boolean; keepAccount: boolean; opportunities: boolean }): Promise<BuildersResult> {
  try {
    const data = z.object({ offeringId: id.nullable().optional(), news: z.boolean(), keepAccount: z.boolean(), opportunities: z.boolean() }).parse(input);
    let userId: string;
    let offeringId: string | null = null;
    if (data.offeringId) {
      const check = await getClassViewer(data.offeringId);
      if (check.status !== 'ok') throw new UserError('You don’t have permission to do this.');
      userId = check.user.id;
      offeringId = check.offering.id;
    } else {
      const session = await auth();
      if (!session?.user?.id) throw new UserError('Sign in first.');
      userId = session.user.id;
    }
    const choices = await saveChoices(userId, { news: data.news, keepAccount: data.keepAccount, opportunities: data.opportunities }, offeringId ? 'end-of-course' : 'my-data', offeringId);
    return { ok: true, choices };
  } catch (error) {
    return fail(error);
  }
}

export async function getBuilderChoices(): Promise<BuildersResult> {
  try {
    const session = await auth();
    if (!session?.user?.id) throw new UserError('Sign in first.');
    return { ok: true, choices: await loadChoices(session.user.id) };
  } catch (error) {
    return fail(error);
  }
}

// -----------------------------------------------------------------------------
// The team's project page (students)
// -----------------------------------------------------------------------------

async function learnerOf(offeringId: string) {
  const check = await getClassViewer(offeringId);
  if (check.status !== 'ok' || check.viewer.role !== 'learner') throw new UserError('Only students of this class can prepare a project page.');
  return check;
}

/** Saves the page being edited. Any change to a page waiting for review sends it back to draft. */
export async function saveProjectDraft(input: { offeringId: string; draft: DraftInput }): Promise<BuildersResult> {
  try {
    const data = z.object({ offeringId: id, draft: draftSchema }).parse(input);
    const check = await learnerOf(data.offeringId);
    const offeringId = check.offering.id;
    const ownerKey = projectOwnerKey(check.viewer);
    // Images: image files this team (or student) can attach, at most 8 MB each.
    const allowed = await attachableFiles(offeringId, check.viewer, check.viewer.teamId ? 'TEAM' : 'INDIVIDUAL');
    const images = data.draft.imageFileIds.map((fileId) => {
      const f = allowed.find((a) => a.fileId === fileId);
      if (!f || !isImageName(f.fileName)) throw new UserError('Choose images (PNG, JPG, GIF or WebP) from your team’s Files.');
      return { fileId: f.fileId, versionId: f.versionId, fileName: f.fileName };
    });
    if (images.length) {
      const sizes = await db.studentFileVersion.findMany({ where: { id: { in: images.map((i) => i.versionId) } }, select: { sizeBytes: true } });
      if (sizes.some((s) => s.sizeBytes > MAX_IMAGE_BYTES)) throw new UserError('Images can be up to 8 MB each.');
    }
    const fields = {
      title: data.draft.title,
      pitch: data.draft.pitch,
      problem: data.draft.problem,
      demoUrl: data.draft.demoUrl ? cleanHttpUrl(data.draft.demoUrl)! : '',
      liveUrl: data.draft.liveUrl ? cleanHttpUrl(data.draft.liveUrl)! : '',
      repoUrl: data.draft.repoUrl ? cleanHttpUrl(data.draft.repoUrl)! : '',
      tags: data.draft.tags,
      images,
    };
    await db.showcaseProject.upsert({
      where: { offeringId_ownerKey: { offeringId, ownerKey } },
      create: { offeringId, ownerKey, teamId: check.viewer.teamId, createdById: check.user.id, ...fields },
      update: { ...fields, status: 'draft' },
    });
    return { ok: true, project: await loadMyProject(offeringId, check.viewer) };
  } catch (error) {
    return fail(error);
  }
}

/** Sends the page to staff for review, once it is complete and someone agreed to be named. */
export async function submitProject(input: { offeringId: string }): Promise<BuildersResult & { problems?: string[] }> {
  try {
    const data = z.object({ offeringId: id }).parse(input);
    const check = await learnerOf(data.offeringId);
    const offeringId = check.offering.id;
    const p = await db.showcaseProject.findUnique({ where: { offeringId_ownerKey: { offeringId, ownerKey: projectOwnerKey(check.viewer) } } });
    if (!p) throw new UserError('Save the project page first.');
    const named = await db.showcaseCredit.count({ where: { projectId: p.id, named: true } });
    const problems = problemsBeforeSubmit({ ...p, imageCount: readDraftImages(p.images).length }, named);
    if (problems.length) {
      const fr = await Promise.all(problems.map((m) => localizeError(m)));
      return { ok: false, error: await localizeError('The page is not complete yet.'), problems: fr };
    }
    await db.showcaseProject.update({ where: { id: p.id }, data: { status: 'submitted', submittedAt: new Date(), reviewNote: '' } });
    refresh(offeringId);
    return { ok: true, project: await loadMyProject(offeringId, check.viewer) };
  } catch (error) {
    return fail(error);
  }
}

/** Each member decides only about themselves: named or not, how, and a private note to staff. */
export async function setMyCredit(input: { offeringId: string; named: boolean; nameStyle: 'full' | 'first'; linkedinUrl: string; note: string }): Promise<BuildersResult> {
  try {
    const data = z
      .object({
        offeringId: id,
        named: z.boolean(),
        nameStyle: z.enum(['full', 'first']),
        linkedinUrl: z.string().trim().max(300),
        note: z.string().trim().max(1000, 'The note can be up to 1000 characters.'),
      })
      .parse(input);
    const check = await learnerOf(data.offeringId);
    const offeringId = check.offering.id;
    const ownerKey = projectOwnerKey(check.viewer);
    let linkedinUrl = '';
    if (data.linkedinUrl) {
      const clean = cleanLinkedIn(data.linkedinUrl);
      if (!clean) throw new UserError('Enter the address of your LinkedIn profile (linkedin.com/in/…).');
      linkedinUrl = clean;
    }
    const project = await db.showcaseProject.upsert({
      where: { offeringId_ownerKey: { offeringId, ownerKey } },
      create: { offeringId, ownerKey, teamId: check.viewer.teamId, createdById: check.user.id },
      update: {},
    });
    const fields = { named: data.named, nameStyle: data.nameStyle, linkedinUrl, note: data.note };
    await db.showcaseCredit.upsert({
      where: { projectId_userId: { projectId: project.id, userId: check.user.id } },
      create: { projectId: project.id, userId: check.user.id, ...fields },
      update: fields,
    });
    refresh(offeringId);
    return { ok: true, project: await loadMyProject(offeringId, check.viewer) };
  } catch (error) {
    return fail(error);
  }
}

/**
 * A former member (who moved team, or whose class is over) can still take
 * their name off a page they appear on.
 */
export async function removeMyName(input: { projectId: string }): Promise<BuildersResult> {
  try {
    const data = z.object({ projectId: id }).parse(input);
    const session = await auth();
    if (!session?.user?.id) throw new UserError('Sign in first.');
    await db.showcaseCredit.updateMany({ where: { projectId: data.projectId, userId: session.user.id }, data: { named: false } });
    revalidatePath('/builders');
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

// -----------------------------------------------------------------------------
// Review (staff)
// -----------------------------------------------------------------------------

async function staffProject(projectId: string) {
  const p = await db.showcaseProject.findUnique({ where: { id: projectId } });
  if (!p) throw new UserError('This project page no longer exists. Refresh the page.');
  const check = await getClassViewer(p.offeringId);
  if (check.status !== 'ok' || check.viewer.role !== 'staff') throw new UserError('You don’t have permission to do this.');
  return { p, check };
}

export async function reviewProject(input: { projectId: string; decision: 'publish' | 'changes'; note?: string }): Promise<BuildersResult> {
  try {
    const data = z
      .object({ projectId: id, decision: z.enum(['publish', 'changes']), note: z.string().trim().max(2000, 'The message can be up to 2000 characters.').optional().default('') })
      .parse(input);
    const { p, check } = await staffProject(data.projectId);
    if (data.decision === 'changes') {
      if (!data.note) throw new UserError('Tell the team what to change.');
      await db.showcaseProject.update({ where: { id: p.id }, data: { status: 'changes', reviewNote: data.note } });
    } else {
      const named = await db.showcaseCredit.count({ where: { projectId: p.id, named: true } });
      if (named === 0) throw new UserError('Nobody in the team has agreed to be named yet: the page can’t be published.');
      const token = studentFilesToken();
      if (!token && readDraftImages(p.images).length) throw new UserError('File storage is not connected, so the images can’t be published.');
      await publishProject(p.id, token ?? '');
    }
    await audit(db, {
      offeringId: p.offeringId, actorId: check.user.id, action: data.decision === 'publish' ? 'builders.publish' : 'builders.changes', entity: 'ShowcaseProject', entityId: p.id,
    });
    refresh(p.offeringId);
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

export async function unpublish(input: { projectId: string }): Promise<BuildersResult> {
  try {
    const data = z.object({ projectId: id }).parse(input);
    const { p, check } = await staffProject(data.projectId);
    await unpublishProject(p.id, studentFilesToken() ?? null);
    await audit(db, { offeringId: p.offeringId, actorId: check.user.id, action: 'builders.unpublish', entity: 'ShowcaseProject', entityId: p.id });
    refresh(p.offeringId);
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

export async function setFeatured(input: { projectId: string; featured: boolean }): Promise<BuildersResult> {
  try {
    const data = z.object({ projectId: id, featured: z.boolean() }).parse(input);
    const { p, check } = await staffProject(data.projectId);
    if (!p.publishedAt) throw new UserError('Publish the page before featuring it.');
    await db.showcaseProject.update({ where: { id: p.id }, data: { featured: data.featured } });
    await audit(db, { offeringId: p.offeringId, actorId: check.user.id, action: data.featured ? 'builders.feature' : 'builders.unfeature', entity: 'ShowcaseProject', entityId: p.id });
    refresh(p.offeringId);
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}
