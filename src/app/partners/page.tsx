import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getLang } from '@/lib/lang-server';
import { logVisit, partnerProjects, partnerRequests, partnerViewer, talent } from '@/lib/partners-server';
import PartnerView from '@/components/partners/PartnerView';

const COPY = {
  en: {
    meta: 'Partner view · Quanta Foundry',
    title: 'This page is for Quanta Foundry partners',
    body: 'If Quanta Foundry invited you, sign in with the Google account of the email address you gave us.',
    other: 'Sign in with another account',
    contact: 'Not a partner yet? Write to contact@quantafoundry.com.',
  },
  fr: {
    meta: 'Espace partenaires · Quanta Foundry',
    title: 'Cette page est réservée aux partenaires de Quanta Foundry',
    body: 'Si Quanta Foundry vous a invité, connectez-vous avec le compte Google de l’adresse e-mail que vous nous avez donnée.',
    other: 'Se connecter avec un autre compte',
    contact: 'Pas encore partenaire ? Écrivez à contact@quantafoundry.com.',
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return { title: COPY[await getLang()].meta, robots: { index: false, follow: false } };
}

export const dynamic = 'force-dynamic';

/** Partners (invited by email) see students open to opportunities and ask to meet them. */
export default async function PartnersPage() {
  const v = await partnerViewer();
  if (!v) redirect(`/workspace-q/signin?callbackUrl=${encodeURIComponent('/partners')}`);
  if (!v.partner && !v.admin) {
    const c = COPY[await getLang()];
    return (
      <div className="flex min-h-screen items-start justify-center bg-slate-950 px-4 pt-32 text-slate-50">
        <div className="max-w-lg space-y-3 rounded-2xl border border-slate-800 bg-slate-900/60 p-8 text-center" data-testid="not-partner">
          <h1 className="text-xl font-semibold">{c.title}</h1>
          <p className="text-sm text-slate-400">{c.body}</p>
          <p className="text-sm">
            <Link href={`/workspace-q/signin?callbackUrl=${encodeURIComponent('/partners')}`} className="text-blue-300 underline hover:text-blue-200">
              {c.other}
            </Link>
          </p>
          <p className="text-xs text-slate-500">{c.contact}</p>
        </div>
      </div>
    );
  }
  // Partners' visits are logged; an administrator looking is a preview.
  if (v.partner) await logVisit(v.partner.id);
  const [people, projects, requests] = await Promise.all([talent(), partnerProjects(), v.partner ? partnerRequests(v.partner.id) : Promise.resolve([])]);
  return <PartnerView company={v.partner?.company ?? null} preview={!v.partner} talent={people} projects={projects} requests={requests} />;
}
