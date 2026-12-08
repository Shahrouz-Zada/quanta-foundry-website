import type { Metadata } from 'next';
import { DARK_WQ_VARS } from '@/components/partners/darkVars';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Download } from 'lucide-react';
import { auth } from '@/auth';
import { privacyDb } from '@/lib/privacy-server';
import { isPlatformAdmin } from '@/lib/courses';
import { retentionStatus } from '@/lib/privacy';
import DeleteAccount from '@/components/workspace/privacy/DeleteAccount';
import { getLang } from '@/lib/lang-server';
import { BUILDERS_NAME } from '@/lib/builders';
import { loadChoices, myPublicCredits } from '@/lib/builders-server';
import ChoicesForm from '@/components/workspace/builders/ChoicesForm';
import RemoveMyName from '@/components/workspace/builders/RemoveMyName';
import WorkspaceProjectShare from '@/components/workspace/builders/WorkspaceProjectShare';
import MyCertificates from '@/components/workspace/builders/MyCertificates';
import { myCertificates } from '@/lib/certificates-server';
import { SITE_URL } from '@/lib/constants';
import { loadProfile, partnerViewer, studentRequests, talent } from '@/lib/partners-server';
import { MyMeetRequests, MyPartnerProfile } from '@/components/partners/MyPartnerProfile';

const COPY = {
  en: {
    meta: 'My data · Workspace Q',
    title: 'My data',
    signedIn: 'Signed in as',
    unnamed: 'Unnamed',
    how: 'How your data is handled',
    classes: 'Your classes',
    none: 'You are not in any class.',
    roles: { INSTRUCTOR: 'Instructor', OBSERVER: 'Observer', LEARNER: 'Student' } as Record<string, string>,
    joined: (d: string) => `joined ${d}`,
    unset: 'deletion date not set yet',
    wasDeleted: (d: string) => `student data was deleted on ${d}`,
    willDelete: (d: string) => `student data will be deleted on ${d}`,
    download: 'Download my work',
    zipNote: 'A ZIP with your files (and their earlier versions), your team’s files, your answers and the messages you wrote.',
    deleteTitle: 'Delete my account',
    staffNote: 'Instructor and administrator accounts can’t be deleted here, because classes depend on them. To delete a class’s student data, use its Class settings.',
    builders: `${BUILDERS_NAME}: staying in touch`,
    pages: 'Your name on public project pages',
    pagesNote: 'You can take your name off a page at any time. The page stays, without your name.',
    certificates: 'Your certificates',
    partnerProfile: 'Your profile for partners',
    meetRequests: 'Partners who would like to meet you',
    partnerView: 'Open the partner view',
  },
  fr: {
    meta: 'Mes données · Workspace Q',
    title: 'Mes données',
    signedIn: 'Connecté en tant que',
    unnamed: 'Sans nom',
    how: 'Comment vos données sont traitées',
    classes: 'Vos classes',
    none: 'Vous n’êtes inscrit dans aucune classe.',
    roles: { INSTRUCTOR: 'Enseignant', OBSERVER: 'Observateur', LEARNER: 'Étudiant' } as Record<string, string>,
    joined: (d: string) => `inscrit le ${d}`,
    unset: 'date de suppression pas encore fixée',
    wasDeleted: (d: string) => `les données des étudiants ont été supprimées le ${d}`,
    willDelete: (d: string) => `les données des étudiants seront supprimées le ${d}`,
    download: 'Télécharger mon travail',
    zipNote: 'Un ZIP avec vos fichiers (et leurs versions précédentes), les fichiers de votre équipe, vos réponses et les messages que vous avez écrits.',
    deleteTitle: 'Supprimer mon compte',
    staffNote: 'Les comptes enseignant et administrateur ne peuvent pas être supprimés ici, car des classes en dépendent. Pour supprimer les données des étudiants d’une classe, utilisez ses paramètres.',
    builders: `${BUILDERS_NAME} : garder le contact`,
    pages: 'Votre nom sur les pages de projets publiques',
    pagesNote: 'Vous pouvez retirer votre nom d’une page à tout moment. La page reste, sans votre nom.',
    certificates: 'Vos certificats',
    partnerProfile: 'Votre profil pour les partenaires',
    meetRequests: 'Des partenaires aimeraient vous rencontrer',
    partnerView: 'Ouvrir l’espace partenaires',
  },
};

