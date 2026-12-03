import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { getClassViewer, offeringIdForSlug } from '@/lib/workspace-files-server';
import { loadBoardView } from '@/lib/live-board-server';
import { parisDay } from '@/lib/live-board';
import { getTx } from '@/lib/lang-server';
import LiveBoardStaff from '@/components/workspace/board/LiveBoardStaff';
import LiveBoardStudent from '@/components/workspace/board/LiveBoardStudent';
import NotInClass from '../NotInClass';

export async function generateMetadata(): Promise<Metadata> {
  const tx = await getTx();
  return { title: `${tx('Live board')} · Workspace Q`, robots: { index: false, follow: false } };
}

export const dynamic = 'force-dynamic';

/** The live session board: staff run and project it; students follow it on their devices. */
export default async function LiveBoardPage({ params }: { params: Promise<{ offeringId: string }> }) {
  const { offeringId } = await params;
  const check = await getClassViewer(offeringId);
  if (check.status === 'signed-out') {
    redirect(`/workspace-q/signin?callbackUrl=${encodeURIComponent(`/workspace-q/${offeringId}/board`)}`);
  }
  if (check.status === 'not-found') {
    const id = await offeringIdForSlug(offeringId);
    if (id) redirect(`/workspace-q/${id}/board`);
    notFound();
  }
  if (check.status === 'not-enrolled') return <NotInClass email={check.email} />;

  const view = await loadBoardView(check.offering.id, parisDay(), check.viewer);
  return check.viewer.role === 'staff' ? (
    <LiveBoardStaff offeringId={check.offering.id} className={check.offering.name} initial={view} />
  ) : (
    <LiveBoardStudent offeringId={check.offering.id} className={check.offering.name} initial={view} />
  );
}
