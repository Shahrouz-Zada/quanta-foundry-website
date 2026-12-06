import 'server-only';

import { buildersDb, projectOwnerKey } from '@/lib/builders-server';
import { privacyDb } from '@/lib/privacy-server';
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
}

export interface StudioShellData {
  offering: { id: string; name: string };
  role: 'staff' | 'learner' | 'observer';
  buildersShow: boolean;
  tools: StudioToolItem[];
  sessions: StudioOutlineSession[];
  generalMaterials: StudioOutlineMaterial[];
  generalActivities: StudioOutlineActivity[];
}

/**
 * Loads permission-filtered navigation, session outline, and search items for
 * the Scientific Studio V3.1 shell. Returns null for signed-out or non-member
 * visitors so zero class metadata is ever leaked outside enrolled accounts.
 */
export async function loadStudioShell(offeringId: string): Promise<StudioShellData | null> {
  const check = await getClassViewer(offeringId);
  if (check.status !== 'ok') return null;

  const now = new Date();
  const [home, activities, offeringMeta, myProject] = await Promise.all([
    loadClassHome(offeringId, check.viewer.role, now),
    loadActivitySummaries(offeringId, check.viewer, now),
    privacyDb.offering.findUnique({
      where: { id: offeringId },
      select: { buildersInviteOpenAt: true },
    }),
    check.viewer.role === 'learner'
      ? buildersDb.showcaseProject.findUnique({
          where: { offeringId_ownerKey: { offeringId, ownerKey: projectOwnerKey(check.viewer) } },
          select: { id: true },
        })
      : null,
  ]);

  const buildersOpen = Boolean(offeringMeta?.buildersInviteOpenAt);
  const buildersShow = check.viewer.role === 'staff' || buildersOpen || Boolean(myProject);
  const nextSession = home.sessions.find(
    (s) => s.startsAt && new Date(s.startsAt).getTime() + SESSION_LENGTH_MS > now.getTime(),
  );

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
    const isNext = nextSession?.id === s.id;
    const isPast = endMs !== null ? endMs <= now.getTime() : false;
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

  return {
    offering: check.offering,
    role: check.viewer.role,
    buildersShow,
    tools: home.tools.map((t) => ({ id: t.id, label: t.label, url: t.url })),
    sessions,
    generalMaterials: home.general.map(toMat),
    generalActivities: activities.filter((a) => a.sessionId === null).map(toAct),
  };
}
