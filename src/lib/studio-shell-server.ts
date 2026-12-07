import 'server-only';

import { buildersDb, projectOwnerKey } from '@/lib/builders-server';
import { loadLabTools, type LabToolsData } from '@/lib/lab-tools-server';
import type { LabToolKind, LabToolScope } from '@/lib/lab-tools';
import { privacyDb } from '@/lib/privacy-server';
import { resolveTodaySession } from '@/lib/today-session';
import { loadActivitySummaries } from '@/lib/workspace-activities-server';
import { getClassViewer } from '@/lib/workspace-files-server';
import { loadClassHome } from '@/lib/workspace-materials-server';
import type { ActivityKind } from '@/lib/workspace-activities';
import type { MaterialKind } from '@/lib/workspace-materials';

const SESSION_LENGTH_MS = 3 * 60 * 60 * 1000;

export interface StudioOutlineMaterial {
  id: string;
  kind: MaterialKind;
  titleEn: string;
  titleFr: string | null;
  canOpen: boolean;
  externalUrl: string | null;
}

export interface StudioOutlineActivity {
  id: string;
  kind: ActivityKind;
  titleEn: string;
  titleFr: string | null;
  visible: boolean;
}

export interface StudioOutlineSession {
  id: string;
  number: number;
  titleEn: string;
  titleFr: string | null;
  startsAt: string | null;
  isNext: boolean;
  isPast: boolean;
  materials: StudioOutlineMaterial[];
  activities: StudioOutlineActivity[];
}

export interface StudioToolItem {
  id: string;
  label: string;
  url: string;
  scope: LabToolScope;
  kind: LabToolKind;
  pinned: boolean;
  sessionNumber: number | null;
  note: string | null;
}

export interface StudioResumeItem {
  id: string;
  titleEn: string;
  titleFr: string | null;
  href: string;
  sessionNumber: number | null;
  inProgress: boolean;
}

export interface StudioShellData {
  offering: { id: string; name: string };
  role: 'staff' | 'learner' | 'observer';
  buildersShow: boolean;
  /** Active "Today" session id (pinned by staff or auto-detected) */
  todaySessionId: string | null;
  /** Best server-side "Resume work" target for learners, if any */
  resumeWork: StudioResumeItem | null;
  /** Visible tools (pinned ones first, in pinned order, followed by unpinned visible tools) */
  tools: StudioToolItem[];
  /** Full Pinned Lab Tools dataset for the Lab Tools management drawer */
  labTools: LabToolsData;
  sessions: StudioOutlineSession[];
  generalMaterials: StudioOutlineMaterial[];
  generalActivities: StudioOutlineActivity[];
}

/**
 * Loads permission-filtered navigation, session outline, lab tools, and search
 * items for the Scientific Studio V3.1 shell. Returns null for signed-out or
 * non-member visitors so zero class metadata is ever leaked outside enrolled accounts.
 */
