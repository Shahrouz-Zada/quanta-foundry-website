'use client';

import Link from 'next/link';
import { ClipboardCheck, Megaphone, UserX } from 'lucide-react';
import { useTx } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import type { BoardView } from '@/lib/live-board-server';
import { txKey } from '@/lib/ui-fr';
import { BoardLanes, roleName } from './BoardDisplay';
import { mmss, useBoard, useTicker, viewState } from './useBoard';

const ROLE_HINT: Record<string, string> = {
  Facilitator: txKey('Keep everyone involved and the discussion moving.'),
  Scribe: txKey('Write down the team’s answer and key points.'),
  Skeptic: txKey('Challenge the idea: “How do we know?”'),
  Timekeeper: txKey('Watch the time and keep the team on track.'),
  Checker: txKey('Check that everyone understands and agrees.'),
};

/** Students (and observers): their team, their role today, the reporter, the exit quiz, and the scores. */
export default function LiveBoardStudent({ offeringId, className, initial }: { offeringId: string; className: string; initial: BoardView }) {
  const tx = useTx();
  const { view, now } = useBoard(offeringId, initial, 4000);
  const r = view.reporter;
  const state = viewState(r, now());
  useTicker(state === 'thinking');
  const me = view.me;
  const myTeam = me?.teamId ?? null;
  const mine = r && myTeam === r.teamId;

  return (
    <div className="flex-1 bg-[var(--wq-canvas)] pb-20">
      <div className="mx-auto max-w-3xl space-y-4 px-4 pt-6 sm:px-6">
        <header>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--wq-accent)]">{tx('Live board')}</p>
          <h1 className="mt-1 text-2xl font-bold text-[var(--wq-text)]">{className}</h1>
        </header>

        {r && state && state !== 'result' && (
          <section
            className={cn('flex items-start gap-3 rounded-2xl p-4', r.isMe ? 'bg-[var(--wq-accent)] text-white' : mine ? 'border-2 border-[var(--wq-accent)] bg-[var(--wq-card)]' : 'border border-[var(--wq-border)] bg-[var(--wq-card)]')}
            role="status"
            aria-live="polite"
            data-testid="reporter-banner"
          >
            <Megaphone className="mt-0.5 h-6 w-6 shrink-0" aria-hidden="true" />
            <div>
              {state === 'thinking' ? (
                <>
                  <p className="text-lg font-bold">{mine ? tx('Your team is up: think together!') : tx('{team} is preparing an answer', { team: r.teamName })}</p>
                  <p className="text-sm opacity-80">
                    {tx('A reporter will be named in {time}.', { time: mmss(Math.max(0, Math.ceil((r.until - now()) / 1000))) })}
                  </p>
                </>
              ) : r.isMe ? (
                <>
                  <p className="text-xl font-extrabold">{tx('You are the reporter!')}</p>
                  <p className="text-sm opacity-90">{tx('Share your team’s answer with the class.')}</p>
                </>
              ) : (
                <p className="text-lg font-bold">{tx('Reporter: {name} ({team})', { name: r.name ?? '', team: r.teamName })}</p>
              )}
            </div>
          </section>
        )}
        {r && state === 'result' && (
          <p className="rounded-2xl border border-emerald-300 bg-emerald-50 p-3 text-sm font-semibold text-emerald-900" data-testid="reporter-banner">
            {tx('{team} +{n} for the reporter’s answer', { team: r.teamName, n: r.points ?? 0 })}
          </p>
        )}

        {me && (
          <section className="rounded-2xl border border-[var(--wq-border)] bg-[var(--wq-card)] p-4" data-testid="my-team">
            {me.teamName ? (
              <p className="text-sm text-[var(--wq-text-muted)]">
                {tx('Your team')}: <strong className="text-base text-[var(--wq-text)]">{me.teamName}</strong>
                {(() => {
                  const t = view.teams.find((x) => x.id === myTeam);
                  return t ? <span className="ml-2 font-mono text-lg font-bold text-[var(--wq-text)]">{t.score}</span> : null;
                })()}
              </p>
            ) : (
              <p className="text-sm text-[var(--wq-text-muted)]">{tx('You are not in a team yet. Ask your instructor.')}</p>
            )}
            {me.absent && (
              <p className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-2 py-1 text-xs text-amber-900">
                <UserX className="h-3.5 w-3.5" aria-hidden="true" /> {tx('You are marked absent today. Tell your instructor if this is wrong.')}
              </p>
            )}
            {me.role && (
              <div className="mt-3 rounded-xl bg-[var(--wq-canvas-alt)] p-3" data-testid="my-role">
                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--wq-text-muted)]">{tx('Your role today')}</p>
                <p className="text-lg font-bold text-[var(--wq-text)]">{roleName(tx, me.role)}</p>
                {ROLE_HINT[me.role] && <p className="text-sm text-[var(--wq-text-muted)]">{tx(ROLE_HINT[me.role])}</p>}
              </div>
            )}
          </section>
        )}

        {view.quiz?.activityId && !view.quiz.counted && (
          <Link
            href={`/workspace-q/${offeringId}/activities/${view.quiz.activityId}`}
            className="flex items-center gap-3 rounded-2xl border border-[var(--wq-accent)] bg-[var(--wq-card)] p-4 font-semibold text-[var(--wq-text)] hover:bg-[var(--wq-canvas-alt)]"
            data-testid="quiz-link"
          >
            <ClipboardCheck className="h-5 w-5 text-[var(--wq-accent)]" aria-hidden="true" />
            <span>
              {tx('Exit quiz')}: {view.quiz.title}
              <span className="block text-xs font-normal text-[var(--wq-text-muted)]">{tx('Your answer counts for your team’s average.')}</span>
            </span>
          </Link>
        )}

        <BoardLanes view={view} highlightTeam={myTeam} />
        <p className="text-xs text-[var(--wq-text-muted)]">
          {tx('Points come from good answers, finished milestones, the random reporter and the exit quiz. When every present member of a team contributes, the team gets the “All in” bonus.')}
        </p>
      </div>
    </div>
  );
}