export async function generateMetadata(): Promise<Metadata> {
  return { title: COPY[await getLang()].meta, robots: { index: false, follow: false } };
}

export const dynamic = 'force-dynamic';

/** "My data": download your work per class, see when each class's data is deleted, delete your account. */
export default async function MyDataPage() {
  const session = await auth();
  if (!session?.user?.id) redirect(`/workspace-q/signin?callbackUrl=${encodeURIComponent('/workspace-q/account')}`);
  const user = await privacyDb.user.findUnique({
    where: { id: session.user.id },
    select: {
      name: true,
      email: true,
      globalRole: true,
      deletedAt: true,
      enrollments: {
        orderBy: { createdAt: 'desc' },
        select: { role: true, createdAt: true, offering: { select: { id: true, name: true, dataDeleteAfter: true, dataDeletedAt: true } } },
      },
    },
  });
  if (!user || user.deletedAt) redirect(`/workspace-q/signin?callbackUrl=${encodeURIComponent('/workspace-q/account')}`);
  const staff = isPlatformAdmin(user) || user.enrollments.some((e) => e.role === 'INSTRUCTOR');
  const [choices, credits, certificates, profile, preview, meetRequests, viewer] = await Promise.all([
    loadChoices(session.user.id),
    myPublicCredits(session.user.id),
    myCertificates(session.user.id),
    loadProfile(session.user.id),
    talent(session.user.id),
    studentRequests(session.user.id),
    partnerViewer(),
  ]);
  const lang = await getLang();
  const c = COPY[lang];
  const day = (d: Date) => d.toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' });

  return (
    <div className="flex min-h-screen justify-center bg-slate-950 px-4 py-24 text-slate-50" style={DARK_WQ_VARS}>
      <div className="w-full max-w-2xl space-y-8">
        <header className="space-y-1">
          <h1 className="text-2xl font-semibold">{c.title}</h1>
          <p className="text-sm text-slate-400">
            {c.signedIn} <strong className="text-slate-200">{user.name ?? c.unnamed}</strong> ({user.email}).{' '}
            <Link href="/workspace-q/privacy" className="underline hover:text-slate-200">
              {c.how}
            </Link>
          </p>
        </header>

        {(viewer?.partner || viewer?.admin) && (
          <p>
            <Link href="/partners" className="inline-flex items-center rounded-md border border-amber-400/40 px-3 py-2 text-sm font-medium text-amber-200 hover:border-amber-300" data-testid="partner-view-link">
              {c.partnerView}
            </Link>
          </p>
        )}

        <section aria-labelledby="classes-heading" className="space-y-3">
          <h2 id="classes-heading" className="text-sm font-semibold uppercase tracking-wide text-slate-400">
            {c.classes}
          </h2>
          {user.enrollments.length === 0 ? (
            <p className="rounded-lg border border-slate-800 p-4 text-sm text-slate-400">{c.none}</p>
          ) : (
            <ul className="space-y-2">
              {user.enrollments.map((e) => {
                const status = retentionStatus(e.offering.dataDeleteAfter, e.offering.dataDeletedAt);
                return (
                  <li key={e.offering.id} data-testid="my-class" className="flex flex-col gap-3 rounded-lg border border-slate-800 bg-slate-900/60 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <Link href={`/workspace-q/${e.offering.id}`} className="font-semibold text-slate-100 hover:underline">
                        {e.offering.name}
                      </Link>
                      <p className="text-xs text-slate-400">
                        {c.roles[e.role] ?? e.role} · {c.joined(day(e.createdAt))}
                        {' · '}
                        {status.state === 'unset'
                          ? c.unset
                          : status.state === 'deleted'
                            ? c.wasDeleted(day(status.on))
                            : c.willDelete(day(status.on))}
                      </p>
                    </div>
                    {e.role !== 'INSTRUCTOR' && !staff && (
                      <a
                        href={`/api/workspace-q/classes/${e.offering.id}/my-data`}
                        className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700"
                      >
                        <Download className="h-4 w-4" aria-hidden="true" />
                        {c.download}
                      </a>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          {!staff && user.enrollments.length > 0 && (
            <p className="text-xs text-slate-500">
              {c.zipNote}
            </p>
          )}
        </section>

        {certificates.length > 0 && (
          <section aria-labelledby="certs-heading" className="space-y-3">
            <h2 id="certs-heading" className="text-sm font-semibold uppercase tracking-wide text-slate-400">
              {c.certificates}
            </h2>
            <MyCertificates certificates={certificates} siteUrl={SITE_URL} />
          </section>
        )}

        {!staff && !viewer?.partner && (
          <section aria-labelledby="builders-heading" className="space-y-3">
            <h2 id="builders-heading" className="text-sm font-semibold uppercase tracking-wide text-slate-400">
              {c.builders}
            </h2>
            <ChoicesForm offeringId={null} initial={choices} tone="dark" />
          </section>
        )}

        {!staff && !viewer?.partner && (
          <section aria-labelledby="partner-heading" className="space-y-3">
            <h2 id="partner-heading" className="text-sm font-semibold uppercase tracking-wide text-slate-400">
              {c.partnerProfile}
            </h2>
            <MyPartnerProfile
              open={choices.opportunities}
              keepAccount={choices.keepAccount}
              initial={{
                headline: profile?.headline ?? '',
                lookingFor: (profile?.lookingFor ?? []) as ('internship' | 'job' | 'freelance' | 'project')[],
                availability: profile?.availability ?? '',
                location: profile?.location ?? '',
                workMode: (profile?.workMode ?? '') as '' | 'onsite' | 'remote' | 'hybrid',
                skills: profile?.skills ?? [],
                linkedinUrl: profile?.linkedinUrl ?? '',
              }}
              preview={preview[0] ?? null}
            />
          </section>
        )}

        {meetRequests.length > 0 && (
          <section aria-labelledby="meet-heading" className="space-y-3">
            <h2 id="meet-heading" className="text-sm font-semibold uppercase tracking-wide text-slate-400">
              {c.meetRequests}
            </h2>
            <MyMeetRequests requests={meetRequests} />
          </section>
        )}

        {credits.length > 0 && (
          <section aria-labelledby="pages-heading" className="space-y-3">
            <h2 id="pages-heading" className="text-sm font-semibold uppercase tracking-wide text-slate-400">
              {c.pages}
            </h2>
            <ul className="space-y-2">
              {credits.map((cr) => (
                <li key={cr.projectId} data-testid="my-credit" className="flex flex-col gap-3 rounded-lg border border-slate-800 bg-slate-900/60 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <Link href={`/builders/${cr.slug}`} className="font-semibold text-slate-100 hover:underline">
                    {cr.title}
                  </Link>
                  <div className="flex flex-wrap items-center gap-2">
                    {cr.slug && <WorkspaceProjectShare slug={cr.slug} tone="dark" />}
                    <RemoveMyName projectId={cr.projectId} />
                  </div>
                </li>
              ))}
            </ul>
            <p className="text-xs text-slate-500">{c.pagesNote}</p>
          </section>
        )}

        <section aria-labelledby="delete-heading" className="space-y-3">
          <h2 id="delete-heading" className="text-sm font-semibold uppercase tracking-wide text-slate-400">
            {c.deleteTitle}
          </h2>
          {staff ? (
            <p className="rounded-lg border border-slate-800 p-4 text-sm text-slate-400">
              {c.staffNote}
            </p>
          ) : (
            <DeleteAccount />
          )}
        </section>
      </div>
    </div>
  );
}
