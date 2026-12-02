'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Download, Eye, EyeOff, GraduationCap } from 'lucide-react';
import { clearGrade, saveGrade, setGradesReleased } from '@/app/workspace-q/classes/grading-actions';
import { cn } from '@/lib/utils';
import { MAX_COMMENT, MAX_REASON, formatMark, parseMark, rubricTotal, scoreToMark, type GradingConfig } from '@/lib/grading';
import type { Score } from '@/lib/workspace-activities';
import type { ActivityInfo, ReviewRow } from '@/lib/workspace-activities-server';
import { formatClassDate } from '@/lib/workspace-materials';
import { Button, ErrorText, fieldClass, useAction } from '@/components/workspace/files/ui';
import { useTranslation, useTx } from '@/lib/i18n';

const h3 = 'text-xs font-semibold uppercase tracking-wide text-[var(--wq-text-muted)]';

/** Top of the Answers tab when the activity is graded: how many have a mark, release, export. */
export function GradesBar({ activity, rows }: { activity: ActivityInfo; rows: ReviewRow[] }) {
  const router = useRouter();
  const tx = useTx();
  const { lang } = useTranslation();
  const release = useAction();
  if (!activity.grading) {
    return (
      <p className="rounded-xl border border-dashed border-[var(--wq-border)] p-3 text-sm text-[var(--wq-text-muted)]" data-testid="not-graded">
        {tx('This activity isn’t graded. To give marks, turn on grading in')} <strong>{tx('Settings and questions')}</strong>.
      </p>
    );
  }
  const graded = rows.filter((r) => r.grade?.mark != null).length;
  const released = activity.gradesReleasedAt !== null;
  return (
    <section className={cn('flex flex-col gap-3 rounded-xl border p-3 sm:flex-row sm:items-center sm:justify-between', released ? 'border-emerald-300 bg-emerald-50/60' : 'border-[var(--wq-border)] bg-[var(--wq-card)]')} data-testid="grades-bar">
      <div className="flex items-start gap-2 text-sm text-[var(--wq-text)]">
        <GraduationCap className="mt-0.5 h-5 w-5 shrink-0 text-[var(--wq-accent)]" aria-hidden="true" />
        <div>
          <p>
            {tx(activity.submitter === 'TEAM' ? '{n} of {total} teams have a mark' : '{n} of {total} students have a mark', { n: graded, total: rows.length })}
            <span className="text-[var(--wq-text-muted)]"> · {activity.grading.mode === 'rubric' ? tx('rubric, scaled to 20') : tx('mark out of 20')}</span>
          </p>
          <p className="text-xs text-[var(--wq-text-muted)]">
            {released
              ? tx('Released {date}: students see their mark and your comment, and any change as soon as you save it.', { date: formatClassDate(activity.gradesReleasedAt!, lang) })
              : tx('Students don’t see any mark yet. Grade everyone, then release them all at once.')}
          </p>
        </div>
      </div>
      <div className="flex shrink-0 flex-wrap gap-2">
        <a
          href={`/api/workspace-q/activities/${activity.id}/marks`}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--wq-border)] bg-[var(--wq-card)] px-3 py-2 text-sm font-medium text-[var(--wq-text)] hover:border-[var(--wq-border-hover)]"
        >
          <Download className="h-4 w-4" aria-hidden="true" /> {tx('Marks (CSV)')}
        </a>
        <Button
          variant={released ? 'secondary' : 'primary'}
          pending={release.pending}
          onClick={() => release.run(() => setGradesReleased({ activityId: activity.id, released: !released }), () => router.refresh())}
        >
          {released ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
          {released ? tx('Hide marks again') : tx('Release marks to students')}
        </Button>
      </div>
      <ErrorText>{release.error}</ErrorText>
    </section>
  );
}

