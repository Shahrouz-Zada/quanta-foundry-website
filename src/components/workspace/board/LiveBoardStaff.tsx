'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Download, ExternalLink, Maximize2, RotateCcw, Star, Undo2, UserCheck, UserX, X } from 'lucide-react';
import {
  addPoint,
  pickReporter,
  removePoint,
  resolveReporter,
  revealReporter,
  saveBoardSettings,
  setAbsent,
  setBoardQuiz,
  setQuizCounted,
  rotateLeads,
  setLead,
  setQuizResult,
  undoLastPoint,
} from '@/app/workspace-q/classes/board-actions';
import { useTranslation, useTx } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { formatClassDate } from '@/lib/workspace-materials';
import { DEFAULT_BOARD_SETTINGS, THINK_CHOICES, type BoardSettings, type EventKind } from '@/lib/live-board';
import type { BoardView } from '@/lib/live-board-server';
import { txKey } from '@/lib/ui-fr';
import { Button, ErrorText, fieldClass } from '@/components/workspace/files/ui';
import { BoardLanes, ReporterOverlay } from './BoardDisplay';
import { mmss, teamColor, useBoard, useFullscreenAvailable, useTicker, viewState } from './useBoard';

type Tab = 'teacher' | 'board' | 'settings';

const KIND_LABEL: Record<EventKind, string> = {
  answer: txKey('Good answer'),
  milestone: txKey('Milestone'),
  member: txKey('Contribution'),
  'reporter-nailed': txKey('Reporter: nailed it'),
  'reporter-partly': txKey('Reporter: partly'),
  'reporter-miss': txKey('Reporter: not yet'),
};

