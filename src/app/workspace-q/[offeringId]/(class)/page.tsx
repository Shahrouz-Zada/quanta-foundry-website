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

export async function generateMetadata(): Promise<Metadata> {
  const tx = await getTx();
  return { title: `${tx('Class')} · Workspace Q`, robots: { index: false, follow: false } };
}

export const dynamic = 'force-dynamic';

/** A session counts as "next" from 3 hours before it starts until it ends (about 3 hours after). */
const SESSION_LENGTH_MS = 3 * 60 * 60 * 1000;

export default async function ClassHomePage({ params }: { params: Promise<{ offeringId: string }> }) {
  const { offeringId } = await params;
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
  const [data, activities, retention, myProject] = await Promise.all([
    loadClassHome(offeringId, check.viewer.role, now),
    loadActivitySummaries(offeringId, check.viewer, now),
    privacyDb.offering.findUniqueOrThrow({ where: { id: offeringId }, select: { dataDeleteAfter: true, dataDeletedAt: true, buildersInviteOpenAt: true } }),
    check.viewer.role === 'learner'
      ? buildersDb.showcaseProject.findUnique({ where: { offeringId_ownerKey: { offeringId, ownerKey: projectOwnerKey(check.viewer) } }, select: { id: true } })
      : null,
  ]);
  // Q Builders: staff always; students while the invitation is open or once they have a project page.
  const buildersOpen = Boolean(retention.buildersInviteOpenAt);
  const builders = { open: buildersOpen, show: check.viewer.role === 'staff' || buildersOpen || Boolean(myProject) };
  const next = data.sessions.find((s) => s.startsAt && new Date(s.startsAt).getTime() + SESSION_LENGTH_MS > now.getTime());

  return (
    <>
    {!retention.dataDeletedAt && (
      <RetentionNotice offeringId={offeringId} staff={check.viewer.role === 'staff'} deleteAfter={retention.dataDeleteAfter?.toISOString() ?? null} />
    )}
    <ClassHome
      offering={check.offering}
      staff={check.viewer.role === 'staff'}
      data={data}
      activities={activities}
      nextSessionId={next?.id ?? null}
      storageConnected={Boolean(studentFilesToken())}
      builders={builders}
    />
    </>
  );
}