/** Small mark shown on a review row's header. */
export function MarkPill({ mark }: { mark: number }) {
  const { lang } = useTranslation();
  return (
    <span className="rounded-full bg-[var(--wq-accent)] px-2 py-0.5 text-xs font-semibold text-white" data-testid="row-mark">
      {formatMark(mark, lang)}/20
    </span>
  );
}

interface AdjustState {
  on: boolean;
  mark: string;
  reason: string;
}

/** Staff: the grade of one team (or student) on a graded activity. */
export default function GradePanel({
  activity,
  grading,
  row,
  score,
}: {
  activity: ActivityInfo;
  grading: GradingConfig;
  row: ReviewRow;
  /** Quiz or card sort score of the current answer, to suggest a mark */
  score: Score | null;
}) {
  const router = useRouter();
  const tx = useTx();
  const { lang } = useTranslation();
  const save = useAction();
  const clear = useAction();
  const g = row.grade ?? null;
  const team = activity.submitter === 'TEAM';

  const [picks, setPicks] = useState<Record<string, string>>(g?.rubric ?? {});
  const [markText, setMarkText] = useState(g?.mark != null ? formatMark(g.mark, lang) : '');
  const [comment, setComment] = useState(g?.comment ?? '');
  // Who can receive the mark: today's members and anyone who received it before.
  const people = useMemo(() => {
    const list = [...row.memberUsers];
    for (const m of g?.members ?? []) if (!list.some((p) => p.id === m.id)) list.push(m);
    return list;
  }, [row.memberUsers, g]);
  const [recipients, setRecipients] = useState<Set<string>>(new Set(g ? g.members.map((m) => m.id) : row.memberUsers.map((m) => m.id)));
  const [adjust, setAdjust] = useState<Record<string, AdjustState>>(() =>
    Object.fromEntries((g?.adjustments ?? []).map((a) => [a.userId, { on: true, mark: formatMark(a.mark, lang), reason: a.reason }])),
  );
  const [dirty, setDirty] = useState(false);
  // The mark follows the rubric until it is typed by hand.
  const [manual, setManual] = useState(() => g?.mark != null && (grading.mode !== 'rubric' || rubricTotal(grading.criteria, g.rubric).suggested !== g.mark));
  const touch = () => setDirty(true);

  const total = grading.mode === 'rubric' ? rubricTotal(grading.criteria, picks) : null;
  const scoreMark = score ? scoreToMark(score.score, score.max) : null;
  const parsed = parseMark(markText);

  function pick(criterionId: string, levelId: string) {
    const next = { ...picks, [criterionId]: picks[criterionId] === levelId ? '' : levelId };
    if (!next[criterionId]) delete next[criterionId];
    setPicks(next);
    touch();
    const t = rubricTotal(grading.criteria, next);
    if (!manual && t.suggested !== null) setMarkText(formatMark(t.suggested, lang));
  }

  function onSave() {
    if (!parsed.ok) return save.setError(tx(parsed.error));
    const adjustments: { userId: string; mark: number; reason: string }[] = [];
    for (const [userId, a] of Object.entries(adjust)) {
      if (!a.on || !recipients.has(userId)) continue;
      const m = parseMark(a.mark);
      const who = people.find((p) => p.id === userId)?.name ?? tx('a student');
      if (!m.ok || m.mark === null) return save.setError(tx('Enter the adjusted mark for {name} (0 to 20).', { name: who }));
      if (!a.reason.trim()) return save.setError(tx('Give a short reason for {name}’s mark (they see it).', { name: who }));
      adjustments.push({ userId, mark: m.mark, reason: a.reason.trim() });
    }
    save.run(
      () =>
        saveGrade({
          activityId: activity.id,
          ownerKey: row.ownerKey,
          mark: parsed.mark,
          rubric: picks,
          comment,
          recipients: [...recipients],
          adjustments,
        }),
      () => {
        setDirty(false);
        router.refresh();
      },
    );
  }

  return (
    <div className="space-y-4 rounded-xl border border-[var(--wq-accent)]/40 bg-[var(--wq-canvas-alt)]/40 p-4" data-testid="grade-panel">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-sm font-semibold text-[var(--wq-text)]">
          <GraduationCap className="h-4 w-4 text-[var(--wq-accent)]" aria-hidden="true" /> {tx('Grade')}
        </p>
        <p className="text-xs text-[var(--wq-text-muted)]">
          {g?.gradedAt
            ? g.gradedBy
              ? tx('Saved {date} by {name}', { date: formatClassDate(g.gradedAt, lang), name: g.gradedBy })
              : tx('Saved {date}', { date: formatClassDate(g.gradedAt, lang) })
            : tx('Not graded yet')}
          {dirty && <span className="ml-1 font-semibold text-amber-800">· {tx('unsaved changes')}</span>}
        </p>
      </div>

      {grading.mode === 'rubric' && (
        <div className="space-y-2">
          <p className={h3}>{tx('Rubric')}</p>
          {grading.criteria.map((c) => (
            <div key={c.id} className="rounded-lg border border-[var(--wq-border)] bg-[var(--wq-card)] p-2.5">
              <p className="text-sm font-medium text-[var(--wq-text)]">{c.title}</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5" role="radiogroup" aria-label={c.title}>
                {c.levels.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    role="radio"
                    aria-checked={picks[c.id] === l.id}
                    title={l.description}
                    onClick={() => pick(c.id, l.id)}
                    className={cn(
                      'rounded-full border px-2.5 py-1 text-xs',
                      picks[c.id] === l.id
                        ? 'border-[var(--wq-accent)] bg-[var(--wq-accent)] font-semibold text-white'
                        : 'border-[var(--wq-border)] text-[var(--wq-text)] hover:border-[var(--wq-accent)]',
                    )}
                  >
                    {l.label} · {formatMark(l.points, lang)}
                  </button>
                ))}
              </div>
            </div>
          ))}
          {total && (
            <p className="text-xs text-[var(--wq-text-muted)]" data-testid="rubric-total">
              {tx('Rubric: {points} / {max} points', { points: formatMark(total.points, lang), max: formatMark(total.max, lang) })}
              {total.suggested !== null ? ` → ${formatMark(total.suggested, lang)}/20` : ` (${tx('pick a level for every criterion')})`}
            </p>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-end gap-3">
        <label className="text-xs font-medium text-[var(--wq-text-muted)]">
          {tx('Mark')}
          <span className="mt-1 flex items-center gap-1">
            <input
              className={cn(fieldClass, 'w-24 text-right text-base font-semibold tabular-nums')}
              value={markText}
              onChange={(e) => {
                setMarkText(e.target.value);
                setManual(true);
                touch();
              }}
              inputMode="decimal"
              placeholder="—"
              aria-label={tx('Mark out of 20')}
              aria-invalid={!parsed.ok}
            />
            <span className="text-sm text-[var(--wq-text)]">/20</span>
          </span>
        </label>
        {total?.suggested != null && parsed.ok && parsed.mark !== total.suggested && (
          <Button size="sm" variant="ghost" onClick={() => { setMarkText(formatMark(total.suggested!, lang)); setManual(false); touch(); }}>
            {tx('Use rubric mark {mark}', { mark: formatMark(total.suggested, lang) })}
          </Button>
        )}
        {scoreMark !== null && score && parsed.ok && parsed.mark !== scoreMark && (
          <Button size="sm" variant="ghost" onClick={() => { setMarkText(formatMark(scoreMark, lang)); touch(); }}>
            {tx('Use quiz score {score}/{max} → {mark}', { score: score.score, max: score.max, mark: formatMark(scoreMark, lang) })}
          </Button>
        )}
        {!parsed.ok && <p className="text-xs text-red-600">{tx(parsed.error)}</p>}
      </div>

      <label className="block text-xs font-medium text-[var(--wq-text-muted)]">
        {team ? tx('Comment for the team (shown with the mark)') : tx('Comment for the student (shown with the mark)')}
        <textarea
          className={cn(fieldClass, 'mt-1 min-h-20 w-full')}
          value={comment}
          maxLength={MAX_COMMENT}
          onChange={(e) => {
            setComment(e.target.value);
            touch();
          }}
          placeholder={tx('What was good, what to improve…')}
        />
      </label>

      {team && (
        <div className="space-y-1.5">
          <p className={h3}>{tx('Who receives this mark')}</p>
          {people.length === 0 && <p className="text-xs text-[var(--wq-text-muted)]">{tx('This team has no members.')}</p>}
          <ul className="space-y-1.5">
            {people.map((p) => {
              const inTeam = row.memberUsers.some((m) => m.id === p.id);
              const before = g?.members.some((m) => m.id === p.id) ?? false;
              const a = adjust[p.id] ?? { on: false, mark: '', reason: '' };
              const checked = recipients.has(p.id);
              return (
                <li key={p.id} className="rounded-lg bg-[var(--wq-card)] px-2.5 py-1.5 text-sm" data-testid="recipient">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          const next = new Set(recipients);
                          if (e.target.checked) next.add(p.id);
                          else next.delete(p.id);
                          setRecipients(next);
                          touch();
                        }}
                      />
                      <span className="font-medium text-[var(--wq-text)]">{p.name}</span>
                    </label>
                    {!inTeam && <span className="text-xs text-amber-800">{tx('no longer in the team')}</span>}
                    {inTeam && g && !before && <span className="text-xs text-amber-800">{tx('joined after grading')}</span>}
                    {checked && (
                      <label className="ml-auto flex items-center gap-1.5 text-xs text-[var(--wq-text-muted)]">
                        <input
                          type="checkbox"
                          checked={a.on}
                          onChange={(e) => {
                            setAdjust({ ...adjust, [p.id]: { ...a, on: e.target.checked } });
                            touch();
                          }}
                        />
                        {tx('Own mark')}
                      </label>
                    )}
                  </div>
                  {checked && a.on && (
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 pl-6">
                      <input
                        className={cn(fieldClass, 'w-20 py-1 text-right tabular-nums')}
                        value={a.mark}
                        inputMode="decimal"
                        aria-label={tx('Own mark for {name}', { name: p.name })}
                        placeholder="/20"
                        onChange={(e) => {
                          setAdjust({ ...adjust, [p.id]: { ...a, mark: e.target.value } });
                          touch();
                        }}
                      />
                      <input
                        className={cn(fieldClass, 'min-w-0 flex-1 py-1')}
                        value={a.reason}
                        maxLength={MAX_REASON}
                        aria-label={tx('Reason for {name}’s mark', { name: p.name })}
                        placeholder={tx('Reason (the student sees it), e.g. absent for the presentation')}
                        onChange={(e) => {
                          setAdjust({ ...adjust, [p.id]: { ...a, reason: e.target.value } });
                          touch();
                        }}
                      />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          <p className="text-xs text-[var(--wq-text-muted)]">{tx('Each ticked student gets the team mark, unless you give them their own mark with a reason.')}</p>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Button variant="primary" onClick={onSave} pending={save.pending}>
          {tx('Save grade')}
        </Button>
        {g && (
          <Button
            variant="ghost"
            pending={clear.pending}
            onClick={() => clear.run(() => clearGrade({ activityId: activity.id, ownerKey: row.ownerKey }), () => router.refresh())}
          >
            {tx('Clear grade')}
          </Button>
        )}
        {activity.gradesReleasedAt && <span className="text-xs text-[var(--wq-text-muted)]">{tx('Marks are released: the change is visible as soon as you save.')}</span>}
      </div>
      <ErrorText>{save.error ?? clear.error}</ErrorText>
    </div>
  );
}
