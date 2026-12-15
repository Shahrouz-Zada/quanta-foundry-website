import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import ClassHome from '@/components/workspace/class/ClassHome';
import { getClassViewer, studentFilesToken, offeringIdForSlug } from '@/lib/workspace-files-server';
import { loadClassHome } from '@/lib/workspace-materials-server';
import { loadActivitySummaries } from '@/lib/workspace-activities-server';
import NotInClass from './NotInClass';
import RetentionNotice from '@/components/workspace/privacy/RetentionNotice';
import { privacyDb } from '@/lib/privacy-server';
import { getTx } from '@/lib/lang-server';
import { buildersDb, projectOwnerKey } from '@/lib/builders-server';
import { resolveTodaySession } from '@/lib/today-session';
import { loadActiveAnnouncementCard } from '@/lib/community-server';

export async function generateMetadata(): Promise<Metadata> {
  const tx = await getTx();
  return { title: `${tx('Class')} · Workspace Q`, robots: { index: false, follow: false } };
}

export const dynamic = 'force-dynamic';

export default async function ClassHomePage({
  params,
  searchParams,
}: {
  params: Promise<{ offeringId: string }>;
  searchParams: Promise<{ view?: string }>;
}) {
  const { offeringId } = await params;
  const { view } = await searchParams;
  const check = await getClassViewer(offeringId);
  if (check.status === 'signed-out') {
    redirect(`/workspace-q/signin?callbackUrl=${encodeURIComponent(`/workspace-q/${offeringId}`)}`);
  }
  if (check.status === 'not-found') {
    const id = await offeringIdForSlug(offeringId);
    if (id) redirect(`/workspace-q/${id}`);
    notFound();
  }
  if (check.status === 'not-enrolled') return <NotInClass email={check.email} />;

  const now = new Date();
  const [data, activities, retention, myProject, latestBoard, communityCard] = await Promise.all([
    loadClassHome(offeringId, check.viewer.role, now),
    loadActivitySummaries(offeringId, check.viewer, now),
    privacyDb.offering.findUniqueOrThrow({
      where: { id: offeringId },
      select: {
        dataDeleteAfter: true,
        dataDeletedAt: true,
        buildersInviteOpenAt: true,
        todaySessionId: true,
      },
    }),
    check.viewer.role === 'learner'
      ? buildersDb.showcaseProject.findUnique({
          where: { offeringId_ownerKey: { offeringId, ownerKey: projectOwnerKey(check.viewer) } },
          select: { id: true },
        })
      : null,
    privacyDb.boardSession.findFirst({
      where: { offeringId },
      orderBy: { updatedAt: 'desc' },
      select: { quizActivity: { select: { sessionId: true } } },
    }),
    loadActiveAnnouncementCard(),
  ]);
  // Q Builders: staff always; students while the invitation is open or once they have a project page.
  const buildersOpen = Boolean(retention.buildersInviteOpenAt);
  const builders = { open: buildersOpen, show: check.viewer.role === 'staff' || buildersOpen || Boolean(myProject) };
  const todayResolved = resolveTodaySession(
    data.sessions,
    activities,
    retention.todaySessionId,
    now,
    latestBoard?.quizActivity?.sessionId ?? null,
  );

  return (
    <>
      {!retention.dataDeletedAt && (
        <RetentionNotice
          offeringId={offeringId}
          staff={check.viewer.role === 'staff'}
          deleteAfter={retention.dataDeleteAfter?.toISOString() ?? null}
        />
      )}
      <ClassHome
        offering={check.offering}
        staff={check.viewer.role === 'staff'}
        data={data}
        activities={activities}
        nextSessionId={todayResolved.sessionId}
        pinnedTodaySessionId={retention.todaySessionId}
        todayMode={todayResolved.mode}
        initialView={view === 'plan' ? 'plan' : 'today'}
        storageConnected={Boolean(studentFilesToken())}
        builders={builders}
        communityCard={communityCard}
      />
    </>
  );
}
