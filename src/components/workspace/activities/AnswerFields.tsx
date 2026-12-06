'use client';

import { useState, type ReactNode } from 'react';
import { useTranslation, useTx } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import {
  filesOfField,
  type ActivityConfig,
  type ActivityKind,
  type Answers,
  type AttachedFile,
  type FormField,
  type Score,
  type SubmitProblem,
} from '@/lib/workspace-activities';
import { CardSortBoard, QuizFields } from './ScoredFields';
import { fieldClass } from '@/components/workspace/files/ui';
import NotebookPreviewLink from '@/components/workspace/notebook/NotebookPreviewLink';
import ScientificText from '@/components/workspace/studio/ScientificText';

const unit: Partial<Record<FormField['type'], string>> = { euro: '€', percent: '%' };

/** Read-only list of attached files, with download and notebook preview. */
function FileList({ files, offeringId, empty }: { files: AttachedFile[]; offeringId?: string; empty: string }) {
  return (
    <ul className="space-y-1">
      {files.length === 0 ? (
        <li className="text-sm text-[var(--wq-text-muted)]">{empty}</li>
      ) : (
        files.map((f) => (
          <li key={f.versionId} className="flex flex-wrap items-center gap-x-3">
            <a
              href={`/api/workspace-q/files/${f.fileId}/download?version=${f.versionId}`}
              className="text-sm font-medium text-[var(--wq-accent-ink)] hover:underline"
            >
              {f.fileName}
            </a>
            {offeringId && (
              <NotebookPreviewLink offeringId={offeringId} fileId={f.fileId} versionId={f.versionId} fileName={f.fileName} plain />
            )}
          </li>
        ))
      )}
    </ul>
  );
}

/** A typed web address: clickable when it is one. */
function LinkValue({ url }: { url: string }) {
  if (!url) return <p className="mt-1 text-sm text-[var(--wq-text-muted)]">—</p>;
  return (
    <p className="mt-1 break-all text-sm">
      {/^https?:\/\//i.test(url) ? (
        <a href={url} target="_blank" rel="noopener noreferrer nofollow" className="text-[var(--wq-accent-ink)] hover:underline">
          {url}
        </a>
      ) : (
        url
      )}
    </p>
  );
}

/**
 * Editable long-text field with Write / Formatted preview tabs (Scientific Studio V3.1).
 * Keeps <textarea> mounted when previewing so caret selection and scroll position survive.
 */
function ScientificLongField({
  id,
  rows = 5,
  value,
  hasError,
  onChange,
  onFocus,
  onBlur,
}: {
  id: string;
  rows?: number;
  value: string;
  hasError: boolean;
  onChange?: (val: string) => void;
  onFocus?: () => void;
  onBlur?: () => void;
}) {
  const tx = useTx();
  const [mode, setMode] = useState<'write' | 'preview'>('write');

  return (
    <div className="mt-1.5 space-y-1.5">
      <div className="flex items-center gap-1">
        <button
          type="button"
          aria-pressed={mode === 'write'}
          onClick={() => setMode('write')}
          className={cn(
            'rounded-lg px-2.5 py-1 text-xs font-semibold transition',
            mode === 'write'
              ? 'bg-[var(--wq-accent-soft)] text-[var(--wq-accent-ink)] shadow-[inset_0_-2px_0_var(--wq-accent)]'
              : 'text-[var(--wq-text-muted)] hover:text-[var(--wq-text)]',
          )}
        >
          {tx('Write')}
        </button>
        <button
          type="button"
          aria-pressed={mode === 'preview'}
          onClick={() => setMode('preview')}
          className={cn(
            'rounded-lg px-2.5 py-1 text-xs font-semibold transition',
            mode === 'preview'
              ? 'bg-[var(--wq-accent-soft)] text-[var(--wq-accent-ink)] shadow-[inset_0_-2px_0_var(--wq-accent)]'
              : 'text-[var(--wq-text-muted)] hover:text-[var(--wq-text)]',
          )}
        >
          {tx('Formatted preview')}
        </button>
      </div>

      <textarea
        id={id}
        rows={rows}
        className={cn(fieldClass, 'wq-prose w-full', hasError && 'border-red-500', mode !== 'write' && 'hidden')}
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
        onFocus={onFocus}
        onBlur={onBlur}
        aria-invalid={hasError}
      />

      {mode === 'write' ? (
        <p className="text-xs text-[var(--wq-text-muted)]">
          {tx('Try **bold**, `code` or a formula like $C = 5 FP + 40 FN$.')}
        </p>
      ) : (
        <div className="min-h-[6rem] rounded-xl bg-[var(--wq-accent-soft)] p-3.5">
          {value.trim() ? (
            <ScientificText source={value} />
          ) : (
            <p className="text-sm text-[var(--wq-text-muted)]">{tx('Nothing written yet.')}</p>
          )}
        </div>
      )}
    </div>
  );
}