/** Staff: run the live board (teacher controls), project it (board), and set its point values. */
export default function LiveBoardStaff({ offeringId, className, initial }: { offeringId: string; className: string; initial: BoardView }) {
  const tx = useTx();
  const { lang } = useTranslation();
  const { view, run, pending, error, goToDay, now } = useBoard(offeringId, initial, 2000);
  const [tab, setTab] = useState<Tab>('teacher');
  const [pickTeam, setPickTeam] = useState<string>('any');
  const [think, setThink] = useState<number>(30);
  const [dismissed, setDismissed] = useState<string | null>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const canFullscreen = useFullscreenAvailable();
  const isToday = view.day === view.today;
  const day = view.day;
  const s = view.staff!;

  // The result of a reporter stays on the projector for 5 seconds.
  const r = view.reporter;
  const rState = r ? viewState(r, now()) : null;
  useEffect(() => {
    if (r && rState === 'result' && dismissed !== r.id) {
      const t = setTimeout(() => setDismissed(r.id), 5000);
      return () => clearTimeout(t);
    }
  }, [r, rState, dismissed]);

  // Keyboard on the Board tab: score without showing names on the projector.
  const keys = useRef({ view, think });
  keys.current = { view, think };
  useEffect(() => {
    if (tab !== 'board') return;
    const onKey = (e: KeyboardEvent) => {
      if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement)?.tagName ?? '')) return;
      const { view: v, think: th } = keys.current;
      const digit = /^Digit([1-9])$/.exec(e.code);
      if (digit) {
        const t = v.teams[Number(digit[1]) - 1];
        if (t) void run(() => addPoint({ offeringId, day: v.day, teamId: t.id, kind: e.shiftKey ? 'milestone' : 'answer' }));
        return;
      }
      const k = e.key.toLowerCase();
      if (v.day !== v.today) return;
      const st = v.reporter ? viewState(v.reporter, now()) : null;
      if (k === 'r' && (!st || st === 'result')) void run(() => pickReporter({ offeringId, teamId: 'any', think: th }));
      else if ((k === 'enter' || k === ' ') && st === 'thinking') {
        e.preventDefault();
        void run(() => revealReporter({ offeringId }));
      } else if (st === 'asking' && (k === 'y' || k === 'p' || k === 'n')) {
        void run(() => resolveReporter({ offeringId, result: k === 'y' ? 'nailed' : k === 'p' ? 'partly' : 'miss' }));
      } else if (k === 'escape' && st && st !== 'result') void run(() => resolveReporter({ offeringId, result: 'cancel' }));
      else if (k === 'u') void run(() => undoLastPoint({ offeringId, day: v.day }));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tab, offeringId, run, now]);

  const tabButton = (k: Tab, label: string) => (
    <button
      key={k}
      type="button"
      role="tab"
      aria-selected={tab === k}
      onClick={() => setTab(k)}
      className={cn('-mb-px border-b-2 px-3 py-2.5 text-sm font-medium', tab === k ? 'border-[var(--wq-accent)] text-[var(--wq-text)]' : 'border-transparent text-[var(--wq-text-muted)] hover:text-[var(--wq-text)]')}
    >
      {label}
    </button>
  );

  return (
    <div className="flex-1 bg-[var(--wq-canvas)] pb-20">
      <div className="mx-auto max-w-6xl space-y-5 px-4 pt-8 sm:px-6">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--wq-accent)]">{tx('Live board')}</p>
            <h1 className="mt-1 text-2xl font-bold text-[var(--wq-text)] sm:text-3xl">{className}</h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="text-sm text-[var(--wq-text-muted)]">
              <span className="sr-only">{tx('Session')}</span>
              <select className={cn(fieldClass, 'py-1.5')} value={day} onChange={(e) => void goToDay(e.target.value)} aria-label={tx('Class day')}>
                {[...new Set([view.today, ...s.days])].sort().reverse().map((d) => (
                  <option key={d} value={d}>
                    {d === view.today ? `${tx('Today')} · ` : ''}
                    {formatClassDate(`${d}T12:00:00Z`, lang, false)}
                  </option>
                ))}
              </select>
            </label>
            <a
              href={`/api/workspace-q/classes/${offeringId}/board`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--wq-border)] px-3 py-1.5 text-sm font-medium text-[var(--wq-text)] hover:border-[var(--wq-border-hover)]"
            >
              <Download className="h-4 w-4" aria-hidden="true" /> {tx('Export (CSV)')}
            </a>
          </div>
        </header>

        <div className="flex gap-1 border-b border-[var(--wq-border)]" role="tablist">
          {tabButton('teacher', tx('Teacher'))}
          {tabButton('board', tx('Board (projector)'))}
          {tabButton('settings', tx('Settings'))}
        </div>
        {!isToday && <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">{tx('You are looking at an earlier day. Changes apply to that day; the random reporter works on today only.')}</p>}
        <ErrorText>{error}</ErrorText>

        {tab === 'board' && (
          <div ref={boardRef} className="space-y-3 bg-[var(--wq-canvas)] p-1 [&:fullscreen]:overflow-auto [&:fullscreen]:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-[var(--wq-text-muted)]">
                {tx('Keys: 1–9 give a team +{n} (Shift: milestone), R picks a reporter, Enter reveals, Y / P / N score, U undoes.', { n: view.settings.answer })}
              </p>
              {canFullscreen && (
                <Button size="sm" onClick={() => boardRef.current?.requestFullscreen?.()}>
                  <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" /> {tx('Full screen')}
                </Button>
              )}
            </div>
            <BoardLanes view={view} big />
            {r && !(rState === 'result' && dismissed === r.id) && <ReporterOverlay view={view} now={now} onClose={() => setDismissed(r.id)} />}
          </div>
        )}

        {tab === 'teacher' && (
          <div className="space-y-5">
            {isToday && (
              <ReporterBar view={view} now={now} pending={pending} pickTeam={pickTeam} setPickTeam={setPickTeam} think={think} setThink={setThink} run={run} offeringId={offeringId} />
            )}
            <section className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--wq-border)] bg-[var(--wq-card)] p-3" data-testid="leads-bar">
              <Star className="h-4 w-4 text-[var(--wq-accent)]" aria-hidden="true" />
              <span className="text-sm font-semibold text-[var(--wq-text)]">{tx('Team leads')}</span>
              <span className="text-xs text-[var(--wq-text-muted)]">
                {tx('Chosen in turn: everyone leads once before anyone leads twice. An absent lead hands over to the next one. Each lead shares out the work in their team.')}
              </span>
              <div className="flex-1" />
              <Button size="sm" pending={pending} onClick={() => run(() => rotateLeads({ offeringId, day }))}>
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                {tx('Back to the automatic turn')}
              </Button>
            </section>

            <div className="grid gap-4 md:grid-cols-2">
              {view.teams.map((t) => {
                const members = s.members.filter((m) => m.teamId === t.id);
                return (
                  <section key={t.id} className="rounded-xl border border-[var(--wq-border)] bg-[var(--wq-card)] p-4" style={{ borderTop: `4px solid ${teamColor(t.index)}` }} data-testid="team-card" data-team={t.name}>
                    <div className="flex items-center gap-2">
                      <h2 className="min-w-0 flex-1 truncate text-lg font-bold text-[var(--wq-text)]">{t.name}</h2>
                      <span className="font-mono text-2xl font-bold tabular-nums text-[var(--wq-text)]" data-testid="team-score">{t.score}</span>
                    </div>
                    {members.some((m) => !m.absent) && (
                      <label className="mt-1 flex items-center gap-2 text-sm text-[var(--wq-text-muted)]">
                        <Star className="h-3.5 w-3.5 shrink-0 text-[var(--wq-accent)]" aria-hidden="true" />
                        {tx('Lead')}
                        <select
                          className={cn(fieldClass, 'min-w-0 flex-1 py-1 text-sm')}
                          value={members.find((m) => m.lead)?.id ?? ''}
                          disabled={pending}
                          onChange={(e) => e.target.value && run(() => setLead({ offeringId, day, teamId: t.id, userId: e.target.value }))}
                          aria-label={tx('Lead of {team}', { team: t.name })}
                          data-testid="lead-select"
                        >
                          {!members.some((m) => m.lead) && <option value="">—</option>}
                          {members.filter((m) => !m.absent).map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.name}
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                    <div className="mt-2 flex flex-wrap gap-2">
                      <Button size="sm" pending={pending} onClick={() => run(() => addPoint({ offeringId, day, teamId: t.id, kind: 'answer' }))}>
                        +{view.settings.answer} {tx('Answer')}
                      </Button>
                      <Button size="sm" pending={pending} onClick={() => run(() => addPoint({ offeringId, day, teamId: t.id, kind: 'milestone' }))}>
                        +{view.settings.milestone} {tx('Milestone')}
                      </Button>
                    </div>
                    <ul className="mt-3 space-y-1.5">
                      {members.length === 0 && <li className="text-sm text-[var(--wq-text-muted)]">{tx('This team has no members.')}</li>}
                      {members.map((m) => (
                        <li key={m.id} className="flex items-center gap-2" data-testid="member-row" data-member={m.name}>
                          <button
                            type="button"
                            disabled={m.absent || pending}
                            onClick={() => run(() => addPoint({ offeringId, day, teamId: t.id, kind: 'member', userId: m.id }))}
                            className={cn(
                              'flex min-w-0 flex-1 items-center gap-2 rounded-full border px-3 py-1.5 text-left text-sm font-medium transition',
                              m.absent ? 'border-dashed border-[var(--wq-border)] text-[var(--wq-text-subtle)] line-through' : 'border-[var(--wq-border)] text-[var(--wq-text)] hover:border-[var(--wq-accent)]',
                              m.points >= 3 && !m.absent && 'border-[var(--wq-accent)] bg-[var(--wq-canvas-alt)]',
                            )}
                            aria-label={tx('+{n} for {name}', { n: view.settings.member, name: m.name })}
                          >
                            <span className="min-w-0 flex-1 truncate">{m.name}</span>
                            {m.lead && <Star className="h-3.5 w-3.5 shrink-0 fill-current text-[var(--wq-accent)]" aria-label={tx('Lead')} />}
                            {m.guest && (
                              <span className="rounded-full bg-[var(--wq-canvas-alt)] px-1.5 text-[10px] font-medium text-[var(--wq-text-muted)]" title={tx('Added by name: not joined Workspace Q yet')}>
                                {tx('not joined yet')}
                              </span>
                            )}
                            <span className={cn('min-w-6 rounded-full border px-1.5 text-center font-mono text-xs', m.points > 0 ? 'border-[var(--wq-accent)] text-[var(--wq-accent)]' : 'border-[var(--wq-border)] text-[var(--wq-text-muted)]')} data-testid="member-points">
                              {m.points}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => run(() => setAbsent({ offeringId, day, userId: m.id, absent: !m.absent }))}
                            className={cn('rounded-lg p-1.5', m.absent ? 'text-red-600 hover:bg-red-50' : 'text-[var(--wq-text-subtle)] hover:bg-[var(--wq-canvas-alt)]')}
                            aria-label={m.absent ? tx('{name} is absent: mark present', { name: m.name }) : tx('Mark {name} absent', { name: m.name })}
                            aria-pressed={m.absent}
                          >
                            {m.absent ? <UserX className="h-4 w-4" /> : <UserCheck className="h-4 w-4" />}
                          </button>
                        </li>
                      ))}
                    </ul>
                    <p className="mt-2 text-xs text-[var(--wq-text-muted)]">
                      {tx('{n}/{total} present contributed', { n: t.contributed, total: t.present })}
                      {t.allIn && <span className="ml-2 font-semibold text-emerald-700">{tx('All in')} +{t.allInBonus}</span>}
                      {t.quizBonus !== null && <span className="ml-2 font-semibold text-sky-700">{tx('Quiz')} +{t.quizBonus}</span>}
                    </p>
                  </section>
                );
              })}
            </div>
            {view.teams.length === 0 && (
              <p className="rounded-xl bg-[var(--wq-card)] p-4 text-sm text-[var(--wq-text-muted)]">
                {tx('No teams yet. Create them on the class settings page.')}{' '}
                <Link className="font-medium text-[var(--wq-accent)] hover:underline" href={`/workspace-q/${offeringId}/manage`}>{tx('Class settings')}</Link>
              </p>
            )}

            <QuizPanel view={view} offeringId={offeringId} run={run} pending={pending} />

            <section className="rounded-xl border border-[var(--wq-border)] bg-[var(--wq-card)] p-4">
              <div className="mb-2 flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold uppercase tracking-wide text-[var(--wq-text-muted)]">{tx('Points given')}</h2>
                <Button size="sm" variant="ghost" disabled={s.events.length === 0} onClick={() => run(() => undoLastPoint({ offeringId, day }))}>
                  <Undo2 className="h-3.5 w-3.5" aria-hidden="true" /> {tx('Undo last')}
                </Button>
              </div>
              {s.events.length === 0 ? (
                <p className="text-sm text-[var(--wq-text-muted)]">{tx('No points yet this session.')}</p>
              ) : (
                <ul className="max-h-72 space-y-1 overflow-auto text-sm" data-testid="event-log">
                  {s.events.map((e) => (
                    <li key={e.id} className="flex items-center gap-2">
                      <span className="w-12 shrink-0 font-mono text-xs text-[var(--wq-text-muted)]">
                        {new Date(e.at).toLocaleTimeString(lang === 'fr' ? 'fr-FR' : 'en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' })}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-[var(--wq-text)]">
                        <strong>{e.teamName}</strong>
                        {e.memberName && ` · ${e.memberName}`} · {tx(KIND_LABEL[e.kind] ?? e.kind)}
                      </span>
                      <span className="font-mono text-xs">+{e.points}</span>
                      <button type="button" onClick={() => run(() => removePoint({ offeringId, eventId: e.id }))} className="rounded p-1 text-[var(--wq-text-subtle)] hover:text-red-600" aria-label={tx('Remove this point')}>
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}

        {tab === 'settings' && <SettingsPanel view={view} offeringId={offeringId} run={run} pending={pending} />}
      </div>
    </div>
  );
}

type Run = ReturnType<typeof useBoard>['run'];

function ReporterBar({
  view, now, pending, pickTeam, setPickTeam, think, setThink, run, offeringId,
}: {
  view: BoardView; now: () => number; pending: boolean; pickTeam: string; setPickTeam: (v: string) => void; think: number; setThink: (n: number) => void; run: Run; offeringId: string;
}) {
  const tx = useTx();
  const r = view.reporter;
  const state = r ? viewState(r, now()) : null;
  useTicker(state === 'thinking');
  const active = r && state !== 'result';
  return (
    <section className={cn('flex flex-wrap items-center gap-2 rounded-xl border p-3', active ? 'border-[var(--wq-accent)] bg-[var(--wq-canvas-alt)]' : 'border-[var(--wq-border)] bg-[var(--wq-card)]')} data-testid="reporter-bar">
      {active ? (
        <>
          <span className="text-sm text-[var(--wq-text)]">
            {tx('Reporter')}: <strong>{r.name}</strong> · {r.teamName}
            {state === 'thinking' && (
              <span className="ml-2 text-[var(--wq-text-muted)]">
                {tx('name shown on the board in {time}', { time: mmss(Math.max(0, Math.ceil((r.until - now()) / 1000))) })}
              </span>
            )}
          </span>
          <div className="flex-1" />
          {state === 'thinking' ? (
            <Button size="sm" onClick={() => run(() => revealReporter({ offeringId }))}>{tx('Reveal now')}</Button>
          ) : (
            <>
              <Button size="sm" variant="primary" pending={pending} onClick={() => run(() => resolveReporter({ offeringId, result: 'nailed' }))}>
                {tx('Nailed it')} +{view.settings.nailed}
              </Button>
              <Button size="sm" pending={pending} onClick={() => run(() => resolveReporter({ offeringId, result: 'partly' }))}>
                {tx('Partly')} +{view.settings.partly}
              </Button>
              <Button size="sm" pending={pending} onClick={() => run(() => resolveReporter({ offeringId, result: 'miss' }))}>
                {tx('Not yet')}
              </Button>
            </>
          )}
          <Button size="sm" variant="ghost" onClick={() => run(() => resolveReporter({ offeringId, result: 'cancel' }))}>{tx('Cancel')}</Button>
        </>
      ) : (
        <>
          <span className="text-sm font-semibold text-[var(--wq-text)]">{tx('Random reporter')}</span>
          <select className={cn(fieldClass, 'py-1 text-sm')} value={pickTeam} onChange={(e) => setPickTeam(e.target.value)} aria-label={tx('Team to pick from')}>
            <option value="any">{tx('Any team')}</option>
            {view.teams.map((t) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
          <select className={cn(fieldClass, 'py-1 text-sm')} value={think} onChange={(e) => setThink(Number(e.target.value))} aria-label={tx('Think time before the name is shown')}>
            {THINK_CHOICES.map((n) => (
              <option key={n} value={n}>{n === 0 ? tx('No think time') : tx('{n} s think time', { n })}</option>
            ))}
          </select>
          <span className="text-xs text-[var(--wq-text-muted)]">{tx('Anyone present can be picked, even someone who already scored.')}</span>
          <div className="flex-1" />
          <Button size="sm" variant="primary" pending={pending} onClick={() => run(() => pickReporter({ offeringId, teamId: pickTeam, think }))}>
            {tx('Pick a reporter')}
          </Button>
        </>
      )}
    </section>
  );
}

function QuizPanel({ view, offeringId, run, pending }: { view: BoardView; offeringId: string; run: Run; pending: boolean }) {
  const tx = useTx();
  const { lang } = useTranslation();
  const s = view.staff!;
  const q = view.quiz;
  const max = q?.max ?? view.settings.quizMax;
  const fmt = (n: number) => (lang === 'fr' ? String(Math.round(n * 100) / 100).replace('.', ',') : String(Math.round(n * 100) / 100));
  return (
    <section className="space-y-3 rounded-xl border border-[var(--wq-border)] bg-[var(--wq-card)] p-4" data-testid="quiz-panel">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-[var(--wq-text-muted)]">{tx('Exit quiz')}</h2>
        <select
          className={cn(fieldClass, 'py-1 text-sm')}
          value={q?.activityId ?? ''}
          onChange={(e) => run(() => setBoardQuiz({ offeringId, day: view.day, activityId: e.target.value || null }))}
          aria-label={tx('Quiz for this session')}
        >
          <option value="">{tx('No quiz activity: I type the results')}</option>
          {s.quizCandidates.map((c) => (
            <option key={c.id} value={c.id}>
              {c.session !== null ? `S${c.session} · ` : ''}
              {c.title}
            </option>
          ))}
        </select>
        {q?.activityId && (
          <Link href={`/workspace-q/${offeringId}/activities/${q.activityId}`} className="inline-flex items-center gap-1 text-xs font-medium text-[var(--wq-accent)] hover:underline">
            {tx('Open the quiz')} <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </Link>
        )}
        <div className="flex-1" />
        <Button size="sm" variant={q?.counted ? 'secondary' : 'primary'} pending={pending} onClick={() => run(() => setQuizCounted({ offeringId, day: view.day, counted: !q?.counted }))}>
          {q?.counted ? tx('Remove the quiz bonus') : tx('Add the quiz bonus to the board')}
        </Button>
      </div>
      <p className="text-xs text-[var(--wq-text-muted)]">
        {q?.activityId
          ? tx('Students answer the quiz on their devices; results appear here as they submit. The team bonus (up to +{n}) comes from the average of its present members; a present student without an answer counts 0. You can correct any result.', { n: view.settings.quizPoints })
          : tx('Type each present student’s result out of {max}. The team bonus (up to +{n}) comes from the average of its present members.', { max, n: view.settings.quizPoints })}
      </p>
      <div className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
        {view.teams.map((t) => (
          <div key={t.id}>
            <p className="mt-2 text-sm font-semibold text-[var(--wq-text)]">{t.name}</p>
            <ul className="space-y-1">
              {s.members.filter((m) => m.teamId === t.id).map((m) => (
                <li key={m.id} className={cn('flex items-center gap-2 text-sm', m.absent && 'opacity-50')} data-testid="quiz-row" data-member={m.name}>
                  <span className="min-w-0 flex-1 truncate">{m.name}</span>
                  <span className="text-xs text-[var(--wq-text-muted)]" data-testid="quiz-auto">
                    {m.absent ? tx('absent') : q?.activityId ? (m.quiz.auto !== null ? `${fmt(m.quiz.auto)}/${max}` : tx('no answer yet')) : ''}
                  </span>
                  <input
                    className={cn(fieldClass, 'w-16 py-0.5 text-right text-xs')}
                    inputMode="decimal"
                    disabled={m.absent}
                    defaultValue={m.quiz.manual !== null ? fmt(m.quiz.manual) : ''}
                    key={`${view.day}-${q?.activityId ?? ''}-${m.id}-${m.quiz.manual ?? ''}`}
                    placeholder={q?.activityId ? tx('correct') : `/${max}`}
                    aria-label={tx('Result for {name} (out of {max})', { name: m.name, max })}
                    onBlur={(e) => {
                      const text = e.target.value.trim().replace(',', '.');
                      const value = text === '' ? null : Number(text);
                      if (value !== null && !Number.isFinite(value)) return;
                      if (value === m.quiz.manual) return;
                      void run(() => setQuizResult({ offeringId, day: view.day, userId: m.id, value }));
                    }}
                  />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

function SettingsPanel({ view, offeringId, run, pending }: { view: BoardView; offeringId: string; run: Run; pending: boolean }) {
  const tx = useTx();
  const [form, setForm] = useState<BoardSettings>(view.settings);
  const [saved, setSaved] = useState(false);
  const fields: [keyof BoardSettings, string, number, number][] = [
    ['answer', txKey('Good answer (team)'), 0, 20],
    ['milestone', txKey('Milestone finished (team)'), 0, 20],
    ['member', txKey('A student’s contribution'), 0, 20],
    ['nailed', txKey('Reporter: nailed it'), 0, 20],
    ['partly', txKey('Reporter: partly'), 0, 20],
    ['allIn', txKey('“All in” bonus: every present member contributed'), 0, 20],
    ['quizPoints', txKey('Exit quiz: points for a perfect team average (0 = off)'), 0, 30],
    ['quizMax', txKey('Exit quiz typed by hand: results out of'), 1, 100],
    ['target', txKey('Class goal, all teams together (0 = off)'), 0, 9999],
  ];
  return (
    <section className="space-y-4 rounded-xl border border-[var(--wq-border)] bg-[var(--wq-card)] p-5" data-testid="board-settings">
      <p className="text-sm text-[var(--wq-text-muted)]">{tx('Point values for this class. Points already given keep their value; bonuses follow the new settings.')}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {fields.map(([key, label, min, max]) => (
          <label key={key} className="flex items-center justify-between gap-3 text-sm text-[var(--wq-text)]">
            {tx(label)}
            <input
              type="number"
              min={min}
              max={max}
              className={cn(fieldClass, 'w-24 py-1 text-right')}
              value={form[key]}
              onChange={(e) => {
                setSaved(false);
                setForm({ ...form, [key]: Math.max(min, Math.min(max, Math.round(Number(e.target.value) || 0))) });
              }}
            />
          </label>
        ))}
      </div>
      <div className="flex items-center gap-3">
        <Button
          variant="primary"
          pending={pending}
          onClick={async () => {
            await run(() => saveBoardSettings({ offeringId, settings: form }));
            setSaved(true);
          }}
        >
          {tx('Save settings')}
        </Button>
        <Button variant="ghost" onClick={() => { setForm(DEFAULT_BOARD_SETTINGS); setSaved(false); }}>{tx('Back to the defaults')}</Button>
        {saved && !pending && <span className="text-xs text-emerald-700">{tx('Saved')}</span>}
      </div>
    </section>
  );
}
