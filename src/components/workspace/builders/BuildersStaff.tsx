'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Award, Download, ExternalLink, EyeOff, Handshake, MessageSquareWarning, Projector, Rocket, Send, Star } from 'lucide-react';
import { reviewProject, setBuildersInvite, setFeatured, unpublish } from '@/app/workspace-q/classes/builders-actions';
import { useTranslation, useTx } from '@/lib/i18n';
import { AWARD_KINDS, awardLabel, type AwardKind } from '@/lib/certificates';
import { setProjectAward } from '@/app/workspace-q/classes/certificates-actions';
import type { CertificateView } from '@/lib/certificates-server';
import CertificatesPanel from './CertificatesPanel';
import { cn } from '@/lib/utils';
import { BUILDERS_NAME } from '@/lib/builders';
import type { ProjectView } from '@/lib/builders-server';
import { Button, ErrorText, fieldClass, useAction } from '@/components/workspace/files/ui';
import { StatusChip } from './StatusChip';
import WorkspaceProjectShare from './WorkspaceProjectShare';

/** Staff: the end-of-course invitation and the review of the class's project pages. */
export default function BuildersStaff({
  offeringId,
  className,
  inviteOpen,
  optedIn,
  projects,
  students = [],
  certificates = [],
  projectToIssue = 0,
  admin = false,
}: {
  offeringId: string;
  className: string;
  inviteOpen: boolean;
  optedIn: number;
  projects: ProjectView[];
  /** The class's students, for course certificates */
  students?: { id: string; name: string }[];
  certificates?: CertificateView[];
  /** Members named on published pages who have no project certificate yet */
  projectToIssue?: number;
  /** Platform administrators also manage partners */
  admin?: boolean;
}) {
  const tx = useTx();
  const waiting = projects.filter((p) => p.status === 'submitted');
  // Who holds each award of the class
  const holders: Partial<Record<AwardKind, ProjectView>> = {};
  for (const p of projects) for (const k of p.awards) holders[k as AwardKind] = p;
  const others = projects.filter((p) => p.status !== 'submitted');
  return (
    <div className="flex-1 bg-[var(--wq-canvas)] pb-20">
      <div className="mx-auto max-w-6xl space-y-8 px-4 pt-8 sm:px-6 lg:px-8">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--wq-accent)]">{className}</p>
            <h1 className="mt-1 flex items-center gap-2 text-2xl font-bold text-[var(--wq-text)] sm:text-3xl">
              <Rocket className="h-7 w-7 text-[var(--wq-accent)]" aria-hidden="true" />
              {BUILDERS_NAME}
            </h1>
          </div>
          <div className="flex flex-wrap gap-2 self-start sm:self-auto">
            {admin && (
              <Link
                href="/partners/manage"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--wq-border)] px-3 py-1.5 text-sm font-medium text-[var(--wq-text)] hover:border-[var(--wq-border-hover)]"
                data-testid="partners-link"
              >
                <Handshake className="h-4 w-4" aria-hidden="true" />
                {tx('Partners')}
              </Link>
            )}
            <Link
              href="/builders"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--wq-border)] px-3 py-1.5 text-sm font-medium text-[var(--wq-text)] hover:border-[var(--wq-border-hover)]"
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              {tx('Public page')}
            </Link>
          </div>
        </header>

        <InviteCard offeringId={offeringId} open={inviteOpen} optedIn={optedIn} />

        <section aria-labelledby="review-title" className="space-y-3">
          <h2 id="review-title" className="text-sm font-semibold uppercase tracking-wide text-[var(--wq-text-muted)]">
            {tx('Project pages')}
            {waiting.length > 0 && (
              <span className="ml-2 rounded-full bg-[var(--wq-accent)] px-2 py-0.5 text-[10px] text-white">{tx('{n} to review', { n: waiting.length })}</span>
            )}
          </h2>
          {projects.length === 0 ? (
            <p className="rounded-xl bg-[var(--wq-card)] p-4 text-sm text-[var(--wq-text-muted)]">
              {tx('No project page yet. Teams prepare theirs from the invitation on the class page.')}
            </p>
          ) : (
            <ul className="space-y-4">
              {[...waiting, ...others].map((p) => (
                <ProjectCard key={p.id} project={p} holders={holders} />
              ))}
            </ul>
          )}
        </section>

        <CertificatesPanel offeringId={offeringId} students={students} certificates={certificates} projectToIssue={projectToIssue} />
      </div>
    </div>
  );
}