export function rangeText(f: { min: number | null; max: number | null }): string {
  if (f.min !== null && f.max !== null) return `${f.min} – ${f.max}`;
  if (f.min !== null) return `≥ ${f.min}`;
  if (f.max !== null) return `≤ ${f.max}`;
  return '';
}

/**
 * The questions or fields of an activity, as inputs (student) or as a
 * read-only answer (review, history). Values are kept as typed.
 */
export default function AnswerFields({
  kind,
  config,
  answers,
  editable,
  problems,
  onChange,
  onFocusField,
  score = null,
  offeringId,
  fileField,
}: {
  kind: ActivityKind;
  config: ActivityConfig;
  answers: Answers;
  editable: boolean;
  problems?: SubmitProblem[];
  onChange?: (id: string, value: string) => void;
  onFocusField?: (id: string | null) => void;
  /** Quiz and card sort: marks right and wrong answers when results are shown */
  score?: Score | null;
  /** Lets attached notebooks offer a read-only preview. */
  offeringId?: string;
  /** Form file fields on the student page: the attach / upload box (read-only lists otherwise). */
  fileField?: (field: FormField, name: string) => ReactNode;
}) {
  const { t, lang } = useTranslation();
  const problemFor = (id: string) => problems?.find((p) => p.id === id);
  const problemText = (p: SubmitProblem, f?: FormField) =>
    p.message === 'range' && f
      ? t('activity.problem.range', { range: rangeText(f) })
      : t(`activity.problem.${p.message}` as 'activity.problem.required');
  const label = 'block text-sm font-medium text-[var(--wq-text)]';

  if (kind === 'QUIZ') {
    return <QuizFields config={config} answers={answers} editable={editable} problems={problems} score={score} onChange={onChange} />;
  }
  if (kind === 'CARD_SORT') {
    return <CardSortBoard config={config} answers={answers} editable={editable} problems={problems} score={score} onChange={onChange} />;
  }

  if (kind === 'SHORT_ANSWER') {
    return (
      <div className="space-y-5">
        {config.questions.map((q, i) => {
          const prompt = (lang === 'fr' && q.promptFr) || q.promptEn;
          const p = problemFor(q.id);
          const value = answers.values[q.id] ?? '';
          return (
            <div key={q.id}>
              <label htmlFor={`a-${q.id}`} className={label}>
                {i + 1}. {prompt}
                {!q.required && <span className="ml-1 font-normal text-[var(--wq-text-muted)]">({t('activity.optional')})</span>}
              </label>
              {editable ? (
                q.long ? (
                  <ScientificLongField
                    id={`a-${q.id}`}
                    rows={5}
                    value={value}
                    hasError={!!p}
                    onChange={(v) => onChange?.(q.id, v)}
                    onFocus={() => onFocusField?.(q.id)}
                    onBlur={() => onFocusField?.(null)}
                  />
                ) : (
                  <input
                    id={`a-${q.id}`}
                    className={cn(fieldClass, 'mt-1.5 w-full', p && 'border-red-500')}
                    value={value}
                    onChange={(e) => onChange?.(q.id, e.target.value)}
                    onFocus={() => onFocusField?.(q.id)}
                    onBlur={() => onFocusField?.(null)}
                    aria-invalid={!!p}
                  />
                )
              ) : (
                <div className="mt-1 rounded-lg bg-[var(--wq-canvas-alt)] px-3 py-2 text-sm text-[var(--wq-text)]">
                  {value.trim() ? <ScientificText source={value} /> : '—'}
                </div>
              )}
              {p && <p role="alert" className="mt-1 text-xs text-red-600">{problemText(p)}</p>}
            </div>
          );
        })}
      </div>
    );
  }

  if (kind === 'FORM') {
    return (
      <div className="grid gap-4 sm:grid-cols-2">
        {config.fields.map((f) => {
          const name = (lang === 'fr' && f.labelFr) || f.labelEn;
          const p = problemFor(f.id);
          const value = answers.values[f.id] ?? '';
          const range = rangeText(f);
          const wide = f.type === 'longtext' || f.type === 'link' || f.type === 'file';
          if (f.type === 'file') {
            return (
              <div key={f.id} className="sm:col-span-2" data-testid="file-field">
                <p className={label}>
                  {name}
                  {!f.required && <span className="ml-1 font-normal text-[var(--wq-text-muted)]">({t('activity.optional')})</span>}
                </p>
                <div className="mt-1.5">
                  {fileField ? (
                    fileField(f, name)
                  ) : (
                    <FileList files={filesOfField(answers, f.id)} offeringId={offeringId} empty={t('activity.noFiles')} />
                  )}
                </div>
              </div>
            );
          }
          const common = {
            id: `a-${f.id}`,
            value,
            'aria-invalid': !!p,
            onFocus: () => onFocusField?.(f.id),
            onBlur: () => onFocusField?.(null),
          };
          return (
            <div key={f.id} className={cn(wide && 'sm:col-span-2')}>
              <label htmlFor={`a-${f.id}`} className={label}>
                {name}
                {unit[f.type] && <span className="ml-1 text-[var(--wq-text-muted)]">({unit[f.type]})</span>}
                {!f.required && <span className="ml-1 font-normal text-[var(--wq-text-muted)]">({t('activity.optional')})</span>}
              </label>
              {editable ? (
                f.type === 'choice' ? (
                  <select
                    {...common}
                    className={cn(fieldClass, 'mt-1.5 w-full', p && 'border-red-500')}
                    onChange={(e) => onChange?.(f.id, e.target.value)}
                  >
                    <option value="">{t('activity.choose')}</option>
                    {f.options.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                ) : f.type === 'link' ? (
                  <input
                    {...common}
                    type="url"
                    placeholder="https://"
                    className={cn(fieldClass, 'mt-1.5 w-full', p && 'border-red-500')}
                    onChange={(e) => onChange?.(f.id, e.target.value)}
                  />
                ) : f.type === 'longtext' ? (
                  <ScientificLongField
                    id={`a-${f.id}`}
                    rows={4}
                    value={value}
                    hasError={!!p}
                    onChange={(v) => onChange?.(f.id, v)}
                    onFocus={() => onFocusField?.(f.id)}
                    onBlur={() => onFocusField?.(null)}
                  />
                ) : (
                  <input
                    {...common}
                    inputMode={f.type === 'text' ? undefined : 'decimal'}
                    className={cn(fieldClass, 'wq-mono mt-1.5 w-full', p && 'border-red-500')}
                    onChange={(e) => onChange?.(f.id, e.target.value)}
                  />
                )
              ) : f.type === 'link' ? (
                <LinkValue url={value} />
              ) : f.type === 'longtext' ? (
                <div className="mt-1 rounded-lg bg-[var(--wq-canvas-alt)] px-3 py-2 text-sm text-[var(--wq-text)]">
                  {value.trim() ? <ScientificText source={value} /> : '—'}
                </div>
              ) : (
                <p className="wq-mono mt-1 whitespace-pre-wrap rounded-lg bg-[var(--wq-canvas-alt)] px-3 py-2 text-sm text-[var(--wq-text)]">
                  {value || '—'}
                </p>
              )}
              {editable && range && !p && <p className="wq-mono mt-1 text-xs text-[var(--wq-text-muted)]">{range}</p>}
              {p && <p role="alert" className="mt-1 text-xs text-red-600">{problemText(p, f)}</p>}
            </div>
          );
        })}
        {(() => {
          const fileFields = new Set(config.fields.filter((f) => f.type === 'file').map((f) => f.id));
          const orphans = (answers.files ?? []).filter((f) => !f.fieldId || !fileFields.has(f.fieldId));
          return orphans.length > 0 ? (
            <div className="sm:col-span-2">
              <p className={label}>{t('activity.otherFiles')}</p>
              <div className="mt-1.5">
                <FileList files={orphans} offeringId={offeringId} empty="" />
              </div>
            </div>
          ) : null;
        })()}
      </div>
    );
  }

  if (kind === 'LINK') {
    const p = problems?.find((x) => x.message === 'url');
    return (
      <div>
        <label htmlFor="a-url" className={label}>
          {t('activity.link')}
        </label>
        {editable ? (
          <input
            id="a-url"
            type="url"
            className={cn(fieldClass, 'mt-1.5 w-full', p && 'border-red-500')}
            placeholder="https://"
            value={answers.url ?? ''}
            onChange={(e) => onChange?.('__url', e.target.value)}
            onFocus={() => onFocusField?.('__url')}
            onBlur={() => onFocusField?.(null)}
          />
        ) : (
          <LinkValue url={answers.url ?? ''} />
        )}
        {p && <p role="alert" className="mt-1 text-xs text-red-600">{t('activity.problem.url')}</p>}
      </div>
    );
  }

  return <FileList files={answers.files ?? []} offeringId={offeringId} empty={t('activity.noFiles')} />;
}
