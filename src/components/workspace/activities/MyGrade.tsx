'use client';

import { GraduationCap } from 'lucide-react';
import { useTranslation } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { formatMark } from '@/lib/grading';
import type { MyGrade as MyGradeData } from '@/lib/grading-server';
import ScientificText from '@/components/workspace/studio/ScientificText';

/** A student's released mark on an activity: the mark, the rubric levels picked, and the comment. */
export default function MyGrade({ grade }: { grade: MyGradeData }) {
  const { t, lang } = useTranslation();
  const hasMark = grade.mark !== null;
  return (
    <section className="space-y-4 rounded-2xl border border-[var(--wq-accent)] bg-[var(--wq-card)] p-5" data-testid="my-grade">
      {hasMark ? (
        <div className="flex flex-wrap items-center gap-3">
          <GraduationCap className="h-7 w-7 shrink-0 text-[var(--wq-accent)]" aria-hidden="true" />
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--wq-text-muted)]">{t('grade.title')}</p>
            <p className="text-3xl font-bold tabular-nums text-[var(--wq-text)]" data-testid="my-mark">
              {t('grade.outOf', { mark: formatMark(grade.mark!, lang) })}
            </p>
          </div>
        </div>
      ) : (
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--wq-text-muted)]">{t('grade.feedbackOnly')}</p>
      )}

      {grade.reason !== null && (
        <div className="rounded-lg bg-[var(--wq-canvas-alt)] px-3 py-2 text-sm text-[var(--wq-text)]">
          {grade.teamMark !== null && <p className="text-xs text-[var(--wq-text-muted)]">{t('grade.teamMark', { mark: formatMark(grade.teamMark, lang) })}</p>}
          <p>{t('grade.ownMark', { reason: grade.reason })}</p>
        </div>
      )}

      {grade.rubric && grade.rubric.criteria.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--wq-text-muted)]">{t('grade.rubric')}</p>
          <ul className="space-y-2">
            {grade.rubric.criteria.map((c) => {
              const picked = grade.rubric!.picks[c.id];
              return (
                <li key={c.id} className="rounded-lg border border-[var(--wq-border)] p-3">
                  <p className="text-sm font-semibold text-[var(--wq-text)]">{c.title}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {c.levels.map((l) => (
                      <span
                        key={l.id}
                        title={l.description}
                        className={cn(
                          'rounded-full border px-2.5 py-1 text-xs',
                          l.id === picked
                            ? 'border-[var(--wq-accent)] bg-[var(--wq-accent)] font-semibold text-white'
                            : 'border-[var(--wq-border)] text-[var(--wq-text-muted)]',
                        )}
                        aria-current={l.id === picked ? 'true' : undefined}
                      >
                        {l.label} · {t('grade.points', { points: formatMark(l.points, lang) })}
                      </span>
                    ))}
                  </div>
                  {c.levels.find((l) => l.id === picked)?.description && (
                    <p className="mt-1.5 text-xs text-[var(--wq-text-muted)]">{c.levels.find((l) => l.id === picked)!.description}</p>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {grade.comment.trim() && (
        <div className="space-y-1">
          {hasMark && <p className="text-xs font-semibold uppercase tracking-wide text-[var(--wq-text-muted)]">{t('grade.feedback')}</p>}
          <ScientificText source={grade.comment} />
        </div>
      )}
    </section>
  );
}
