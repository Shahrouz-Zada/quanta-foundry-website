'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Link2, Pencil, Plus, Trash2, UserPlus } from 'lucide-react';
import { addGuests, linkGuest, removeGuest, setGuestTeam, updateGuest, type GuestResult } from '@/app/workspace-q/classes/guest-actions';
import { suggestAccount, type LinkCandidate } from '@/lib/class-guests';
import { useTx } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { Button, ErrorText, fieldClass } from '@/components/workspace/files/ui';

export interface GuestEntry {
  id: string;
  name: string;
  email: string | null;
  teamId: string | null;
}

/** Runs one action at a time and keeps its error (the result is passed on when it worked). */
function useGuestAction() {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const run = (action: () => Promise<GuestResult>, onDone?: (r: Extract<GuestResult, { ok: true }>) => void) =>
    start(async () => {
      setError(null);
      const r = await action();
      if (r.ok) onDone?.(r);
      else setError(r.error);
    });
  return { pending, error, setError, run };
}

/**
 * Staff: students added by name only, so they can be in a team and on the live
 * board before they join Workspace Q (or if they never do). When one joins,
 * staff link the name to the account and the name's board history moves there.
 */
export default function ClassGuestsPanel({
  offeringId,
  guests,
  teams,
  students,
}: {
  offeringId: string;
  guests: GuestEntry[];
  teams: { id: string; name: string }[];
  /** Students who joined the class (accounts a name can be linked to) */
  students: LinkCandidate[];
}) {
  const tx = useTx();
  const router = useRouter();
  const [text, setText] = useState('');
  const [teamId, setTeamId] = useState('');
  const [info, setInfo] = useState<string | null>(null);
  const add = useGuestAction();

  return (
    <section className="space-y-4 rounded-2xl border border-[var(--wq-border)] bg-[var(--wq-card)] p-5" aria-labelledby="guests-title" data-testid="guests-panel">
      <div>
        <h2 id="guests-title" className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-[var(--wq-text-muted)]">
          <UserPlus className="h-4 w-4" aria-hidden="true" />
          {tx('Students who haven’t joined yet')}
        </h2>
        <p className="mt-1 max-w-3xl text-sm text-[var(--wq-text-muted)]">
          {tx('Add students by name to put them in a team and on the live board, even before they join Workspace Q. When one of them joins, link their account here: their attendance, points and lead turns move to it, so they can see them.')}
        </p>
      </div>

      <form
        className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start"
        onSubmit={(e) => {
          e.preventDefault();
          setInfo(null);
          add.run(() => addGuests({ offeringId, text, teamId: teamId || null }), (r) => {
            setText('');
            const parts = [r.added === 1 ? tx('1 student added.') : tx('{n} students added.', { n: r.added ?? 0 })];
            if (r.skipped && r.skipped.length > 0) {
              parts.push(tx('Already in this class, so not added: {names}. Add an initial to tell two people apart.', { names: r.skipped.join(', ') }));
            }
            setInfo(parts.join(' '));
            router.refresh();
          });
        }}
      >
        <label className="block">
          <span className="sr-only">{tx('Names, one per line')}</span>
          <textarea
            className={cn(fieldClass, 'w-full')}
            rows={3}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={`${tx('One student per line, for example:')}\nSara Martin\nLeo Dubois, leo@school.fr`}
            aria-describedby="guests-help"
            data-testid="guests-input"
          />
          <span id="guests-help" className="mt-1 block text-xs text-[var(--wq-text-muted)]">
            {tx('An email is optional: it only helps suggest the right account later. You can paste a column from a spreadsheet.')}
          </span>
        </label>
        <div className="flex flex-wrap gap-2 sm:flex-col">
          <select className={cn(fieldClass, 'py-1.5 sm:w-48')} value={teamId} onChange={(e) => setTeamId(e.target.value)} aria-label={tx('Team for these students')}>
            <option value="">{tx('No team yet')}</option>
            {teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
          <Button type="submit" variant="primary" pending={add.pending} disabled={!text.trim()}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            {tx('Add')}
          </Button>
        </div>
      </form>
      <ErrorText>{add.error}</ErrorText>
      {info && (
        <p className="text-sm text-[var(--wq-text)]" role="status" data-testid="guests-info">
          {info}
        </p>
      )}

      {guests.length === 0 ? (
        <p className="text-sm text-[var(--wq-text-muted)]">{tx('No students added by name.')}</p>
      ) : (
        <ul className="divide-y divide-[var(--wq-border)] rounded-xl border border-[var(--wq-border)]">
          {guests.map((g) => (
            <GuestRow key={g.id} guest={g} teams={teams} students={students} onInfo={setInfo} />
          ))}
        </ul>
      )}
      <p className="text-xs text-[var(--wq-text-muted)]">
        {tx('These names appear on the live board like everyone else’s; personal points stay visible to staff only. They are deleted with the class’s other student data.')}
      </p>
    </section>
  );
}

function GuestRow({
  guest,
  teams,
  students,
  onInfo,
}: {
  guest: GuestEntry;
  teams: { id: string; name: string }[];
  students: LinkCandidate[];
  onInfo: (text: string) => void;
}) {
  const tx = useTx();
  const router = useRouter();
  const action = useGuestAction();
  const suggested = suggestAccount(guest, students);
  const [target, setTarget] = useState<string>(suggested ?? '');
  const [mode, setMode] = useState<'view' | 'edit' | 'link' | 'remove'>('view');
  const [name, setName] = useState(guest.name);
  const [email, setEmail] = useState(guest.email ?? '');
  const chosen = students.find((s) => s.userId === target) ?? null;
  const ordered = suggested ? [...students.filter((s) => s.userId === suggested), ...students.filter((s) => s.userId !== suggested)] : students;

  return (
    <li className="space-y-2 px-4 py-3" data-testid="guest-row" data-guest={guest.name}>
      {mode === 'edit' ? (
        <form
          className="flex flex-col gap-2 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault();
            action.run(() => updateGuest({ guestId: guest.id, name, email: email.trim() || null }), () => {
              setMode('view');
              router.refresh();
            });
          }}
        >
          <input className={cn(fieldClass, 'min-w-0 flex-1 py-1.5')} value={name} onChange={(e) => setName(e.target.value)} maxLength={80} aria-label={tx('Name')} autoFocus />
          <input className={cn(fieldClass, 'min-w-0 flex-1 py-1.5')} value={email} onChange={(e) => setEmail(e.target.value)} type="email" placeholder={tx('Email (optional)')} aria-label={tx('Email (optional)')} />
          <Button type="submit" size="sm" variant="primary" pending={action.pending}>
            {tx('Save')}
          </Button>
          <Button size="sm" variant="ghost" onClick={() => { setMode('view'); setName(guest.name); setEmail(guest.email ?? ''); action.setError(null); }}>
            {tx('Cancel')}
          </Button>
        </form>
      ) : (
        <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-[var(--wq-text)]">
              {guest.name}
              <span className="ml-2 rounded-full bg-[var(--wq-canvas-alt)] px-2 py-0.5 text-[11px] font-medium text-[var(--wq-text-muted)]">{tx('not joined yet')}</span>
            </p>
            {guest.email && <p className="truncate text-xs text-[var(--wq-text-muted)]">{guest.email}</p>}
            {suggested && mode === 'view' && (
              <p className="text-xs text-[var(--wq-accent)]" data-testid="guest-suggestion">
                {tx('Probably {name}, who joined: link their account?', { name: students.find((s) => s.userId === suggested)?.name ?? '' })}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <select
              className={cn(fieldClass, 'py-1.5 sm:w-44')}
              value={guest.teamId ?? ''}
              disabled={action.pending}
              aria-label={tx('Team of {name}', { name: guest.name })}
              onChange={(e) => action.run(() => setGuestTeam({ guestId: guest.id, teamId: e.target.value || null }), () => router.refresh())}
            >
              <option value="">{tx('No team yet')}</option>
              {teams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
            <Button size="sm" variant={suggested ? 'primary' : 'secondary'} disabled={students.length === 0} onClick={() => setMode('link')} title={students.length === 0 ? tx('Nobody has joined this class yet.') : undefined}>
              <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
              {tx('Link to an account')}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setMode('edit')} aria-label={tx('Edit {name}', { name: guest.name })}>
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setMode('remove')} aria-label={tx('Remove {name}', { name: guest.name })}>
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>
        </div>
      )}

      {mode === 'link' && (
        <div className="space-y-2 rounded-lg bg-[var(--wq-canvas-alt)] p-3 text-sm" data-testid="guest-link">
          <label className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-2">
            <span className="text-[var(--wq-text)]">{tx('Student who joined')}</span>
            <select className={cn(fieldClass, 'py-1.5 sm:min-w-64')} value={target} onChange={(e) => setTarget(e.target.value)} aria-label={tx('Student who joined')}>
              <option value="">{tx('Choose…')}</option>
              {ordered.map((s) => (
                <option key={s.userId} value={s.userId}>
                  {s.name} · {s.email}
                  {s.userId === suggested ? ` · ${tx('suggested')}` : ''}
                </option>
              ))}
            </select>
          </label>
          {chosen && (
            <p className="text-[var(--wq-text)]">
              {tx('Link “{guest}” to {name} ({email})? Their attendance, points and lead turns move to this account. This can’t be undone.', { guest: guest.name, name: chosen.name, email: chosen.email })}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="primary"
              disabled={!chosen}
              pending={action.pending}
              onClick={() =>
                action.run(() => linkGuest({ guestId: guest.id, userId: target }), (r) => {
                  const who = chosen?.name ?? '';
                  onInfo(
                    r.keptTeam && r.teamName
                      ? tx('Linked to {name}. They stay in their team, {team}.', { name: who, team: r.teamName })
                      : r.teamName
                        ? tx('Linked to {name}. They joined {team}.', { name: who, team: r.teamName })
                        : tx('Linked to {name}.', { name: who }),
                  );
                  router.refresh();
                })
              }
            >
              {tx('Link')}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => { setMode('view'); action.setError(null); }}>
              {tx('Cancel')}
            </Button>
          </div>
        </div>
      )}

      {mode === 'remove' && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">
          <span>{tx('Remove “{name}”? Their points stay with their team, without a name.', { name: guest.name })}</span>
          <Button size="sm" variant="danger" pending={action.pending} onClick={() => action.run(() => removeGuest({ guestId: guest.id }), () => router.refresh())}>
            {tx('Remove')}
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setMode('view')}>
            {tx('Cancel')}
          </Button>
        </div>
      )}
      <ErrorText>{action.error}</ErrorText>
    </li>
  );
}
