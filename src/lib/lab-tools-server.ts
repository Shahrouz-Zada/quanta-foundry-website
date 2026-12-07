import 'server-only';

// =============================================================================
// Workspace Q · Pinned Lab Tools: what one person sees in one class.
// Course recommendations are visible to every member of the class; personal
// shortcuts only to their owner. Nothing is fetched from any tool address.
// =============================================================================

import type { PrismaClient } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { effectivePins, labToolsEnabled, MAX_PINS, type LabToolKind, type LabToolScope } from '@/lib/lab-tools';

export const labToolsDb = prisma as PrismaClient;

export interface LabToolView {
  id: string;
  scope: LabToolScope;
  kind: LabToolKind;
  name: string;
  url: string;
  note: string | null;
  suggestPin: boolean;
  sessionId: string | null;
  sessionNumber: number | null;
  /** The viewer may rename / change / remove it (own shortcut, or staff for a recommendation) */
  editable: boolean;
}

export interface LabToolsData {
  /** Personal shortcuts, pins and hiding are switched on (WQ_LAB_TOOLS) */
  enabled: boolean;
  /** Course recommendations then personal shortcuts, hidden ones excluded */
  tools: LabToolView[];
  /** Recommendations this person hid (can be shown again) */
  hidden: LabToolView[];
  /** Ids pinned for this person, in order (at most MAX_PINS) */
  pinnedIds: string[];
  maxPins: number;
}

/** Course recommendations of a class (used by the class home and the session blocks). */
export async function loadCourseTools(offeringId: string): Promise<LabToolView[]> {
  const rows = await labToolsDb.labTool.findMany({
    where: { offeringId, scope: 'COURSE' },
    orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
    include: { session: { select: { number: true } } },
  });
  return rows.map((t) => ({
    id: t.id,
    scope: t.scope,
    kind: t.kind,
    name: t.name,
    url: t.url,
    note: t.note,
    suggestPin: t.suggestPin,
    sessionId: t.sessionId,
    sessionNumber: t.session?.number ?? null,
    editable: false,
  }));
}

export async function loadLabTools(offeringId: string, userId: string, staff: boolean): Promise<LabToolsData> {
  const enabled = labToolsEnabled();
  const course = await loadCourseTools(offeringId);
  for (const t of course) t.editable = staff;
  if (!enabled) {
    return { enabled, tools: course, hidden: [], pinnedIds: course.slice(0, MAX_PINS).map((t) => t.id), maxPins: MAX_PINS };
  }

  const [personalRows, pins, hiddenRows] = await Promise.all([
    labToolsDb.labTool.findMany({
      where: { ownerId: userId, scope: 'PERSONAL' },
      orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
    }),
    labToolsDb.labToolPin.findMany({ where: { userId }, select: { toolId: true, position: true, pinned: true } }),
    labToolsDb.labToolHidden.findMany({ where: { userId }, select: { toolId: true } }),
  ]);
  const hiddenIds = new Set(hiddenRows.map((h) => h.toolId));
  const personal: LabToolView[] = personalRows.map((t) => ({
    id: t.id,
    scope: t.scope,
    kind: t.kind,
    name: t.name,
    url: t.url,
    note: null,
    suggestPin: false,
    sessionId: null,
    sessionNumber: null,
    editable: true,
  }));
  const visibleCourse = course.filter((t) => !hiddenIds.has(t.id));
  const tools = [...visibleCourse, ...personal];
  const pinnedIds = effectivePins(
    tools.map((t, i) => ({ id: t.id, scope: t.scope, suggestPin: t.suggestPin, position: i })),
    pins,
    hiddenIds,
  );
  return {
    enabled,
    tools,
    hidden: course.filter((t) => hiddenIds.has(t.id)),
    pinnedIds,
    maxPins: MAX_PINS,
  };
}
