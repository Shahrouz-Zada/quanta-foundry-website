'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { setGrading } from '@/app/workspace-q/classes/grading-actions';
import { cn } from '@/lib/utils';
import { MAX_CRITERIA, MAX_LEVELS, criterionMax, formatMark, rubricMax, starterRubric, type RubricCriterion } from '@/lib/grading';
import { newItemId } from '@/lib/workspace-activities';
import type { ActivityInfo } from '@/lib/workspace-activities-server';
import { Button, ErrorText, fieldClass, useAction } from '@/components/workspace/files/ui';
import { useTranslation, useTx } from '@/lib/i18n';

type Mode = 'off' | 'direct' | 'rubric';
const h2 = 'text-sm font-semibold uppercase tracking-wide text-[var(--wq-text-muted)]';

function move<T>(list: T[], i: number, d: -1 | 1): T[] {
  const j = i + d;
  if (j < 0 || j >= list.length) return list;
  const copy = [...list];
  [copy[i], copy[j]] = [copy[j], copy[i]];
  return copy;
}

/** Staff, Settings tab: whether the activity is graded, and its rubric. */
export default function GradingSettings({ activity, hasGrades }: { activity: ActivityInfo; hasGrades: boolean }) {
  const router = useRouter();
  const tx = useTx();
  const { lang } = useTranslation();
  const save = useAction();
  const [mode, setMode] = useState<Mode>(activity.grading?.mode ?? 'off');
  const [criteria, setCriteria] = useState<RubricCriterion[]>(activity.grading?.criteria ?? []);
  const [saved, setSaved] = useState(false);

  const updateCriterion = (id: string, patch: Partial<RubricCriterion>) => {
    setCriteria(criteria.map((c) => (c.id === id ? { ...c, ...patch } : c)));
    setSaved(false);
  };
  const max = rubricMax(criteria);

  function onSave() {
    save.run(
      () => setGrading({ activityId: activity.id, grading: mode === 'off' ? null : { mode, criteria: mode === 'rubric' ? criteria : [] } }),
      () => {
        setSaved(true);
        router.refresh();
      },
    );
  }

  return (
    <section className="space-y-4 rounded-2xl border border-[var(--wq-border)] bg-[var(--wq-card)] p-4" data-testid="grading-settings">
      <h2 className={h2}>{tx('Grading')}</h2>
      <div className="flex flex-col gap-2 text-sm sm:flex-row sm:flex-wrap" role="radiogroup" aria-label={tx('How this activity is marked')}>
        {(
          [
            ['off', tx('Not graded')],
            ['direct', tx('Mark out of 20')],
            ['rubric', tx('Rubric (scaled to 20)')],
          ] as const
        ).map(([value, label]) => (
          <label
            key={value}
            className={cn(
              'flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2',
              mode === value ? 'border-[var(--wq-accent)] bg-[var(--wq-canvas-alt)]' : 'border-[var(--wq-border)]',
            )}
          >
            <input
              type="radio"
              name={`grading-${activity.id}`}
              checked={mode === value}
              onChange={() => {
                setMode(value);
                setSaved(false);
                if (value === 'rubric' && criteria.length === 0) setCriteria(starterRubric(newItemId, tx));
              }}
            />
            {label}
          </label>
        ))}
      </div>
      <p className="text-xs text-[var(--wq-text-muted)]">
        {mode === 'off'
          ? hasGrades
            ? tx('Marks have been given, so grading can’t be turned off until they are cleared.')
            : tx('No marks for this activity.')
          : mode === 'direct'
            ? tx('You type a mark out of 20 and a comment for each team or student.')
            : tx('You click a level for each criterion; the total is scaled to 20 (you can still change the mark by hand). Students see the levels you picked.')}
      </p>

      {mode === 'rubric' && (
        <div className="space-y-3">
          {criteria.map((c, i) => (
            <div key={c.id} className="space-y-2 rounded-xl border border-[var(--wq-border)] p-3" data-testid="rubric-criterion">
              <div className="flex items-center gap-2">
                <input
                  className={cn(fieldClass, 'min-w-0 flex-1 font-medium')}
                  value={c.title}
                  maxLength={200}
                  placeholder={tx('Criterion, e.g. Analysis')}
                  aria-label={tx('Criterion {n}', { n: i + 1 })}
                  onChange={(e) => updateCriterion(c.id, { title: e.target.value })}
                />
                <span className="shrink-0 text-xs text-[var(--wq-text-muted)]">{tx('max {points} pts', { points: formatMark(criterionMax(c), lang) })}</span>
                <Button size="sm" variant="ghost" onClick={() => setCriteria(move(criteria, i, -1))} aria-label={tx('Move criterion {n} up', { n: i + 1 })}>
                  <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setCriteria(move(criteria, i, 1))} aria-label={tx('Move criterion {n} down', { n: i + 1 })}>
                  <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setCriteria(criteria.filter((x) => x.id !== c.id))} aria-label={tx('Remove criterion {n}', { n: i + 1 })}>
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </div>
              <ul className="space-y-1.5 pl-2">
                {c.levels.map((l, j) => (
                  <li key={l.id} className="grid grid-cols-[minmax(0,10rem)_5rem_minmax(0,1fr)_auto] items-center gap-2">
                    <input
                      className={cn(fieldClass, 'py-1')}
                      value={l.label}
                      maxLength={120}
                      placeholder={tx('Level, e.g. Good')}
                      aria-label={tx('Criterion {n}, level {m} name', { n: i + 1, m: j + 1 })}
                      onChange={(e) => updateCriterion(c.id, { levels: c.levels.map((x) => (x.id === l.id ? { ...x, label: e.target.value } : x)) })}
                    />
                    <input
                      className={cn(fieldClass, 'py-1 text-right')}
                      type="number"
                      min={0}
                      max={100}
                      step={0.5}
                      value={Number.isFinite(l.points) ? l.points : 0}
                      aria-label={tx('Criterion {n}, level {m} points', { n: i + 1, m: j + 1 })}
                      onChange={(e) => updateCriterion(c.id, { levels: c.levels.map((x) => (x.id === l.id ? { ...x, points: Number(e.target.value) || 0 } : x)) })}
                    />
                    <input
                      className={cn(fieldClass, 'py-1')}
                      value={l.description ?? ''}
                      maxLength={500}
                      placeholder={tx('What it looks like (optional)')}
                      aria-label={tx('Criterion {n}, level {m} description', { n: i + 1, m: j + 1 })}
                      onChange={(e) => updateCriterion(c.id, { levels: c.levels.map((x) => (x.id === l.id ? { ...x, description: e.target.value } : x)) })}
                    />
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={c.levels.length <= 2}
                      onClick={() => updateCriterion(c.id, { levels: c.levels.filter((x) => x.id !== l.id) })}
                      aria-label={tx('Remove level {m} of criterion {n}', { n: i + 1, m: j + 1 })}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  </li>
                ))}
              </ul>
              {c.levels.length < MAX_LEVELS && (
                <Button size="sm" variant="ghost" onClick={() => updateCriterion(c.id, { levels: [...c.levels, { id: newItemId(), label: '', points: 0 }] })}>
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" /> {tx('Add a level')}
                </Button>
              )}
            </div>
          ))}
          <div className="flex flex-wrap items-center justify-between gap-2">
            {criteria.length < MAX_CRITERIA && (
              <Button
                size="sm"
                variant="secondary"
                onClick={() =>
                  setCriteria([
                    ...criteria,
                    {
                      id: newItemId(),
                      title: '',
                      levels: [
                        { id: newItemId(), label: tx('Good'), points: 2 },
                        { id: newItemId(), label: tx('Partly'), points: 1 },
                        { id: newItemId(), label: tx('Missing'), points: 0 },
                      ],
                    },
                  ])
                }
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" /> {tx('Add a criterion')}
              </Button>
            )}
            <p className="text-xs text-[var(--wq-text-muted)]" data-testid="rubric-max">
              {tx('Highest total: {points} points → 20/20', { points: formatMark(max, lang) })}
            </p>
          </div>
          {hasGrades && <p className="text-xs text-amber-800">{tx('Marks already given keep their value if you change the rubric; open a team’s grade and save it again to update it.')}</p>}
        </div>
      )}

      <div className="flex items-center gap-3">
        <Button variant="primary" onClick={onSave} pending={save.pending}>
          {tx('Save grading')}
        </Button>
        {saved && !save.pending && !save.error && <span className="text-xs text-emerald-700">{tx('Saved')}</span>}
      </div>
      <ErrorText>{save.error}</ErrorText>
    </section>
  );
}
