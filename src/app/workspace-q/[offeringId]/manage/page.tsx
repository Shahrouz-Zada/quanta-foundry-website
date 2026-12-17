import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ArrowRight, BookOpen, FolderOpen, Rocket } from 'lucide-react';
import { BUILDERS_NAME } from '@/lib/builders';
import JoinCodeCard from '@/components/workspace/classes/JoinCodeCard';
import TeamsPanel from '@/components/workspace/files/TeamsPanel';
import ClassGuestsPanel from '@/components/workspace/classes/ClassGuestsPanel';
import RetentionCard from '@/components/workspace/privacy/RetentionCard';
import ExportCard from '@/components/workspace/classes/ExportCard';
import { classExportSizes } from '@/lib/class-export-server';
import { filesDb, getClassViewer, offeringIdForSlug } from '@/lib/workspace-files-server';
import { joinCodeStatus } from '@/lib/workspace-classes';
import { getTx } from '@/lib/lang-server';

export async function generateMetadata(): Promise<Metadata> {
  const tx = await getTx();
  return { title: `${tx('Class settings')} · Workspace Q`, robots: { index: false, follow: false } };
}

export const dynamic = 'force-dynamic';

export default async function ManageClassPage({ params }: { params: Promise<{ offeringId: string }> }) {
  const { offeringId } = await params;
  const tx = await getTx();
  const check = await getClassViewer(offeringId);

  if (check.status === 'signed-out') {
    redirect(`/workspace-q/signin?callbackUrl=${encodeURIComponent(`/workspace-q/${offeringId}/manage`)}`);
  }
  if (check.status === 'not-found') {
    const id = await offeringIdForSlug(offeringId);
    if (id) redirect(`/workspace-q/${id}/manage`);
    notFound();
  }
  if (check.status === 'not-enrolled' || check.viewer.role !== 'staff') {
    return (
      <div className="flex flex-1 items-center justify-center bg-[var(--wq-canvas)] px-4 py-16">
        <div className="max-w-md rounded-2xl border border-[var(--wq-border)] bg-[var(--wq-card)] p-8 text-center">
          <h1 className="mb-2 text-lg font-semibold text-[var(--wq-text)]">{tx('Instructors only')}</h1>
          <p className="text-sm text-[var(--wq-text-muted)]">
            {tx('This page is for the instructor of this class. If you are the instructor, sign out and sign in with the account that runs this class.')}
          </p>
        </div>
      </div>
    );
  }

  const [offering, teams, enrolments, audits, exportSizes, guests] = await Promise.all([
    filesDb.offering.findUniqueOrThrow({
      where: { id: offeringId },
      select: { id: true, name: true, joinCode: true, joinCodeExpiresAt: true, dataDeleteAfter: true, dataDeletedAt: true },
    }),
    filesDb.team.findMany({
      where: { offeringId },
      orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
      select: { id: true, name: true, members: { select: { user: { select: { id: true, name: true } } } } },
    }),
    filesDb.enrollment.findMany({
      where: { offeringId, role: 'LEARNER' },
      select: {
        createdAt: true,
        user: { select: { id: true, name: true, email: true, teamMemberships: { where: { offeringId }, select: { teamId: true } } } },
      },
    }),
    filesDb.teamAudit.findMany({ where: { offeringId }, select: { id: true, auditorTeamId: true, auditedTeamId: true } }),
    classExportSizes(offeringId),
    filesDb.classGuest.findMany({
      where: { offeringId },
      orderBy: [{ name: 'asc' }, { createdAt: 'asc' }],
      select: { id: true, name: true, email: true, teamId: true },
    }),
  ]);

  const nameOf = (u: { name: string | null; email: string }) => u.name?.trim() || u.email.split('@')[0];
  const status = joinCodeStatus(offering.joinCode, offering.joinCodeExpiresAt);

  return (
    <div className="flex-1 bg-[var(--wq-canvas)] pb-20">
      <div className="mx-auto max-w-6xl space-y-8 px-4 pt-8 sm:px-6 lg:px-8">
        <header className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--wq-accent)]">{tx('Class settings')}</p>
            <h1 className="mt-1 text-2xl font-bold text-[var(--wq-text)] sm:text-3xl">{offering.name}</h1>
            <p className="mt-1 text-sm text-[var(--wq-text-muted)]">
              {enrolments.length === 1 ? tx('1 student') : tx('{n} students', { n: enrolments.length })} ·{' '}
              {guests.length > 0 && <>{guests.length === 1 ? tx('1 not joined yet') : tx('{n} not joined yet', { n: guests.length })} ·{' '}</>}
              {tx('give students the pass code, then put them in teams.')}
            </p>
          </div>
          <div className="flex flex-wrap gap-2 self-start sm:self-auto">
          <Link
            href={`/workspace-q/${offeringId}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--wq-border)] px-3 py-1.5 text-sm font-medium text-[var(--wq-text)] hover:border-[var(--wq-border-hover)]"
          >
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            {tx('Class page')}
          </Link>
          <Link
            href={`/workspace-q/${offeringId}/files`}
            className="inline-flex items-center gap-1.5 self-start rounded-lg border border-[var(--wq-border)] px-3 py-1.5 text-sm font-medium text-[var(--wq-text)] hover:border-[var(--wq-border-hover)] sm:self-auto"
          >
            <FolderOpen className="h-4 w-4" aria-hidden="true" />
            {tx('Class files')}
          </Link>
          </div>
        </header>

        <JoinCodeCard
          offeringId={offeringId}
          code={offering.joinCode}
          status={status}
          expiresOn={offering.joinCodeExpiresAt ? offering.joinCodeExpiresAt.toISOString().slice(0, 10) : null}
        />

        <TeamsPanel
          offeringId={offeringId}
          canRemove
          audits={audits}
          teams={teams.map((t) => ({
            id: t.id,
            name: t.name,
            members: [
              ...t.members.map((m) => ({ id: m.user.id, name: m.user.name?.trim() || null })),
              ...guests.filter((g) => g.teamId === t.id).map((g) => ({ id: g.id, name: g.name, guest: true })),
            ],
          }))}
          roster={enrolments
            .map((e) => ({
              userId: e.user.id,
              name: nameOf(e.user),
              email: e.user.email,
              teamId: e.user.teamMemberships[0]?.teamId ?? null,
              joinedAt: e.createdAt.toISOString(),
            }))
            .sort((a, b) => a.name.localeCompare(b.name))}
        />

        <ClassGuestsPanel
          offeringId={offeringId}
          guests={guests}
          teams={teams.map((t) => ({ id: t.id, name: t.name }))}
          students={enrolments
            .map((e) => ({ userId: e.user.id, name: nameOf(e.user), email: e.user.email }))
            .sort((a, b) => a.name.localeCompare(b.name))}
        />

        <Link
          href={`/workspace-q/${offeringId}/builders`}
          className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--wq-border)] bg-[var(--wq-card)] p-5 hover:border-[var(--wq-accent)]"
          data-testid="manage-builders"
        >
          <span className="flex items-start gap-3">
            <Rocket className="mt-0.5 h-5 w-5 shrink-0 text-[var(--wq-accent)]" aria-hidden="true" />
            <span>
              <span className="block font-semibold text-[var(--wq-text)]">{BUILDERS_NAME}</span>
              <span className="mt-1 block text-sm text-[var(--wq-text-muted)]">
                {tx('End of the course: open the invitation to stay in touch, show it on the projector, and review the teams’ project pages.')}
              </span>
            </span>
          </span>
          <ArrowRight className="h-5 w-5 shrink-0 text-[var(--wq-text-muted)]" aria-hidden="true" />
        </Link>

        <ExportCard offeringId={offeringId} sizes={exportSizes} deleteAfter={offering.dataDeleteAfter?.toISOString() ?? null} />
        <RetentionCard
          offeringId={offeringId}
          className={offering.name}
          deleteAfter={offering.dataDeleteAfter?.toISOString() ?? null}
          deletedAt={offering.dataDeletedAt?.toISOString() ?? null}
          students={enrolments.length}
        />
      </div>
    </div>
  );
}
