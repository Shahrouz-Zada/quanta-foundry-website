'use client';

import { Crown, Flag, Sparkles, TrendingUp } from 'lucide-react';
import { useTx } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import type { BoardView } from '@/lib/live-board-server';
import { txKey } from '@/lib/ui-fr';
import { mmss, teamColor, useTicker, viewState } from './useBoard';

/** Role names, translated on screen (stored in English). */
export const ROLE_LABELS: Record<string, string> = {
  Facilitator: txKey('Facilitator'),
  Scribe: txKey('Scribe'),
  Skeptic: txKey('Skeptic'),
  Timekeeper: txKey('Timekeeper'),
  Checker: txKey('Checker'),
};
export const roleName = (tx: (en: string) => string, role: string) => tx(ROLE_LABELS[role] ?? role);

/**
 * The race itself, as projected: team lanes with scores and bonuses, the class
 * goal, "most improved", season totals, and the roles when shown. Team scores
 * only: no student's personal count ever appears here.
 */
export function BoardLanes({ view, big = false, highlightTeam = null }: { view: BoardView; big?: boolean; highlightTeam?: string | null }) {
  const tx = useTx();
  const top = Math.max(0, ...view.teams.map((t) => t.score));
  const scale = Math.max(10, top);
  const season = [...view.season].sort((a, b) => b.total - a.total);
  return (
    <div className="space-y-4" data-testid="board-lanes">
      {view.goal && (
        <div className="rounded-xl border border-[var(--wq-border)] bg-[var(--wq-card)] p-3" data-testid="board-goal">
          <div className="mb-1.5 flex items-center justify-between gap-2 text-xs font-semibold uppercase tracking-wide text-[var(--wq-text-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <Flag className="h-3.5 w-3.5" aria-hidden="true" /> {tx('Class goal · all teams together')}
            </span>
            <span className={cn('tabular-nums', view.goal.total >= view.goal.target && 'text-emerald-700')}>
              {view.goal.total} / {view.goal.target}
              {view.goal.total >= view.goal.target && ` · ${tx('reached!')}`}
            </span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-[var(--wq-canvas-alt)]">
            <div className="h-full rounded-full bg-[var(--wq-accent)] transition-all duration-500" style={{ width: `${Math.min(100, (view.goal.total / view.goal.target) * 100)}%` }} />
          </div>
        </div>
      )}
      <ol className="space-y-2.5">
        {view.teams.map((t) => {
          const color = teamColor(t.index);
          const leader = top > 0 && t.score === top;
          return (
            <li
              key={t.id}
              data-testid="lane"
              data-team={t.name}
              className={cn(
                'rounded-xl border bg-[var(--wq-card)] px-4',
                big ? 'py-4' : 'py-3',
                highlightTeam === t.id ? 'border-[var(--wq-accent)] ring-2 ring-[var(--wq-accent)]/30' : 'border-[var(--wq-border)]',
              )}
            >
              <div className="flex items-center gap-3">
                <span className={cn('min-w-0 flex-1 truncate font-bold text-[var(--wq-text)]', big ? 'text-2xl' : 'text-base')}>
                  {leader && <Crown className={cn('mr-1.5 inline', big ? 'h-6 w-6' : 'h-4 w-4')} style={{ color }} aria-label={tx('In the lead')} />}
                  {t.name}
                </span>
                {t.allIn && (
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800" data-testid="allin">
                    {tx('All in')} +{t.allInBonus}
                  </span>
                )}
                {t.quizBonus !== null && (
                  <span className="rounded-full bg-sky-100 px-2 py-0.5 text-xs font-semibold text-sky-800" data-testid="quizbonus">
                    {tx('Quiz')} +{t.quizBonus}
                  </span>
                )}
                <span className={cn('font-mono font-bold tabular-nums text-[var(--wq-text)]', big ? 'text-4xl' : 'text-2xl')} data-testid="score">
                  {t.score}
                </span>
              </div>
              <div className={cn('mt-2 overflow-hidden rounded-full bg-[var(--wq-canvas-alt)]', big ? 'h-4' : 'h-2.5')}>
                <div className="h-full rounded-full transition-all duration-500" style={{ width: `${(t.score / scale) * 100}%`, background: color }} />
              </div>
            </li>
          );
        })}
      </ol>
      {view.improved && (
        <p className="flex flex-wrap items-baseline gap-x-2 rounded-xl border border-[var(--wq-border)] bg-[var(--wq-card)] px-4 py-2.5 text-sm" data-testid="improved">
          <TrendingUp className="h-4 w-4 self-center text-[var(--wq-accent)]" aria-hidden="true" />
          <span className="text-xs font-semibold uppercase tracking-wide text-[var(--wq-text-muted)]">{tx('Most improved today')}</span>
          <strong className="text-[var(--wq-text)]">{view.improved.name}</strong>
          <span className="text-[var(--wq-text-muted)]">{tx('+{delta} compared with its usual {usual}', { delta: view.improved.delta, usual: view.improved.usual })}</span>
        </p>
      )}
      {view.seasonDays > 0 && (
        <p className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-xs text-[var(--wq-text-muted)]" data-testid="season">
          <span className="font-semibold uppercase tracking-wide">
            {view.seasonDays === 1 ? tx('Season · 1 session') : tx('Season · {n} sessions', { n: view.seasonDays })}
          </span>
          {season.map((s) => (
            <span key={s.teamId}>
              {s.name} <strong className="tabular-nums text-[var(--wq-text)]">{s.total}</strong>
            </span>
          ))}
        </p>
      )}
      {view.rolesShown && view.roles && <RolesPanel view={view} />}
    </div>
  );
}

