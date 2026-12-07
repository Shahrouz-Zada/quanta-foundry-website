'use server';

// =============================================================================
// Workspace Q · Pinned Lab Tools (Scientific Studio V3.1): server actions.
// Every action checks again who is asking (class membership through
// getClassViewer; staff for course recommendations), validates the address
// on the server, and answers { ok } or { ok: false, error } in the visitor's
// language. Nothing is ever fetched from a tool address.
// =============================================================================

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { localizeError } from '@/lib/server-messages-server';
import { audit, getClassViewer } from '@/lib/workspace-files-server';
import { labToolsDb as db, loadLabTools } from '@/lib/lab-tools-server';
import {
  LAB_TOOL_KINDS,
  MAX_COURSE_TOOLS,
  MAX_PERSONAL_TOOLS,
  MAX_PINS,
  cleanLabToolName,
  cleanLabToolNote,
  labToolsEnabled,
  normalizeLabToolUrl,
} from '@/lib/lab-tools';

export type LabToolResult = { ok: true } | { ok: false; error: string };

class UserError extends Error {}

async function fail(error: unknown): Promise<{ ok: false; error: string }> {
  let message = 'Something went wrong. Please try again.';
  if (error instanceof UserError) message = error.message;
  else if (error instanceof z.ZodError) message = error.issues[0]?.message ?? 'Invalid input.';
  else {
    console.error('Lab tools action failed:', error);
    const code = (error as { code?: unknown } | null)?.code;
    if (code === 'P2025') message = 'This tool no longer exists. Refresh the page.';
  }
  return { ok: false, error: await localizeError(message) };
}

const id = z.string().min(1).max(64);
const kind = z.enum(LAB_TOOL_KINDS).default('TOOL');

async function member(offeringId: string) {
  const check = await getClassViewer(offeringId);
  if (check.status !== 'ok') throw new UserError('You don’t have permission to do this.');
  return { userId: check.user.id, staff: check.viewer.role === 'staff' };
}

async function staffOf(offeringId: string) {
  const m = await member(offeringId);
  if (!m.staff) throw new UserError('You don’t have permission to do this.');
  return m;
}

function requireEnabled() {
  if (!labToolsEnabled()) throw new UserError('Personal lab tools are switched off for now.');
}

function refresh(offeringId: string) {
  revalidatePath(`/workspace-q/${offeringId}`, 'layout');
}

function checkedUrl(input: string): string {
  const r = normalizeLabToolUrl(input);
  if (!r.ok) throw new UserError(r.error);
  return r.url;
}

function checkedName(input: string): string {
  const r = cleanLabToolName(input);
  if (!r.ok) throw new UserError(r.error);
  return r.name;
}

function checkedNote(input: string | null | undefined): string | null {
  const r = cleanLabToolNote(input);
  if (!r.ok) throw new UserError(r.error);
  return r.note;
}

async function checkedSession(offeringId: string, sessionId: string | null | undefined): Promise<string | null> {
  if (!sessionId) return null;
  const s = await db.classSession.findFirst({ where: { id: sessionId, offeringId }, select: { id: true } });
  if (!s) throw new UserError('That session no longer exists. Refresh the page.');
  return s.id;
}

/** A tool the viewer may change: their own shortcut, or (staff) a recommendation of this class. */
async function editableTool(offeringId: string, toolId: string) {
  const m = await member(offeringId);
  const tool = await db.labTool.findUnique({ where: { id: toolId } });
  if (!tool) throw new UserError('This tool no longer exists. Refresh the page.');
  if (tool.scope === 'PERSONAL') {
    requireEnabled();
    if (tool.ownerId !== m.userId) throw new UserError('You don’t have permission to do this.');
  } else if (tool.scope === 'COURSE') {
    if (tool.offeringId !== offeringId || !m.staff) throw new UserError('Recommendations can only be changed by the class’s instructor.');
  } else {
    throw new UserError('You don’t have permission to do this.');
  }
  return { tool, ...m };
}

/** A tool the viewer can see in this class (for pins and hiding). */
async function visibleTool(offeringId: string, userId: string, toolId: string) {
  const tool = await db.labTool.findUnique({ where: { id: toolId } });
  const ok =
    tool &&
    ((tool.scope === 'COURSE' && tool.offeringId === offeringId) || (tool.scope === 'PERSONAL' && tool.ownerId === userId));
  if (!tool || !ok) throw new UserError('This tool no longer exists. Refresh the page.');
  return tool;
}

