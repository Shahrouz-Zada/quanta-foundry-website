'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, UserPlus } from 'lucide-react';
import { addPartner, moveRequest, setPartnerAccess } from '@/app/workspace-q/classes/partners-actions';
import { useTranslation, useTx } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { formatIssued } from '@/lib/certificates';
import { Button, ErrorText, useAction } from '@/components/workspace/files/ui';
import { DARK_WQ_VARS } from './darkVars';

export interface AdminPartner {
  id: string;
  company: string;
  email: string;
  createdAt: string;
  removedAt: string | null;
  visits: number;
  lastVisit: string | null;
  requests: number;
}
export interface AdminRequest {
  id: string;
  message: string;
  status: string;
  staffNote: string;
  createdAt: string;
  answeredAt: string | null;
  company: string;
  partnerEmail: string;
  studentName: string;
  studentEmail: string | null;
  stillOpen: boolean;
}

const field = 'rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-blue-400 focus:outline-none';

/** Administrators: invite partners, see their visits, and handle meeting requests. */
export default function ManagePartners({ partners, requests }: { partners: AdminPartner[]; requests: AdminRequest[] }) {
  const tx = useTx();
  const todo = requests.filter((r) => r.status === 'new' || r.status === 'accepted');
  const waiting = requests.filter((r) => r.status === 'asked');
  const done = requests.filter((r) => !['new', 'accepted', 'asked'].includes(r.status));
  return (
    <div className="flex min-h-screen justify-center bg-slate-950 px-4 pb-24 pt-24 text-slate-50 sm:px-6" style={DARK_WQ_VARS}>
      <div className="w-full max-w-5xl space-y-10">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-300">Q Builders</p>
            <h1 className="text-2xl font-semibold sm:text-3xl">{tx('Partners')}</h1>
            <p className="mt-1 max-w-2xl text-sm text-slate-400">
              {tx('Invite a partner with the email of their Google account. They sign in at quantafoundry.com/partners and see the students who are open to opportunities. Students’ emails are never shown to them.')}
            </p>
          </div>
          <Link href="/partners" className="inline-flex items-center gap-1.5 self-start rounded-md border border-slate-700 px-3 py-2 text-sm text-slate-200 hover:border-slate-500 sm:self-auto" data-testid="preview-link">
            <Eye className="h-4 w-4" aria-hidden="true" />
            {tx('See what partners see')}
          </Link>
        </header>

        <section aria-labelledby="req-title" className="space-y-3">
          <h2 id="req-title" className="text-sm font-semibold uppercase tracking-wide text-slate-400">
            {tx('Requests to handle')} <span className="text-slate-500">({todo.length})</span>
          </h2>
          {todo.length === 0 ? (
            <p className="rounded-lg border border-slate-800 p-4 text-sm text-slate-400">{tx('Nothing to handle.')}</p>
          ) : (
            <ul className="space-y-2">
              {todo.map((r) => (
                <RequestRow key={r.id} r={r} />
              ))}
            </ul>
          )}
          {waiting.length > 0 && (
            <>
              <h3 className="pt-2 text-xs font-semibold uppercase tracking-wide text-slate-500">{tx('Waiting for the student')}</h3>
              <ul className="space-y-2">
                {waiting.map((r) => (
                  <RequestRow key={r.id} r={r} />
                ))}
              </ul>
            </>
          )}
          {done.length > 0 && (
            <details className="pt-2">
              <summary className="cursor-pointer text-xs font-semibold uppercase tracking-wide text-slate-500">{tx('Earlier requests ({n})', { n: done.length })}</summary>
              <ul className="mt-2 space-y-2">
                {done.map((r) => (
                  <RequestRow key={r.id} r={r} />
                ))}
              </ul>
            </details>
          )}
        </section>

        <section aria-labelledby="partners-title" className="space-y-3">
          <h2 id="partners-title" className="text-sm font-semibold uppercase tracking-wide text-slate-400">
            {tx('Partners with access')}
          </h2>
          <AddPartner />
          {partners.length > 0 && (
            <ul className="divide-y divide-slate-800 rounded-lg border border-slate-800" data-testid="partner-list">
              {partners.map((p) => (
                <PartnerRow key={p.id} p={p} />
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function AddPartner() {
  const tx = useTx();
  const router = useRouter();
  const act = useAction();
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  return (
    <form
      className="flex flex-col gap-2 rounded-lg border border-slate-800 bg-slate-900/60 p-4 sm:flex-row sm:items-end"
      onSubmit={(e) => {
        e.preventDefault();
        act.run(() => addPartner({ company, email }), () => {
          setCompany('');
          setEmail('');
          router.refresh();
        });
      }}
      data-testid="add-partner"
    >
      <label className="flex-1 text-xs font-medium text-slate-300">
        {tx('Company')}
        <input className={cn(field, 'mt-1 w-full')} value={company} onChange={(e) => setCompany(e.target.value)} data-testid="partner-company" />
      </label>
      <label className="flex-1 text-xs font-medium text-slate-300">
        {tx('Email of their Google account')}
        <input className={cn(field, 'mt-1 w-full')} type="email" value={email} onChange={(e) => setEmail(e.target.value)} data-testid="partner-email" />
      </label>
      <Button type="submit" variant="primary" pending={act.pending} disabled={!company.trim() || !email.trim()} data-testid="partner-add">
        <UserPlus className="h-4 w-4" aria-hidden="true" />
        {tx('Give access')}
      </Button>
      <ErrorText>{act.error}</ErrorText>
    </form>
  );
}

function PartnerRow({ p }: { p: AdminPartner }) {
  const tx = useTx();
  const { lang } = useTranslation();
  const router = useRouter();
  const act = useAction();
  const day = (iso: string) => formatIssued(new Date(iso), lang);
  return (
    <li className={cn('flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between', p.removedAt && 'opacity-60')} data-testid="partner-row" data-company={p.company}>
      <div className="min-w-0">
        <p className="font-medium text-slate-100">
          {p.company} <span className="text-sm font-normal text-slate-400">· {p.email}</span>
        </p>
        <p className="text-xs text-slate-500" data-testid="partner-stats">
          {p.removedAt ? tx('Access removed on {date}', { date: day(p.removedAt) }) : tx('Access since {date}', { date: day(p.createdAt) })}
          {' · '}
          {p.visits === 1 ? tx('1 visit') : tx('{n} visits', { n: p.visits })}
          {p.lastVisit && <> · {tx('last on {date}', { date: day(p.lastVisit) })}</>}
          {' · '}
          {p.requests === 1 ? tx('1 request') : tx('{n} requests', { n: p.requests })}
        </p>
      </div>
      <Button size="sm" variant={p.removedAt ? 'secondary' : 'ghost'} pending={act.pending} onClick={() => act.run(() => setPartnerAccess({ partnerId: p.id, active: !!p.removedAt }), () => router.refresh())} data-testid="partner-access">
        {p.removedAt ? tx('Give access again') : tx('Remove access')}
      </Button>
      <ErrorText>{act.error}</ErrorText>
    </li>
  );
}

function RequestRow({ r }: { r: AdminRequest }) {
  const tx = useTx();
  const { lang } = useTranslation();
  const router = useRouter();
  const act = useAction();
  const [closing, setClosing] = useState(false);
  const [note, setNote] = useState('');
  const status: Record<string, string> = {
    new: tx('New'),
    asked: tx('Asked the student'),
    accepted: tx('Accepted by the student'),
    declined: tx('Declined by the student'),
    closed: tx('Closed'),
    introduced: tx('Introduction made'),
  };
  const move = (to: 'asked' | 'closed' | 'introduced') => act.run(() => moveRequest({ requestId: r.id, to, note }), () => router.refresh());
  return (
    <li className="space-y-2 rounded-lg border border-slate-800 bg-slate-900/60 p-4" data-testid="admin-request" data-status={r.status}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="text-sm text-slate-200">
          <strong>{r.company}</strong> → <strong>{r.studentName}</strong>
          <span className="text-xs text-slate-500"> · {formatIssued(new Date(r.createdAt), lang)}</span>
          {!r.stillOpen && <span className="text-xs text-amber-300"> · {tx('no longer open to opportunities')}</span>}
        </p>
        <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-xs font-semibold text-slate-300">{status[r.status] ?? r.status}</span>
      </div>
      <p className="whitespace-pre-wrap text-sm text-slate-400">{r.message}</p>
      {r.status === 'accepted' && r.studentEmail && (
        <p className="rounded-md bg-emerald-500/10 p-2 text-sm text-emerald-200" data-testid="intro-emails">
          {tx('Introduce them by email:')} {r.studentEmail} ↔ {r.partnerEmail}
        </p>
      )}
      {r.staffNote && <p className="text-xs text-slate-500">{tx('Note:')} {r.staffNote}</p>}
      <div className="flex flex-wrap gap-2">
        {r.status === 'new' && (
          <Button size="sm" variant="primary" pending={act.pending} disabled={!r.stillOpen} onClick={() => move('asked')} data-testid="ask-student">
            {tx('Ask the student')}
          </Button>
        )}
        {r.status === 'accepted' && (
          <Button size="sm" variant="primary" pending={act.pending} onClick={() => move('introduced')} data-testid="mark-introduced">
            {tx('Introduction made')}
          </Button>
        )}
        {['new', 'asked', 'accepted'].includes(r.status) &&
          (closing ? (
            <span className="flex flex-wrap items-center gap-2">
              <input className={cn(field, 'w-64')} placeholder={tx('Why (only you see this)')} value={note} onChange={(e) => setNote(e.target.value)} data-testid="close-note" />
              <Button size="sm" variant="danger" pending={act.pending} onClick={() => move('closed')} data-testid="close-confirm">
                {tx('Close the request')}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setClosing(false)}>
                {tx('Cancel')}
              </Button>
            </span>
          ) : (
            <Button size="sm" variant="ghost" onClick={() => setClosing(true)} data-testid="close-request">
              {tx('Close the request')}
            </Button>
          ))}
      </div>
      <ErrorText>{act.error}</ErrorText>
    </li>
  );
}