export function RolesPanel({ view, onlyTeam = null }: { view: BoardView; onlyTeam?: string | null }) {
  const tx = useTx();
  const teams = (view.roles ?? []).filter((r) => r.members.length > 0 && (!onlyTeam || r.teamId === onlyTeam));
  if (teams.length === 0) return null;
  const name = new Map(view.teams.map((t) => [t.id, t.name]));
  return (
    <section className="rounded-xl border border-[var(--wq-border)] bg-[var(--wq-card)] p-4" data-testid="roles-panel">
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--wq-text-muted)]">{tx('Roles today')}</h3>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {teams.map((r) => (
          <div key={r.teamId}>
            <p className="text-sm font-semibold text-[var(--wq-text)]">{name.get(r.teamId)}</p>
            <ul className="mt-1 space-y-0.5 text-sm text-[var(--wq-text-muted)]">
              {r.members.map((m) => (
                <li key={m.name}>
                  {m.name} · <span className="font-medium text-[var(--wq-text)]">{roleName(tx, m.role)}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

/**
 * The reporter on the projector: the team and a countdown while they think,
 * then the name in large letters, then the points.
 */
export function ReporterOverlay({ view, now, onClose }: { view: BoardView; now: () => number; onClose?: () => void }) {
  const tx = useTx();
  const r = view.reporter;
  const state = r ? viewState(r, now()) : null;
  useTicker(state === 'thinking');
  if (!r || !state) return null;
  const color = teamColor(view.teams.find((t) => t.id === r.teamId)?.index ?? 0);
  const left = Math.max(0, Math.ceil((r.until - now()) / 1000));
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/60 p-6" role="dialog" aria-modal="true" aria-label={tx('Random reporter')} data-testid="reporter-overlay">
      <div className="w-full max-w-2xl rounded-3xl bg-[var(--wq-card)] p-10 text-center shadow-2xl" style={{ borderTop: `10px solid ${color}` }}>
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[var(--wq-text-muted)]">{tx('Random reporter')}</p>
        <p className="mt-3 text-3xl font-bold text-[var(--wq-text)]">{r.teamName}</p>
        {state === 'thinking' ? (
          <>
            <p className="mt-6 text-lg text-[var(--wq-text-muted)]">{tx('Think together: the name appears in')}</p>
            <p className="mt-2 font-mono text-7xl font-bold tabular-nums text-[var(--wq-text)]" data-testid="countdown">
              {mmss(left)}
            </p>
          </>
        ) : (
          <p className="mt-6 text-6xl font-extrabold text-[var(--wq-text)]" data-testid="reporter-name">
            {r.name}
          </p>
        )}
        {state === 'result' && (
          <p className="mt-6 inline-flex items-center gap-2 rounded-full bg-emerald-100 px-5 py-2 text-2xl font-bold text-emerald-800" data-testid="reporter-result">
            <Sparkles className="h-6 w-6" aria-hidden="true" /> +{r.points ?? 0}
          </p>
        )}
        {onClose && state === 'result' && (
          <button type="button" onClick={onClose} className="mt-8 block w-full text-sm text-[var(--wq-text-muted)] hover:underline">
            {tx('Close')}
          </button>
        )}
      </div>
    </div>
  );
}
