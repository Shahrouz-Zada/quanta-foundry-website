import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { adminPartners, adminRequests, partnerViewer } from '@/lib/partners-server';
import ManagePartners from '@/components/partners/ManagePartners';

export const metadata: Metadata = { title: 'Partners · Quanta Foundry', robots: { index: false, follow: false } };

export const dynamic = 'force-dynamic';

/** Administrators: partners' access, visits, and meeting requests. */
export default async function ManagePartnersPage() {
  const v = await partnerViewer();
  if (!v) redirect(`/workspace-q/signin?callbackUrl=${encodeURIComponent('/partners/manage')}`);
  if (!v.admin) notFound();
  const [partners, requests] = await Promise.all([adminPartners(), adminRequests()]);
  return <ManagePartners partners={partners} requests={requests} />;
}