/** Saves the pinned list as this person's explicit choice, in this order. */
async function savePins(userId: string, ordered: string[], unpinned: string[] = []) {
  await db.$transaction([
    ...ordered.map((toolId, position) =>
      db.labToolPin.upsert({
        where: { userId_toolId: { userId, toolId } },
        create: { userId, toolId, position, pinned: true },
        update: { position, pinned: true },
      }),
    ),
    ...unpinned.map((toolId) =>
      db.labToolPin.upsert({
        where: { userId_toolId: { userId, toolId } },
        create: { userId, toolId, position: 0, pinned: false },
        update: { pinned: false },
      }),
    ),
  ]);
}

// -----------------------------------------------------------------------------
// Personal shortcuts
// -----------------------------------------------------------------------------

export async function addLabTool(input: { offeringId: string; name: string; url: string; kind?: string; pin?: boolean }): Promise<LabToolResult> {
  try {
    requireEnabled();
    const data = z.object({ offeringId: id, name: z.string().max(200), url: z.string().max(4000), kind, pin: z.boolean().default(true) }).parse(input);
    const { userId, staff } = await member(data.offeringId);
    const name = checkedName(data.name);
    const url = checkedUrl(data.url);
    const count = await db.labTool.count({ where: { ownerId: userId, scope: 'PERSONAL' } });
    if (count >= MAX_PERSONAL_TOOLS) throw new UserError(`You can keep up to ${MAX_PERSONAL_TOOLS} personal shortcuts.`);
    const tool = await db.labTool.create({
      data: { scope: 'PERSONAL', kind: data.kind, name, url, position: count, ownerId: userId, createdById: userId },
    });
    if (data.pin) {
      const current = await loadLabTools(data.offeringId, userId, staff);
      if (current.pinnedIds.length < MAX_PINS) await savePins(userId, [...current.pinnedIds.filter((x) => x !== tool.id), tool.id]);
    }
    refresh(data.offeringId);
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

export async function updateLabTool(input: {
  offeringId: string;
  toolId: string;
  name: string;
  url: string;
  kind?: string;
  note?: string | null;
  sessionId?: string | null;
  suggestPin?: boolean;
}): Promise<LabToolResult> {
  try {
    const data = z
      .object({
        offeringId: id,
        toolId: id,
        name: z.string().max(200),
        url: z.string().max(4000),
        kind,
        note: z.string().max(1000).nullish(),
        sessionId: id.nullish(),
        suggestPin: z.boolean().optional(),
      })
      .parse(input);
    const { tool, userId } = await editableTool(data.offeringId, data.toolId);
    const name = checkedName(data.name);
    const url = checkedUrl(data.url);
    if (tool.scope === 'COURSE') {
      const note = checkedNote(data.note);
      const sessionId = await checkedSession(data.offeringId, data.sessionId);
      await db.labTool.update({
        where: { id: tool.id },
        data: { name, url, kind: data.kind, note, sessionId, ...(data.suggestPin !== undefined ? { suggestPin: data.suggestPin } : {}) },
      });
      await audit(db, { offeringId: data.offeringId, actorId: userId, action: 'labtool.update', entity: 'LabTool', entityId: tool.id });
    } else {
      await db.labTool.update({ where: { id: tool.id }, data: { name, url, kind: data.kind } });
    }
    refresh(data.offeringId);
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

export async function removeLabTool(input: { offeringId: string; toolId: string }): Promise<LabToolResult> {
  try {
    const data = z.object({ offeringId: id, toolId: id }).parse(input);
    const { tool, userId } = await editableTool(data.offeringId, data.toolId);
    await db.labTool.delete({ where: { id: tool.id } }); // pins and hidden entries go with it
    if (tool.scope === 'COURSE') {
      await audit(db, { offeringId: data.offeringId, actorId: userId, action: 'labtool.delete', entity: 'LabTool', entityId: tool.id });
    }
    refresh(data.offeringId);
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

// -----------------------------------------------------------------------------
// One person's display choices
// -----------------------------------------------------------------------------

export async function pinLabTool(input: { offeringId: string; toolId: string }): Promise<LabToolResult> {
  try {
    requireEnabled();
    const data = z.object({ offeringId: id, toolId: id }).parse(input);
    const { userId, staff } = await member(data.offeringId);
    await visibleTool(data.offeringId, userId, data.toolId);
    const current = await loadLabTools(data.offeringId, userId, staff);
    if (current.pinnedIds.includes(data.toolId)) return { ok: true };
    if (current.pinnedIds.length >= MAX_PINS) {
      throw new UserError(`You can pin up to ${MAX_PINS} tools. Unpin one first.`);
    }
    await db.labToolHidden.deleteMany({ where: { userId, toolId: data.toolId } });
    await savePins(userId, [...current.pinnedIds, data.toolId]);
    refresh(data.offeringId);
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

export async function unpinLabTool(input: { offeringId: string; toolId: string }): Promise<LabToolResult> {
  try {
    requireEnabled();
    const data = z.object({ offeringId: id, toolId: id }).parse(input);
    const { userId, staff } = await member(data.offeringId);
    await visibleTool(data.offeringId, userId, data.toolId);
    const current = await loadLabTools(data.offeringId, userId, staff);
    await savePins(userId, current.pinnedIds.filter((x) => x !== data.toolId), [data.toolId]);
    refresh(data.offeringId);
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

export async function reorderLabToolPins(input: { offeringId: string; toolIds: string[] }): Promise<LabToolResult> {
  try {
    requireEnabled();
    const data = z.object({ offeringId: id, toolIds: z.array(id).max(MAX_PINS) }).parse(input);
    const { userId, staff } = await member(data.offeringId);
    const current = await loadLabTools(data.offeringId, userId, staff);
    const same =
      data.toolIds.length === current.pinnedIds.length &&
      new Set(data.toolIds).size === data.toolIds.length &&
      data.toolIds.every((x) => current.pinnedIds.includes(x));
    if (!same) throw new UserError('Your pinned tools changed meanwhile. Refresh the page.');
    await savePins(userId, data.toolIds);
    refresh(data.offeringId);
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

export async function hideLabTool(input: { offeringId: string; toolId: string }): Promise<LabToolResult> {
  try {
    requireEnabled();
    const data = z.object({ offeringId: id, toolId: id }).parse(input);
    const { userId } = await member(data.offeringId);
    const tool = await visibleTool(data.offeringId, userId, data.toolId);
    if (tool.scope !== 'COURSE') throw new UserError('Only course recommendations can be hidden. Remove your own shortcut instead.');
    await db.labToolHidden.upsert({
      where: { userId_toolId: { userId, toolId: tool.id } },
      create: { userId, toolId: tool.id },
      update: {},
    });
    refresh(data.offeringId);
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

export async function showLabTool(input: { offeringId: string; toolId: string }): Promise<LabToolResult> {
  try {
    requireEnabled();
    const data = z.object({ offeringId: id, toolId: id }).parse(input);
    const { userId } = await member(data.offeringId);
    await visibleTool(data.offeringId, userId, data.toolId);
    await db.labToolHidden.deleteMany({ where: { userId, toolId: data.toolId } });
    refresh(data.offeringId);
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

// -----------------------------------------------------------------------------
// Staff: course recommendations
// -----------------------------------------------------------------------------

export async function recommendLabTool(input: {
  offeringId: string;
  name: string;
  url: string;
  kind?: string;
  note?: string | null;
  sessionId?: string | null;
  suggestPin?: boolean;
}): Promise<LabToolResult> {
  try {
    const data = z
      .object({
        offeringId: id,
        name: z.string().max(200),
        url: z.string().max(4000),
        kind,
        note: z.string().max(1000).nullish(),
        sessionId: id.nullish(),
        suggestPin: z.boolean().default(false),
      })
      .parse(input);
    const { userId } = await staffOf(data.offeringId);
    const name = checkedName(data.name);
    const url = checkedUrl(data.url);
    const note = checkedNote(data.note);
    const sessionId = await checkedSession(data.offeringId, data.sessionId);
    const count = await db.labTool.count({ where: { offeringId: data.offeringId, scope: 'COURSE' } });
    if (count >= MAX_COURSE_TOOLS) throw new UserError('A class can list up to 30 tools.');
    const tool = await db.labTool.create({
      data: {
        scope: 'COURSE', kind: data.kind, name, url, note, sessionId, suggestPin: data.suggestPin,
        position: count, offeringId: data.offeringId, createdById: userId,
      },
    });
    await audit(db, { offeringId: data.offeringId, actorId: userId, action: 'labtool.recommend', entity: 'LabTool', entityId: tool.id });
    refresh(data.offeringId);
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

export async function reorderRecommendations(input: { offeringId: string; toolIds: string[] }): Promise<LabToolResult> {
  try {
    const data = z.object({ offeringId: id, toolIds: z.array(id).max(MAX_COURSE_TOOLS) }).parse(input);
    await staffOf(data.offeringId);
    const existing = await db.labTool.findMany({ where: { offeringId: data.offeringId, scope: 'COURSE' }, select: { id: true } });
    const ids = new Set(existing.map((t) => t.id));
    if (data.toolIds.length !== ids.size || !data.toolIds.every((x) => ids.has(x))) {
      throw new UserError('The list of tools changed meanwhile. Refresh the page.');
    }
    await db.$transaction(data.toolIds.map((toolId, position) => db.labTool.update({ where: { id: toolId }, data: { position } })));
    refresh(data.offeringId);
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}
