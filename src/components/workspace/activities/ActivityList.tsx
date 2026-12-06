'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, ClipboardList, Plus } from 'lucide-react';
import { createActivity } from '@/app/workspace-q/classes/activity-actions';
import { useTranslation, useTx } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { ACTIVITY_KINDS, type ActivityKind } from '@/lib/workspace-activities';
import type { ActivitySummary } from '@/lib/workspace-activities-server';
import { formatClassDate, pickTitle } from '@/lib/workspace-materials';
import { Button, ErrorText, fieldClass, useAction } from '@/components/workspace/files/ui';
import { StatusPill } from './ActivityHeader';
import { formatMark } from '@/lib/grading';
import { txKey } from '@/lib/ui-fr';

const kindEn: Record<ActivityKind, string> = {
  SHORT_ANSWER: txKey('Short answers'),
  FORM: txKey('Mixed answer (text, links, files)'),
  QUIZ: txKey('Quiz (marked automatically)'),
  CARD_SORT: txKey('Card sort'),
  FILE: txKey('File upload'),
  LINK: txKey('Link'),
};

/** Activities of one session on the class page (de-boxed hairline rows in Scientific Studio V3.1). */
export default function ActivityList({
  offeringId,
  sessionId,
  activities,
  staff,
  canManage = staff,
  deboxed = true,
}: {
  offeringId: string;
  sessionId: string | null;
  activities: ActivitySummary[];
  staff: boolean;
  canManage?: boolean;
  deboxed?: boolean;
}) {
  const { t, lang } = useTranslation();
  const tx = useTx();
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<ActivityKind>('SHORT_ANSWER');
  const create = useAction();

  const showAuthoring = staff && canManage;
  if (!showAuthoring && activities.length === 0) return null;

  return (
    <div className="space-y-2">
      {activities.length > 0 && (
        <ul className={cn(deboxed ? 'divide-y divide-[var(--wq-border)]' : 'space-y-2')}>
          {activities.map((a) => (
            <li key={a.id}>
              <Link
                href={`/workspace-q/${offeringId}/activities/${a.id}`}
                data-testid="activity"
                className={cn(
                  'group flex flex-col gap-2 transition sm:flex-row sm:items-center sm:justify-between',
                  deboxed
                    ? 'rounded-lg px-2 py-[var(--wq-space)] hover:bg-[var(--wq-accent-soft)]'
                    : 'rounded-xl border border-[var(--wq-border)] bg-[var(--wq-card)] p-3 hover:border-[var(--wq-accent)]',
                )}
              >
                <div className="flex min-w-0 items-start gap-3">
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--wq-accent-soft)] text-[var(--wq-accent-ink)]">
                    <ClipboardList className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[15px] font-semibold leading-snug text-[var(--wq-text)]">{pickTitle(a, lang)}</p>
                    <p className="mt-0.5 text-xs text-[var(--wq-text-muted)]">
                      {t(`activity.kind.${a.kind}`)}
                      {a.dueAt && ` · ${t('activity.due', { date: formatClassDate(a.dueAt, lang) })}`}
                      {a.window === 'not-open' && a.opensAt && ` · ${t('activity.opens', { date: formatClassDate(a.opensAt, lang) })}`}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2 text-xs">
                  {staff ? (
                    <>
                      {!a.visible && (
                        <span className="rounded-md bg-[var(--wq-canvas-alt)] px-2 py-0.5 font-semibold text-[var(--wq-text-muted)]">
                          {tx('Draft')}
                        </span>
                      )}
                      {a.counts && (
                        <span className="wq-mono text-[var(--wq-text-muted)]">
                          {tx('{n}/{total} submitted', { n: a.counts.submitted, total: a.counts.total })}
                        </span>
                      )}
                      {a.grades && (
                        <span
                          className={a.grades.released ? 'font-semibold text-emerald-700' : 'text-[var(--wq-text-muted)]'}
                          data-testid="list-graded"
                        >
                          · {a.grades.released ? tx('{n} marked, released', { n: a.grades.graded }) : tx('{n} marked', { n: a.grades.graded })}
                        </span>
                      )}
                    </>
                  ) : (
                    <>
                      {a.window === 'closed' && a.myStatus !== 'submitted' && a.myStatus !== 'late' && (
                        <span className="font-semibold text-red-700">{t('activity.window.closed')}</span>
                      )}
                      {a.myMark !== null && (
                        <span
                          className="wq-mono rounded-full bg-[var(--wq-accent)] px-2 py-0.5 font-semibold text-white"
                          data-testid="list-mark"
                        >
                          {t('grade.badge', { mark: formatMark(a.myMark, lang) })}
                        </span>
                      )}
                      {a.myStatus && <StatusPill status={a.myStatus} />}
                    </>
                  )}
                  <ArrowRight
                    className="hidden h-4 w-4 text-[var(--wq-text-muted)] transition-transform group-hover:translate-x-0.5 sm:block"
                    aria-hidden="true"
                  />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {showAuthoring &&
        (adding ? (
          <form
            className="flex flex-col gap-2 rounded-xl border border-dashed border-[var(--wq-border-hover)] p-3 sm:flex-row"
            onSubmit={(e) => {
              e.preventDefault();
              create.run(async () => {
                const r = await createActivity({ offeringId, sessionId, kind, titleEn: title });
                if (r.ok && r.activityId) router.push(`/workspace-q/${offeringId}/activities/${r.activityId}`);
                return r;
              });
            }}
          >
            <input
              className={cn(fieldClass, 'min-w-0 flex-1')}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={tx('Activity title, e.g. Mission 4')}
              aria-label={tx('Activity title')}
              maxLength={200}
              autoFocus
            />
            <select
              className={fieldClass}
              value={kind}
              onChange={(e) => setKind(e.target.value as ActivityKind)}
              aria-label={tx('Activity type')}
            >
              {ACTIVITY_KINDS.map((k) => (
                <option key={k} value={k}>
                  {tx(kindEn[k])}
                </option>
              ))}
            </select>
            <Button type="submit" variant="primary" pending={create.pending} disabled={!title.trim()}>
              {tx('Create')}
            </Button>
            <Button variant="ghost" onClick={() => setAdding(false)}>
              {tx('Cancel')}
            </Button>
          </form>
        ) : (
          <Button size="sm" variant="ghost" onClick={() => setAdding(true)}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            {tx('Add activity')}
          </Button>
        ))}
      <ErrorText>{create.error}</ErrorText>
    </div>
  );
}
