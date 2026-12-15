import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import ManageCommunity from '@/components/community/ManageCommunity';
import { communityViewer, loadCommunityAdmin } from '@/lib/community-server';

export const metadata: Metadata = {
  title: 'Manage Community · Quanta Foundry',
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

export default async function ManageCommunityPage() {
  const viewer = await communityViewer();
  if (!viewer) {
    redirect(`/workspace-q/signin?callbackUrl=${encodeURIComponent('/community/manage')}`);
  }
  if (!viewer.admin) {
    notFound();
  }
  const dashboard = await loadCommunityAdmin();
  return <ManageCommunity dashboard={dashboard} />;
}