function InviteCard({ offeringId, open, optedIn }: { offeringId: string; open: boolean; optedIn: number }) {
  const tx = useTx();
  const router = useRouter();
  const toggle = useAction();
  const link =
    'inline-flex items-center gap-1.5 rounded-lg border border-[var(--wq-border)] px-3 py-1.5 text-sm font-medium text-[var(--wq-text)] hover:border-[var(--wq-accent)]';
  return (
    <section className="space-y-3 rounded-2xl border border-[var(--wq-border)] bg-[var(--wq-card)] p-5" data-testid="invite-card">
      <div>
        <h2 className="font-semibold text-[var(--wq-text)]">{tx('End-of-course invitation')}</h2>
        <p className="mt-1 text-sm text-[var(--wq-text-muted)]">
          {open
            ? tx('Open: students see the invitation on the class page and can answer it. Show the QR code on the projector so they answer on their phones.')
            : tx('When the course ends, open the invitation: students choose whether to stay in touch, and teams prepare their project page.')}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant={open ? 'secondary' : 'primary'}
          pending={toggle.pending}
          onClick={() => toggle.run(() => setBuildersInvite({ offeringId, open: !open }), () => router.refresh())}
          data-testid="invite-toggle"
        >
          {open ? tx('Close the invitation') : tx('Open the invitation')}
        </Button>
        {open && (
          <Link href={`/workspace-q/${offeringId}/builders/invite`} className={link} data-testid="invite-projector">
            <Projector className="h-4 w-4" aria-hidden="true" />
            {tx('Show on the projector')}
          </Link>
        )}
        <a href={`/api/workspace-q/classes/${offeringId}/builders`} className={link} data-testid="opted-csv">
          <Download className="h-4 w-4" aria-hidden="true" />
          {tx('Students who opted in (CSV)')}{' '}
          <span className="font-normal text-[var(--wq-text-muted)]" data-testid="opted-count">
            ({optedIn})
          </span>
        </a>
      </div>
      <ErrorText>{toggle.error}</ErrorText>
      <p className="text-xs text-[var(--wq-text-muted)]">
        {tx('The list shows each student’s choices. Use it only for what they chose: news to those who asked for news; partners only for those open to opportunities.')}
      </p>
    </section>
  );
}

