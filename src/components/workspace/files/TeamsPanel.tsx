'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Pencil, Plus, Repeat, Trash2, X } from 'lucide-react';
import { addAuditPairing, addAuditRing, assignTeam, createTeam, deleteTeam, removeAuditPairing, renameTeam } from '@/app/workspace-q/[offeringId]/files/actions';
import { removeStudent } from '@/app/workspace-q/classes/actions';
import { useTranslation, useTx } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { Button, ErrorText, fieldClass, useAction } from './ui';
import type { AuditPairing, RosterEntry, TeamInfo } from './types';

/** Staff only: create teams and put each student in one. */
export default function TeamsPanel({
  offeringId,
  teams,
  roster,
  audits = [],
  canRemove = false,
}: {
  offeringId: string;
  teams: TeamInfo[];
  roster: RosterEntry[];
  /** Audit pairings of this class. */
  audits?: AuditPairing[];
  /** Class settings page: show a button to take a student out of the class. */
  canRemove?: boolean;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const [name, setName] = useState('');
  const create = useAction();

  return (
    <div className="space-y-8">
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
      <section className="space-y-3" aria-labelledby="teams-title">
        <h2 id="teams-title" className="text-sm font-semibold uppercase tracking-wide text-[var(--wq-text-muted)]">
          {t('files.tab.teams')}
        </h2>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            create.run(() => createTeam({ offeringId, name }), () => {
              setName('');
              router.refresh();
            });
          }}
        >
          <input
            className={cn(fieldClass, 'min-w-0 flex-1')}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t('files.teams.name')}
            aria-label={t('files.teams.name')}
            maxLength={80}
          />
          <Button type="submit" variant="primary" pending={create.pending} disabled={!name.trim()}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            {t('files.teams.create')}
          </Button>
        </form>
        <ErrorText>{create.error}</ErrorText>
        {teams.length === 0 ? (
          <p className="rounded-xl bg-[var(--wq-card)] p-4 text-sm text-[var(--wq-text-muted)]">{t('files.teams.empty')}</p>
        ) : (
          <ul className="space-y-2">
            {teams.map((team) => (
              <TeamItem key={team.id} team={team} />
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3" aria-labelledby="students-title">
        <h2 id="students-title" className="text-sm font-semibold uppercase tracking-wide text-[var(--wq-text-muted)]">
          {t('files.teams.students')}
        </h2>
        {roster.length === 0 ? (
          <p className="rounded-xl bg-[var(--wq-card)] p-4 text-sm text-[var(--wq-text-muted)]">{t('files.teams.noStudents')}</p>
        ) : (
          <ul className="divide-y divide-[var(--wq-border)] rounded-xl border border-[var(--wq-border)] bg-[var(--wq-card)]">
            {roster.map((student) => (
              <StudentItem key={student.userId} offeringId={offeringId} student={student} teams={teams} canRemove={canRemove} />
            ))}
          </ul>
        )}
      </section>
    </div>
    <AuditPairings offeringId={offeringId} teams={teams} audits={audits} />
    </div>
  );
}

/** Staff choose which team audits which: the auditor team gets read-only access to the other team's team files. */
function AuditPairings({ offeringId, teams, audits }: { offeringId: string; teams: TeamInfo[]; audits: AuditPairing[] }) {
  const { t } = useTranslation();
  const router = useRouter();
  const [auditor, setAuditor] = useState('');
  const [audited, setAudited] = useState('');
  const add = useAction();
  const ring = useAction();
  const nameOf = (teamId: string) => teams.find((team) => team.id === teamId)?.name ?? '—';
  const order = new Map(teams.map((team, i) => [team.id, i]));
  const sorted = [...audits].sort(
    (a, b) => (order.get(a.auditorTeamId) ?? 0) - (order.get(b.auditorTeamId) ?? 0) || (order.get(a.auditedTeamId) ?? 0) - (order.get(b.auditedTeamId) ?? 0),
  );

  return (
    <section className="space-y-3" aria-labelledby="audits-title" data-testid="audit-pairings">
      <div>
        <h2 id="audits-title" className="text-sm font-semibold uppercase tracking-wide text-[var(--wq-text-muted)]">
          {t('files.audits.title')}
        </h2>
        <p className="mt-1 max-w-3xl text-sm text-[var(--wq-text-muted)]">{t('files.audits.help')}</p>
      </div>

      {teams.length < 2 ? (
        <p className="rounded-xl bg-[var(--wq-card)] p-4 text-sm text-[var(--wq-text-muted)]">{t('files.audits.needTeams')}</p>
      ) : (
        <>
          <form
            className="flex flex-col gap-2 rounded-xl border border-[var(--wq-border)] bg-[var(--wq-card)] p-3 sm:flex-row sm:items-center"
            onSubmit={(e) => {
              e.preventDefault();
              add.run(() => addAuditPairing({ offeringId, auditorTeamId: auditor, auditedTeamId: audited }), () => {
                setAuditor('');
                setAudited('');
                router.refresh();
              });
            }}
          >
            <select className={cn(fieldClass, 'sm:w-48')} value={auditor} onChange={(e) => setAuditor(e.target.value)} aria-label={t('files.audits.auditor')}>
              <option value="">{t('files.audits.auditor')}…</option>
              {teams.map((team) => (
                <option key={team.id} value={team.id}>
                  {team.name}
                </option>
              ))}
            </select>
            <span className="px-1 text-sm text-[var(--wq-text-muted)]">{t('files.audits.verb')}</span>
            <select className={cn(fieldClass, 'sm:w-48')} value={audited} onChange={(e) => setAudited(e.target.value)} aria-label={t('files.audits.audited')}>
              <option value="">{t('files.audits.audited')}…</option>
              {teams
                .filter((team) => team.id !== auditor)
                .map((team) => (
                  <option key={team.id} value={team.id}>
                    {team.name}
                  </option>
                ))}
            </select>
            <Button type="submit" variant="primary" pending={add.pending} disabled={!auditor || !audited || auditor === audited}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              {t('files.audits.add')}
            </Button>
            <Button
              className="sm:ml-auto"
              pending={ring.pending}
              onClick={() => ring.run(() => addAuditRing({ offeringId }), () => router.refresh())}
            >
              <Repeat className="h-4 w-4" aria-hidden="true" />
              {t('files.audits.ring')}
            </Button>
          </form>
          <ErrorText>{add.error ?? ring.error}</ErrorText>
          {sorted.length === 0 ? (
            <p className="text-sm text-[var(--wq-text-muted)]">{t('files.audits.none')}</p>
          ) : (
            <ul className="grid gap-2 sm:grid-cols-2">
              {sorted.map((p) => (
                <AuditItem key={p.id} pairing={p} auditor={nameOf(p.auditorTeamId)} audited={nameOf(p.auditedTeamId)} />
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}

function AuditItem({ pairing, auditor, audited }: { pairing: AuditPairing; auditor: string; audited: string }) {
  const { t } = useTranslation();
  const router = useRouter();
  const action = useAction();
  return (
    <li data-testid="audit-pairing" className="rounded-xl border border-[var(--wq-border)] bg-[var(--wq-card)] px-3 py-2">
      <div className="flex items-center gap-2 text-sm">
        <span className="font-semibold text-[var(--wq-text)]">{auditor}</span>
        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--wq-text-muted)]" aria-hidden="true" />
        <span className="text-[var(--wq-text-muted)]">{t('files.audits.verb')}</span>
        <span className="font-semibold text-[var(--wq-text)]">{audited}</span>
        <Button
          size="sm"
          variant="ghost"
          className="ml-auto"
          pending={action.pending}
          onClick={() => action.run(() => removeAuditPairing({ pairingId: pairing.id }), () => router.refresh())}
          aria-label={`${t('files.audits.remove')}: ${auditor} → ${audited}`}
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </Button>
      </div>
      <ErrorText>{action.error}</ErrorText>
    </li>
  );
}

function TeamItem({ team }: { team: TeamInfo }) {
  const { t } = useTranslation();
  const tx = useTx();
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(team.name);
  const [confirm, setConfirm] = useState(false);
  const action = useAction();

  return (
    <li className="rounded-xl border border-[var(--wq-border)] bg-[var(--wq-card)] p-3">
      {editing ? (
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            action.run(() => renameTeam({ teamId: team.id, name }), () => {
              setEditing(false);
              router.refresh();
            });
          }}
        >
          <input
            className={cn(fieldClass, 'min-w-0 flex-1 py-1.5')}
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-label={t('files.teams.name')}
            maxLength={80}
            autoFocus
          />
          <Button type="submit" size="sm" variant="primary" pending={action.pending}>
            {t('files.save')}
          </Button>
          <Button size="sm" variant="ghost" onClick={() => { setEditing(false); setName(team.name); }}>
            {t('files.cancel')}
          </Button>
        </form>
      ) : (
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="font-semibold text-[var(--wq-text)]">{team.name}</p>
            <p className="text-xs text-[var(--wq-text-muted)]">
              {team.members.length === 1 ? t('files.teams.member1') : t('files.teams.members', { n: team.members.length })}
              {team.members.length > 0 && ` · ${team.members.map((m) => (m.guest ? `${m.name} (${tx('not joined yet')})` : m.name ?? t('files.unnamed'))).join(', ')}`}
            </p>
          </div>
          <div className="flex shrink-0 gap-1">
            <Button size="sm" variant="ghost" onClick={() => setEditing(true)} aria-label={t('files.rename')}>
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setConfirm(true)} aria-label={t('files.delete')}>
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>
        </div>
      )}
      {confirm && (
        <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
          <Button
            size="sm"
            variant="danger"
            pending={action.pending}
            onClick={() => action.run(() => deleteTeam({ teamId: team.id }), () => router.refresh())}
          >
            {t('files.delete')} {team.name}
          </Button>
          <Button size="sm" variant="ghost" onClick={() => { setConfirm(false); action.setError(null); }}>
            {t('files.cancel')}
          </Button>
        </div>
      )}
      <div className="mt-1">
        <ErrorText>{action.error}</ErrorText>
      </div>
    </li>
  );
}

function StudentItem({
  offeringId,
  student,
  teams,
  canRemove,
}: {
  offeringId: string;
  student: RosterEntry;
  teams: TeamInfo[];
  canRemove: boolean;
}) {
  const { t, lang } = useTranslation();
  const tx = useTx();
  const router = useRouter();
  const action = useAction();
  const [confirm, setConfirm] = useState(false);

  return (
    <li className="px-4 py-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-[var(--wq-text)]">{student.name}</p>
          <p className="truncate text-xs text-[var(--wq-text-muted)]">
            {student.email}
            {student.joinedAt && ` · ${tx('joined {date}', { date: new Date(student.joinedAt).toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'short' }) })}`}
          </p>
          <ErrorText>{action.error}</ErrorText>
        </div>
        <div className="flex items-center gap-1.5">
          <select
            className={cn(fieldClass, 'py-1.5 sm:w-48')}
            value={student.teamId ?? ''}
            aria-label={`${t('files.teams.assign')}: ${student.name}`}
            disabled={action.pending}
            onChange={(e) =>
              action.run(
                () => assignTeam({ offeringId, userId: student.userId, teamId: e.target.value || null }),
                () => router.refresh(),
              )
            }
          >
            <option value="">{t('files.teams.none')}</option>
            {teams.map((team) => (
              <option key={team.id} value={team.id}>
                {team.name}
              </option>
            ))}
          </select>
          {canRemove && !confirm && (
            <Button size="sm" variant="ghost" onClick={() => setConfirm(true)} aria-label={`${t('files.delete')}: ${student.name}`}>
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          )}
        </div>
      </div>
      {confirm && (
        <div className="mt-2 flex flex-wrap items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">
          <span>{tx('Remove {name} from this class? Their files stay; you can still see and delete them.', { name: student.name })}</span>
          <Button
            size="sm"
            variant="danger"
            pending={action.pending}
            onClick={() => action.run(() => removeStudent({ offeringId, userId: student.userId }), () => router.refresh())}
          >
            {tx('Remove')}
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setConfirm(false)}>
            {t('files.cancel')}
          </Button>
        </div>
      )}
    </li>
  );
}
