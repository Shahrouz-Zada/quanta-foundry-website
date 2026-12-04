'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Award, Search, Star } from 'lucide-react';
import { sendMeetRequest } from '@/app/workspace-q/classes/partners-actions';
import { useTranslation, useTx } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { awardLabel } from '@/lib/certificates';
import { LOOKING_FOR, MAX_MESSAGE } from '@/lib/partners';
import type { PartnerProject, PartnerRequestView, TalentView } from '@/lib/partners-server';
import { Button, ErrorText, useAction } from '@/components/workspace/files/ui';
import TalentCard from './TalentCard';
import { usePartnerLabels } from './labels';
import { DARK_WQ_VARS } from './darkVars';

/** The partner view: students open to opportunities, projects, and the partner's requests. */
export default function PartnerView({
  company,
  preview,
  talent,
  projects,
  requests,
}: {
  /** The partner's company, or null for an administrator's preview */
  company: string | null;
  preview: boolean;
  talent: TalentView[];
  projects: PartnerProject[];
  requests: PartnerRequestView[];
}) {
  const tx = useTx();
  const labels = usePartnerLabels();
  const [want, setWant] = useState<string[]>([]);
  const [q, setQ] = useState('');
  const shown = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return talent.filter((t) => {
      if (want.length && !want.some((w) => t.lookingFor.includes(w))) return false;
      const text = [t.name, t.headline, t.location, ...t.skills, ...t.projects.map((p) => p.title)].join(' ').toLowerCase();
      return words.every((w) => text.includes(w));
    });
  }, [talent, want, q]);
  const requestFor = (id: string) => requests.find((r) => r.studentId === id && (r.status === 'sent' || r.status === 'accepted'));

  return (
    <div className="flex min-h-screen justify-center bg-slate-950 px-4 pb-24 pt-24 text-slate-50 sm:px-6" style={DARK_WQ_VARS}>
      <div className="w-full max-w-6xl space-y-10">
        <header className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-300">{tx('Partner view')}{company ? ` · ${company}` : ''}</p>
          <h1 className="text-2xl font-semibold sm:text-3xl">{tx('Meet Quanta Foundry’s builders')}</h1>
          <p className="max-w-3xl text-sm text-slate-400">
            {tx('Every student below chose to be open to opportunities. To meet one, send a short message: Quanta Foundry asks the student, and introduces you if they accept. Please keep this page to yourself.')}
          </p>
          {preview && (
            <p className="rounded-lg border border-amber-400/40 bg-amber-400/10 p-3 text-sm text-amber-200" data-testid="partner-preview">
              {tx('Preview: this is what partners see. As an administrator you can’t send requests here, and your visits aren’t logged.')}
            </p>
          )}
        </header>

        <section aria-labelledby="talent-title" className="space-y-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <h2 id="talent-title" className="text-sm font-semibold uppercase tracking-wide text-slate-400">
              {tx('Students open to opportunities')} <span className="text-slate-500">({shown.length})</span>
            </h2>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="flex flex-wrap gap-1.5" role="group" aria-label={tx('Looking for')}>
                {LOOKING_FOR.map((k) => {
                  const on = want.includes(k);
                  return (
                    <button
                      key={k}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setWant(on ? want.filter((x) => x !== k) : [...want, k])}
                      className={cn('rounded-full border px-3 py-1 text-xs font-medium', on ? 'border-blue-400 bg-blue-500/20 text-blue-100' : 'border-slate-700 text-slate-300 hover:border-slate-500')}
                      data-testid="filter-looking"
                    >
                      {labels.lookingFor[k]}
                    </button>
                  );
                })}
              </div>
              <label className="relative block">
                <span className="sr-only">{tx('Search by skill, name or project')}</span>
                <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-500" aria-hidden="true" />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder={tx('Skill, name or project')}
                  className="w-full rounded-md border border-slate-700 bg-slate-900 py-2 pl-8 pr-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-blue-400 focus:outline-none sm:w-56"
                  data-testid="talent-search"
                />
              </label>
            </div>
          </div>
          {talent.length === 0 ? (
            <p className="rounded-lg border border-slate-800 p-4 text-sm text-slate-400">{tx('No student is listed yet.')}</p>
          ) : shown.length === 0 ? (
            <p className="rounded-lg border border-slate-800 p-4 text-sm text-slate-400">{tx('No student matches these filters.')}</p>
          ) : (
            <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {shown.map((t) => (
                <li key={t.userId}>
                  <TalentCard t={t}>
                    <MeetBox studentId={t.userId} name={t.name} existing={requestFor(t.userId)} disabled={preview} />
                  </TalentCard>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="projects-title" className="space-y-4">
          <h2 id="projects-title" className="text-sm font-semibold uppercase tracking-wide text-slate-400">
            {tx('Projects')}
          </h2>
          {projects.length === 0 ? (
            <p className="rounded-lg border border-slate-800 p-4 text-sm text-slate-400">{tx('No project is published yet.')}</p>
          ) : (
            <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {projects.map((p) => (
                <ProjectRow key={p.slug} p={p} />
              ))}
            </ul>
          )}
        </section>

        {!preview && (
          <section aria-labelledby="requests-title" className="space-y-3">
            <h2 id="requests-title" className="text-sm font-semibold uppercase tracking-wide text-slate-400">
              {tx('Your requests')}
            </h2>
            {requests.length === 0 ? (
              <p className="rounded-lg border border-slate-800 p-4 text-sm text-slate-400">{tx('You haven’t asked to meet anyone yet.')}</p>
            ) : (
              <ul className="divide-y divide-slate-800 rounded-lg border border-slate-800" data-testid="partner-requests">
                {requests.map((r) => (
                  <li key={r.id} className="flex flex-col gap-1 p-4 sm:flex-row sm:items-start sm:justify-between" data-testid="partner-request">
                    <div className="min-w-0">
                      <p className="font-medium text-slate-100">{r.studentName ?? tx('A student who is no longer listed')}</p>
                      <p className="line-clamp-2 text-sm text-slate-400">{r.message}</p>
                    </div>
                    <RequestStatus status={r.status} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </div>
    </div>
  );
}

function RequestStatus({ status }: { status: PartnerRequestView['status'] }) {
  const tx = useTx();
  const map = {
    sent: { text: tx('Sent: Quanta Foundry will get back to you'), cls: 'bg-blue-500/15 text-blue-200' },
    accepted: { text: tx('Accepted: Quanta Foundry will introduce you'), cls: 'bg-emerald-500/15 text-emerald-200' },
    introduced: { text: tx('Introduction made'), cls: 'bg-emerald-500/15 text-emerald-200' },
    notNow: { text: tx('Not possible this time'), cls: 'bg-slate-700/50 text-slate-300' },
  }[status];
  return (
    <span className={cn('shrink-0 self-start rounded-full px-2.5 py-0.5 text-xs font-semibold', map.cls)} data-testid="request-status">
      {map.text}
    </span>
  );
}

function MeetBox({ studentId, name, existing, disabled }: { studentId: string; name: string; existing?: PartnerRequestView; disabled: boolean }) {
  const tx = useTx();
  const router = useRouter();
  const act = useAction();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  if (existing) return <RequestStatus status={existing.status} />;
  if (!open)
    return (
      <Button variant="primary" disabled={disabled} onClick={() => setOpen(true)} data-testid="meet">
        {tx('I’d like to meet {name}', { name: name.split(' ')[0] })}
      </Button>
    );
  return (
    <div className="space-y-2">
      <label className="block text-xs font-medium text-slate-300">
        {tx('Your message (the role, the team, why this student)')}
        <textarea
          className="mt-1 min-h-24 w-full rounded-md border border-slate-700 bg-slate-950 p-2 text-sm text-slate-100 focus:border-blue-400 focus:outline-none"
          maxLength={MAX_MESSAGE}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          data-testid="meet-message"
        />
      </label>
      <div className="flex gap-2">
        <Button variant="primary" pending={act.pending} disabled={!message.trim()} onClick={() => act.run(() => sendMeetRequest({ studentId, message }), () => router.refresh())} data-testid="meet-send">
          {tx('Send to Quanta Foundry')}
        </Button>
        <Button variant="ghost" onClick={() => setOpen(false)}>
          {tx('Cancel')}
        </Button>
      </div>
      <ErrorText>{act.error}</ErrorText>
    </div>
  );
}

function ProjectRow({ p }: { p: PartnerProject }) {
  const tx = useTx();
  const { lang } = useTranslation();
  return (
    <li className="flex flex-col gap-2 rounded-xl border border-slate-800 bg-slate-900/60 p-5" data-testid="partner-project">
      <p className="flex flex-wrap items-center gap-1.5 text-xs">
        {p.featured && (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/15 px-2 py-0.5 font-semibold text-amber-300">
            <Star className="h-3 w-3" aria-hidden="true" />
            {tx('Featured')}
          </span>
        )}
        {p.awards.map((k) => (
          <span key={k} className="inline-flex items-center gap-1 rounded-full bg-amber-400/15 px-2 py-0.5 font-semibold text-amber-300">
            <Award className="h-3 w-3" aria-hidden="true" />
            {awardLabel(k, lang)}
          </span>
        ))}
      </p>
      <a href={`/builders/${p.slug}`} target="_blank" rel="noopener noreferrer" className="text-lg font-semibold text-slate-50 hover:underline">
        {p.project.title}
      </a>
      <p className="text-sm text-slate-400">{p.project.pitch}</p>
      <p className="text-xs text-slate-500">
        {p.project.course} · {p.project.year}
      </p>
      {p.open.length > 0 && (
        <p className="text-sm text-slate-300">
          {tx('Open to opportunities:')}{' '}
          {p.open.map((o, i) => (
            <span key={o.userId}>
              {i > 0 && ', '}
              <a href={`#student-${o.userId}`} className="text-blue-300 hover:underline">
                {o.name}
              </a>
            </span>
          ))}
        </p>
      )}
    </li>
  );
}