function ProjectCard({ project: p, holders }: { project: ProjectView; holders: Partial<Record<AwardKind, ProjectView>> }) {
  const tx = useTx();
  const { lang } = useTranslation();
  const router = useRouter();
  const act = useAction();
  const [asking, setAsking] = useState(false);
  const [note, setNote] = useState('');
  const [confirmUnpublish, setConfirmUnpublish] = useState(false);
  const named = p.credits.filter((c) => c.named);
  const done = () => {
    setAsking(false);
    setNote('');
    setConfirmUnpublish(false);
    router.refresh();
  };
  const answer = (c: ProjectView['credits'][number]) =>
    c.named === null ? tx('hasn’t answered yet') : c.named ? (c.nameStyle === 'first' ? tx('named (first name)') : tx('named')) : tx('not named');
  const links = [
    [tx('Demo video'), p.demoUrl],
    [tx('Live app'), p.liveUrl],
    [tx('Code'), p.repoUrl],
  ].filter(([, u]) => u);

  return (
    <li
      className={cn('space-y-3 rounded-2xl border bg-[var(--wq-card)] p-4 sm:p-5', p.status === 'submitted' ? 'border-[var(--wq-accent)]' : 'border-[var(--wq-border)]')}
      data-testid="staff-project"
      data-title={p.title}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--wq-text-muted)]">{p.ownerLabel}</p>
          <h3 className="text-lg font-semibold text-[var(--wq-text)]">{p.title || tx('(no title yet)')}</h3>
          {p.pitch && <p className="text-sm text-[var(--wq-text-muted)]">{p.pitch}</p>}
        </div>
        <StatusChip project={p} />
      </div>

      {p.problem && (
        <details className="text-sm text-[var(--wq-text)]">
          <summary className="cursor-pointer text-[var(--wq-accent)]">{tx('Read the description')}</summary>
          <p className="mt-2 whitespace-pre-wrap">{p.problem}</p>
        </details>
      )}
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {links.map(([label, url]) => (
          <a key={label} href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[var(--wq-accent)] hover:underline">
            {label}
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        ))}
        {p.images.length > 0 && (
          <span className="text-[var(--wq-text-muted)]">
            {tx('Images:')} {p.images.map((i) => i.fileName).join(', ')}
          </span>
        )}
        {p.tags.length > 0 && <span className="text-[var(--wq-text-muted)]">{p.tags.join(' · ')}</span>}
      </div>

      <div className="rounded-lg bg-[var(--wq-canvas-alt)] p-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--wq-text-muted)]">{tx('Members')}</p>
        <ul className="mt-1 space-y-1 text-sm" data-testid="staff-credits">
          {p.credits.map((c) => (
            <li key={c.userId} className="text-[var(--wq-text)]">
              {c.name} <span className="text-[var(--wq-text-muted)]">· {answer(c)}</span>
              {c.note && (
                <span className="mt-0.5 flex items-start gap-1 text-amber-800" data-testid="member-note">
                  <MessageSquareWarning className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    <strong>{tx('Private note:')}</strong> {c.note}
                  </span>
                </span>
              )}
            </li>
          ))}
        </ul>
      </div>

      {p.status === 'changes' && p.reviewNote && (
        <p className="text-sm text-[var(--wq-text-muted)]">
          <strong>{tx('You asked:')}</strong> {p.reviewNote}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {p.status === 'submitted' && (
          <>
            <Button
              variant="primary"
              pending={act.pending && !asking}
              disabled={named.length === 0}
              onClick={() => act.run(() => reviewProject({ projectId: p.id!, decision: 'publish' }), done)}
              data-testid="publish"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              {p.publishedAt ? tx('Publish the changes') : tx('Publish')}
            </Button>
            {!asking && (
              <Button onClick={() => setAsking(true)} data-testid="ask-changes">
                {tx('Ask for changes')}
              </Button>
            )}
          </>
        )}
        {p.publishedAt && p.slug && (
          <>
            <Link href={`/builders/${p.slug}`} className="inline-flex items-center gap-1 text-sm font-medium text-[var(--wq-accent)] hover:underline">
              {tx('See the public page')}
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <WorkspaceProjectShare slug={p.slug} />
            <Button size="sm" pending={act.pending} onClick={() => act.run(() => setFeatured({ projectId: p.id!, featured: !p.featured }), done)} data-testid="feature">
              <Star className="h-3.5 w-3.5" aria-hidden="true" />
              {p.featured ? tx('Remove Featured') : tx('Feature')}
            </Button>
            {!confirmUnpublish && (
              <Button size="sm" variant="ghost" onClick={() => setConfirmUnpublish(true)} data-testid="unpublish">
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                {tx('Unpublish')}
              </Button>
            )}
          </>
        )}
      </div>
      {p.publishedAt && (
        <div className="flex flex-wrap items-center gap-1.5" data-testid="awards">
          <span className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-[var(--wq-text-muted)]">
            <Award className="h-3.5 w-3.5" aria-hidden="true" />
            {tx('Awards')}
          </span>
          {AWARD_KINDS.map((k) => {
            const holder = holders[k];
            const mine = holder?.id === p.id;
            return (
              <button
                key={k}
                type="button"
                aria-pressed={mine}
                disabled={act.pending}
                onClick={() => act.run(() => setProjectAward({ projectId: p.id!, kind: k, on: !mine }), done)}
                className={cn(
                  'rounded-full border px-2.5 py-0.5 text-xs font-medium disabled:opacity-50',
                  mine ? 'border-amber-400 bg-amber-100 text-amber-900' : 'border-[var(--wq-border)] text-[var(--wq-text-muted)] hover:border-[var(--wq-border-hover)]',
                )}
                title={holder && !mine ? tx('Now given to {project}: click to move it here', { project: holder.title }) : undefined}
                data-testid="award-chip"
                data-kind={k}
              >
                {awardLabel(k, lang)}
                {holder && !mine && <span className="text-[var(--wq-text-subtle)]"> · {holder.ownerLabel}</span>}
              </button>
            );
          })}
        </div>
      )}
      {p.status === 'submitted' && named.length === 0 && (
        <p className="text-xs text-amber-800">{tx('Nobody in the team has agreed to be named yet: the page can’t be published.')}</p>
      )}
      {asking && (
        <div className="space-y-2">
          <label className="block text-sm font-medium text-[var(--wq-text)]">
            {tx('What should the team change?')}
            <textarea className={cn(fieldClass, 'mt-1 min-h-20 w-full')} value={note} maxLength={2000} onChange={(e) => setNote(e.target.value)} data-testid="changes-note" />
          </label>
          <div className="flex gap-2">
            <Button variant="primary" pending={act.pending} disabled={!note.trim()} onClick={() => act.run(() => reviewProject({ projectId: p.id!, decision: 'changes', note }), done)} data-testid="send-changes">
              {tx('Send to the team')}
            </Button>
            <Button variant="ghost" onClick={() => setAsking(false)}>
              {tx('Cancel')}
            </Button>
          </div>
        </div>
      )}
      {confirmUnpublish && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">
          <span>{tx('Take this page off the public site? The team keeps it and can send it again.')}</span>
          <Button size="sm" variant="danger" pending={act.pending} onClick={() => act.run(() => unpublish({ projectId: p.id! }), done)} data-testid="confirm-unpublish">
            {tx('Unpublish')}
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setConfirmUnpublish(false)}>
            {tx('Cancel')}
          </Button>
        </div>
      )}
      <ErrorText>{act.error}</ErrorText>
    </li>
  );
}