export async function loadStudioShell(offeringId: string): Promise<StudioShellData | null> {
  const check = await getClassViewer(offeringId);
  if (check.status !== 'ok') return null;

  const now = new Date();
  const staff = check.viewer.role === 'staff';
  const [home, activities, offeringMeta, myProject, labTools, latestBoard] = await Promise.all([
    loadClassHome(offeringId, check.viewer.role, now),
    loadActivitySummaries(offeringId, check.viewer, now),
    privacyDb.offering.findUnique({
      where: { id: offeringId },
      select: { buildersInviteOpenAt: true, todaySessionId: true },
    }),
    check.viewer.role === 'learner'
      ? buildersDb.showcaseProject.findUnique({
          where: { offeringId_ownerKey: { offeringId, ownerKey: projectOwnerKey(check.viewer) } },
          select: { id: true },
        })
      : null,
    loadLabTools(offeringId, check.user.id, staff),
    privacyDb.boardSession.findFirst({
      where: { offeringId },
      orderBy: { updatedAt: 'desc' },
      select: { quizActivity: { select: { sessionId: true } } },
    }),
  ]);

  const buildersOpen = Boolean(offeringMeta?.buildersInviteOpenAt);
  const buildersShow = staff || buildersOpen || Boolean(myProject);
  const todayResolved = resolveTodaySession(
    home.sessions,
    activities,
    offeringMeta?.todaySessionId ?? null,
    now,
    latestBoard?.quizActivity?.sessionId ?? null,
  );
  const todaySession = home.sessions.find((s) => s.id === todayResolved.sessionId) ?? null;

  const toMat = (m: (typeof home.general)[number]): StudioOutlineMaterial => ({
    id: m.id,
    kind: m.kind,
    titleEn: m.titleEn,
    titleFr: m.titleFr,
    canOpen: m.canOpen,
    externalUrl: m.externalUrl,
  });

  const toAct = (a: (typeof activities)[number]): StudioOutlineActivity => ({
    id: a.id,
    kind: a.kind,
    titleEn: a.titleEn,
    titleFr: a.titleFr,
    visible: a.visible,
  });

  const sessions: StudioOutlineSession[] = home.sessions.map((s) => {
    const endMs = s.startsAt ? new Date(s.startsAt).getTime() + SESSION_LENGTH_MS : null;
    const isNext = todaySession?.id === s.id;
    const isPast =
      !isNext &&
      (endMs !== null
        ? endMs <= now.getTime()
        : todaySession !== null && s.number < todaySession.number);
    return {
      id: s.id,
      number: s.number,
      titleEn: s.titleEn,
      titleFr: s.titleFr,
      startsAt: s.startsAt,
      isNext,
      isPast,
      materials: s.materials.map(toMat),
      activities: activities.filter((a) => a.sessionId === s.id).map(toAct),
    };
  });

  let resumeWork: StudioResumeItem | null = null;
  if (check.viewer.role === 'learner') {
    const inProgress = activities
      .filter((a) => a.visible && a.window === 'open' && a.myStatus === 'in-progress')
      .sort((a, b) => {
        const ta = a.myLastSavedAt ? new Date(a.myLastSavedAt).getTime() : 0;
        const tb = b.myLastSavedAt ? new Date(b.myLastSavedAt).getTime() : 0;
        return tb - ta;
      });
    const pick =
      inProgress[0] ??
      activities.find(
        (a) =>
          a.visible &&
          a.window === 'open' &&
          a.sessionId === todayResolved.sessionId &&
          a.myStatus !== 'submitted' &&
          a.myStatus !== 'late',
      ) ??
      activities.find(
        (a) =>
          a.visible &&
          a.window === 'open' &&
          a.myStatus !== 'submitted' &&
          a.myStatus !== 'late',
      ) ??
      null;
    if (pick) {
      const sess = home.sessions.find((s) => s.id === pick.sessionId) ?? null;
      resumeWork = {
        id: pick.id,
        titleEn: pick.titleEn,
        titleFr: pick.titleFr,
        href: `/workspace-q/${offeringId}/activities/${pick.id}`,
        sessionNumber: sess?.number ?? null,
        inProgress: pick.myStatus === 'in-progress',
      };
    }
  }

  const byId = new Map(labTools.tools.map((t) => [t.id, t]));
  const pinnedSet = new Set(labTools.pinnedIds);
  const orderedTools: StudioToolItem[] = [];
  for (const id of labTools.pinnedIds) {
    const t = byId.get(id);
    if (t) {
      orderedTools.push({
        id: t.id,
        label: t.name,
        url: t.url,
        scope: t.scope,
        kind: t.kind,
        pinned: true,
        sessionNumber: t.sessionNumber,
        note: t.note,
      });
    }
  }
  for (const t of labTools.tools) {
    if (!pinnedSet.has(t.id)) {
      orderedTools.push({
        id: t.id,
        label: t.name,
        url: t.url,
        scope: t.scope,
        kind: t.kind,
        pinned: false,
        sessionNumber: t.sessionNumber,
        note: t.note,
      });
    }
  }

  return {
    offering: check.offering,
    role: check.viewer.role,
    buildersShow,
    todaySessionId: todayResolved.sessionId,
    resumeWork,
    tools: orderedTools,
    labTools,
    sessions,
    generalMaterials: home.general.map(toMat),
    generalActivities: activities.filter((a) => a.sessionId === null).map(toAct),
  };
}
