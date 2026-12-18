'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, ExternalLink, Link2, Loader2, MessageSquareText, Paperclip, Plus, Repeat, Send, Trash2, X } from 'lucide-react';
import {
  addReviewPair,
  attachReviewFile,
  detachReviewFile,
  getReview,
  removeReviewPair,
  ringReviewPairs,
  savePeerReviewSettings,
  saveReview,
  submitReview,
  type PeerReviewResult,
} from '@/app/workspace-q/classes/peer-review-actions';
import {
  DEFAULT_REVIEW_QUESTIONS,
  MAX_REVIEW_FILES,
  MAX_REVIEW_LINKS,
  MAX_REVIEW_QUESTIONS,
  peerReviewApplies,
  type PeerReviewSettings,
  type ReviewAnswers,
  type ReviewQuestion,
} from '@/lib/peer-review';
import type { GivingView, StaffPeerReview, StudentPeerReview } from '@/lib/peer-review-server';
import type { ActivityInfo } from '@/lib/workspace-activities-server';
import { formatClassDate } from '@/lib/workspace-materials';
import { useTranslation, useTx } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { Button, ErrorText, fieldClass } from '@/components/workspace/files/ui';
import { uploadOne } from '@/components/workspace/files/FileUploader';
import CommentsToggle from '@/components/workspace/discussion/CommentsToggle';
import NotebookPreviewLink from '@/components/workspace/notebook/NotebookPreviewLink';
import ExternalToolLink from '@/components/workspace/studio/ExternalToolLink';
import AnswerFields from './AnswerFields';
import AttachBox from './AttachBox';
import { StatusPill } from './ActivityHeader';

const qLabel = (q: ReviewQuestion, lang: 'en' | 'fr') => (lang === 'fr' && q.labelFr) || q.labelEn;

/** Feedback as sent (read-only): each question's answer, the links and the files. */
export function ReviewFeedback({ questions, answers, offeringId }: { questions: ReviewQuestion[]; answers: ReviewAnswers; offeringId: string }) {
  const { lang } = useTranslation();
  const tx = useTx();
  return (
    <div className="space-y-3" data-testid="review-feedback">
      {questions.map((q) => (
        <div key={q.id}>
          <p className="text-sm font-medium text-[var(--wq-text)]">{qLabel(q, lang)}</p>
          <p className="mt-1 whitespace-pre-wrap rounded-lg bg-[var(--wq-canvas-alt)] px-3 py-2 text-sm text-[var(--wq-text)]">{(answers.values[q.id] ?? '').trim() || '—'}</p>
        </div>
      ))}
      {answers.links.length > 0 && (
        <div>
          <p className="text-sm font-medium text-[var(--wq-text)]">{tx('Links')}</p>
          <ul className="mt-1 space-y-1">
            {answers.links.map((l) => (
              <li key={l.url} className="flex flex-wrap items-center gap-2 text-sm">
                <ExternalToolLink href={l.url} className="inline-flex items-center gap-1 font-medium text-[var(--wq-accent)] hover:underline">
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  {l.title || l.url}
                </ExternalToolLink>
                {l.title && <span className="break-all text-xs text-[var(--wq-text-muted)]">{l.url}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
      {answers.files.length > 0 && (
        <div>
          <p className="text-sm font-medium text-[var(--wq-text)]">{tx('Files')}</p>
          <ul className="mt-1 space-y-1">
            {answers.files.map((f) => (
              <li key={f.versionId} className="flex flex-wrap items-center gap-x-3 text-sm">
                <a href={`/api/workspace-q/files/${f.fileId}/download?version=${f.versionId}`} className="inline-flex items-center gap-1 font-medium text-[var(--wq-accent)] hover:underline">
                  <Paperclip className="h-3.5 w-3.5" aria-hidden="true" />
                  {f.fileName}
                </a>
                <NotebookPreviewLink offeringId={offeringId} fileId={f.fileId} versionId={f.versionId} fileName={f.fileName} plain />
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

// =============================================================================
// Students
// =============================================================================

/** A team's peer review on the activity page: the reviews it writes, and the feedback it received. */
export function PeerReviewStudentPanel({ activity, data }: { activity: ActivityInfo; data: StudentPeerReview }) {
  const { lang } = useTranslation();
  const tx = useTx();
  const s = data.settings;
  const instructions = (lang === 'fr' && s.instructionsFr) || s.instructionsEn;
  return (
    <section className="space-y-4" data-testid="peer-review" aria-labelledby="peer-review-title">
      <h2 id="peer-review-title" className="flex items-center gap-2 text-lg font-bold text-[var(--wq-text)]">
        <MessageSquareText className="h-5 w-5 text-[var(--wq-accent)]" aria-hidden="true" />
        {tx('Peer review')}
      </h2>
      {data.giving.length > 0 && (
        <div className="space-y-3">
          {instructions && <p className="whitespace-pre-wrap text-sm text-[var(--wq-text-muted)]">{instructions}</p>}
          {s.dueAt && (
            <p className="text-xs text-[var(--wq-text-muted)]">
              {data.open ? tx('Reviews are due {date}.', { date: formatClassDate(s.dueAt, lang) }) : tx('The review deadline has passed ({date}).', { date: formatClassDate(s.dueAt, lang) })}
            </p>
          )}
          {data.giving.map((g) => (
            <GivingCard key={g.reviewId} activity={activity} settings={s} open={data.open} initial={g} attachable={data.attachable} />
          ))}
        </div>
      )}
      {(data.received.length > 0 || data.awaiting.length > 0) && (
        <div className="space-y-3">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-[var(--wq-text-muted)]">{tx('Feedback on your work')}</h3>
          {data.received.map((r) => (
            <article key={r.reviewId} className="space-y-3 rounded-2xl border border-[var(--wq-accent)]/40 bg-[var(--wq-card)] p-4" data-testid="received-review" data-team={r.reviewerTeam.name}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-semibold text-[var(--wq-text)]">{tx('Feedback from {team}', { team: r.reviewerTeam.name })}</p>
                <span className="text-xs text-[var(--wq-text-muted)]">{tx('Sent {date}', { date: formatClassDate(r.submittedAt, lang) })}</span>
              </div>
              <ReviewFeedback questions={s.questions} answers={r.feedback} offeringId={activity.offeringId} />
              <CommentsToggle
                threadKey={r.thread.key}
                total={r.thread.total}
                unread={r.thread.unread}
                label={tx('Conversation with {team}', { team: r.reviewerTeam.name })}
                help={tx('Only your two teams and the instructor can read this.')}
                defaultOpen={r.thread.unread > 0}
              />
            </article>
          ))}
          {data.awaiting.length > 0 && (
            <p className="rounded-xl bg-[var(--wq-canvas-alt)] px-4 py-3 text-sm text-[var(--wq-text-muted)]" data-testid="awaiting-review">
              {tx('{teams} will review your work. Their feedback appears here as soon as they send it.', { teams: data.awaiting.join(', ') })}
            </p>
          )}
        </div>
      )}
    </section>
  );
}

function GivingCard({
  activity,
  settings,
  open,
  initial,
  attachable,
}: {
  activity: ActivityInfo;
  settings: PeerReviewSettings;
  open: boolean;
  initial: GivingView;
  attachable: StudentPeerReview['attachable'];
}) {
  const { t, lang } = useTranslation();
  const tx = useTx();
  const router = useRouter();
  const [view, setView] = useState(initial);
  const [values, setValues] = useState(initial.draft.values);
  const [saving, setSaving] = useState<'idle' | 'saving' | 'error'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [problems, setProblems] = useState<string[]>([]);
  const [sending, setSending] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [linkTitle, setLinkTitle] = useState('');
  const dirty = useRef(new Map<string, string>());
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const editable = open && view.work.visible;
  const team = view.reviewedTeam.name;

  function absorb(r: PeerReviewResult) {
    if (!r.ok) {
      setError(r.error);
      setSaving('error');
      if (r.problems) setProblems(r.problems);
      return false;
    }
    if (r.review) {
      setView(r.review);
      // Keep what is being typed; take teammates' changes for the rest.
      const next = { ...r.review.draft.values };
      for (const [k, v] of dirty.current) next[k] = v;
      setValues(next);
    }
    setError(null);
    setSaving('idle');
    return true;
  }

  async function flush() {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    if (dirty.current.size === 0) return;
    const changes = Object.fromEntries(dirty.current);
    dirty.current.clear();
    setSaving('saving');
    absorb(await saveReview({ reviewId: view.reviewId, values: changes }));
  }

  function onChange(id: string, value: string) {
    setValues((v) => ({ ...v, [id]: value }));
    dirty.current.set(id, value);
    setProblems((p) => p.filter((x) => x !== id));
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), 1200);
  }

  // Teammates write the same review: pick up their changes every 20 seconds.
  useEffect(() => {
    if (!editable) return;
    const poll = setInterval(async () => {
      if (dirty.current.size > 0 || document.visibilityState !== 'visible') return;
      const r = await getReview({ reviewId: view.reviewId });
      if (r.ok && r.review) absorb(r);
    }, 20_000);
    return () => clearInterval(poll);
  }, [editable, view.reviewId]);

  async function saveLinks(links: ReviewAnswers['links']) {
    setSaving('saving');
    return absorb(await saveReview({ reviewId: view.reviewId, links }));
  }

  async function onSend() {
    setSending(true);
    await flush();
    const r = await submitReview({ reviewId: view.reviewId });
    setSending(false);
    if (absorb(r)) router.refresh();
  }

  const sentNote = view.submittedAt ? tx('Sent {date} · {team} can read it.', { date: formatClassDate(view.submittedAt, lang), team }) : null;

  return (
    <article className="space-y-4 rounded-2xl border border-[var(--wq-border)] bg-[var(--wq-card)] p-4" data-testid="giving-review" data-team={team}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-semibold text-[var(--wq-text)]">{tx('Your team reviews {team}', { team })}</h3>
        <StatusPill status={view.status} />
      </div>

      <div className="rounded-xl border border-[var(--wq-border)] p-3">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--wq-text-muted)]">{tx('Their work')}</p>
        {view.work.visible && view.work.answers ? (
          <div data-testid="reviewed-work">
            <AnswerFields kind={activity.kind} config={activity.config} answers={view.work.answers} editable={false} offeringId={activity.offeringId} />
            {view.work.submittedAt && <p className="mt-2 text-xs text-[var(--wq-text-muted)]">{tx('Handed in {date}', { date: formatClassDate(view.work.submittedAt, lang) })}</p>}
          </div>
        ) : (
          <p className="text-sm text-[var(--wq-text-muted)]" data-testid="work-not-yet">
            {!view.work.submitted
              ? tx('{team} hasn’t handed in their work yet. It appears here once they submit it.', { team })
              : tx('Their work appears here after the hand-in deadline.')}
          </p>
        )}
      </div>

      {view.work.visible && (
        <div className="space-y-4">
          {settings.questions.map((q) => (
            <label key={q.id} className="block">
              <span className="text-sm font-medium text-[var(--wq-text)]">{qLabel(q, lang)}</span>
              {editable ? (
                <textarea
                  className={cn(fieldClass, 'mt-1.5 w-full', problems.includes(q.id) && 'border-red-500')}
                  rows={4}
                  value={values[q.id] ?? ''}
                  onChange={(e) => onChange(q.id, e.target.value)}
                  onBlur={() => void flush()}
                  maxLength={10_000}
                  aria-invalid={problems.includes(q.id)}
                />
              ) : (
                <span className="mt-1 block whitespace-pre-wrap rounded-lg bg-[var(--wq-canvas-alt)] px-3 py-2 text-sm text-[var(--wq-text)]">{(values[q.id] ?? '').trim() || '—'}</span>
              )}
              {problems.includes(q.id) && <span role="alert" className="mt-1 block text-xs text-red-600">{tx('Please answer this question.')}</span>}
            </label>
          ))}

          {settings.links && (
            <div className="space-y-2">
              <p className="text-sm font-medium text-[var(--wq-text)]">{tx('Links (optional)')}</p>
              <ul className="space-y-1">
                {view.draft.links.map((l) => (
                  <li key={l.url} className="flex flex-wrap items-center gap-2 rounded-lg bg-[var(--wq-canvas-alt)] px-3 py-1.5 text-sm">
                    <Link2 className="h-3.5 w-3.5 text-[var(--wq-accent)]" aria-hidden="true" />
                    <ExternalToolLink href={l.url} className="font-medium text-[var(--wq-accent)] hover:underline">
                      {l.title || l.url}
                    </ExternalToolLink>
                    {editable && (
                      <button
                        type="button"
                        className="ml-auto rounded p-1 text-[var(--wq-text-subtle)] hover:text-red-600"
                        aria-label={`${t('activity.remove')}: ${l.title || l.url}`}
                        onClick={() => void saveLinks(view.draft.links.filter((x) => x.url !== l.url))}
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
              {editable && view.draft.links.length < MAX_REVIEW_LINKS && (
                <form
                  className="grid gap-2 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto]"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (await saveLinks([...view.draft.links, { url: linkUrl, title: linkTitle.trim() }])) {
                      setLinkUrl('');
                      setLinkTitle('');
                    }
                  }}
                >
                  <input className={cn(fieldClass, 'min-w-0')} value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} inputMode="url" placeholder="https://" aria-label={tx('Web address')} />
                  <input className={cn(fieldClass, 'min-w-0')} value={linkTitle} onChange={(e) => setLinkTitle(e.target.value)} maxLength={200} placeholder={tx('Name (optional)')} aria-label={tx('Name of the link')} />
                  <Button type="submit" disabled={!linkUrl.trim()}>
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    {tx('Add link')}
                  </Button>
                </form>
              )}
            </div>
          )}

          {settings.files && (
            <div className="space-y-2">
              <p className="text-sm font-medium text-[var(--wq-text)]">{tx('Files (optional)')}</p>
              <AttachBox
                offeringId={activity.offeringId}
                files={view.draft.files}
                attachedVersionIds={new Set(view.draft.files.map((f) => f.versionId))}
                attachable={attachable}
                editable={editable}
                team
                max={MAX_REVIEW_FILES}
                missing={false}
                label={tx('Files (optional)')}
                onAttach={async (fileId) => void absorb(await attachReviewFile({ reviewId: view.reviewId, fileId }))}
                onUpload={async (file, progress) => {
                  progress('0%');
                  let savedId: string | null = null;
                  const problem = await uploadOne(file, {
                    offeringId: activity.offeringId,
                    space: 'team',
                    onProgress: (p) => progress(`${p}%`),
                    onSaving: () => progress(t('activity.uploading')),
                    onSaved: (id) => (savedId = id),
                  });
                  progress(null);
                  if (problem) setError(problem === 'tooBig' ? t('files.tooBig') : problem);
                  else if (savedId) absorb(await attachReviewFile({ reviewId: view.reviewId, fileId: savedId }));
                  router.refresh();
                }}
                onDetach={async (versionId) => void absorb(await detachReviewFile({ reviewId: view.reviewId, versionId }))}
              />
            </div>
          )}

          <div className="flex flex-col gap-2 border-t border-[var(--wq-border)] pt-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-xs text-[var(--wq-text-muted)]" aria-live="polite">
              {saving === 'saving' ? (
                <span className="inline-flex items-center gap-1">
                  <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" /> {t('activity.saving')}
                </span>
              ) : view.lastSavedAt ? (
                tx('Draft saved {time} by {name}. Only your team sees the draft.', {
                  time: new Date(view.lastSavedAt).toLocaleTimeString(lang === 'fr' ? 'fr-FR' : 'en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' }),
                  name: view.lastSavedBy ?? '—',
                })
              ) : (
                tx('Only your team sees the draft until you send it.')
              )}
              {sentNote && <p className="mt-0.5 font-medium text-emerald-700">{sentNote}</p>}
            </div>
            {editable && (
              <Button variant="primary" onClick={() => void onSend()} pending={sending}>
                <Send className="h-4 w-4" aria-hidden="true" />
                {view.submittedAt ? tx('Send again') : tx('Send our review to {team}', { team })}
              </Button>
            )}
          </div>
          {!open && <p className="text-xs text-[var(--wq-text-muted)]">{tx('The review deadline has passed; the feedback can no longer change.')}</p>}
          <ErrorText>{error}</ErrorText>
        </div>
      )}

      <CommentsToggle
        threadKey={view.thread.key}
        total={view.thread.total}
        unread={view.thread.unread}
        label={tx('Conversation with {team}', { team })}
        help={tx('Only your two teams and the instructor can read this.')}
        defaultOpen={view.thread.unread > 0}
      />
    </article>
  );
}

// =============================================================================
// Staff
// =============================================================================

/** Staff, Settings tab: turn peer review on, its questions, when it opens and its deadline. */
export function PeerReviewSettingsCard({ activity }: { activity: ActivityInfo }) {
  const tx = useTx();
  const router = useRouter();
  const start = activity.peerReview;
  const [enabled, setEnabled] = useState(start?.enabled ?? false);
  const [opens, setOpens] = useState<PeerReviewSettings['opens']>(start?.opens ?? 'deadline');
  const [due, setDue] = useState(activity.peerReviewDueLocal);
  const [instructionsEn, setInstructionsEn] = useState(start?.instructionsEn ?? '');
  const [instructionsFr, setInstructionsFr] = useState(start?.instructionsFr ?? '');
  const [questions, setQuestions] = useState<ReviewQuestion[]>(start?.questions ?? DEFAULT_REVIEW_QUESTIONS);
  const [links, setLinks] = useState(start?.links ?? true);
  const [files, setFiles] = useState(start?.files ?? true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  if (!peerReviewApplies(activity)) {
    return (
      <section className="rounded-2xl border border-[var(--wq-border)] bg-[var(--wq-card)] p-5 text-sm text-[var(--wq-text-muted)]" data-testid="peer-review-settings">
        <h2 className="mb-1 text-sm font-semibold uppercase tracking-wide">{tx('Peer review')}</h2>
        {tx('Peer review is for team activities (not quizzes or card sorts).')}
      </section>
    );
  }

  const update = (i: number, patch: Partial<ReviewQuestion>) => {
    setSaved(false);
    setQuestions((qs) => qs.map((q, k) => (k === i ? { ...q, ...patch } : q)));
  };

  return (
    <section className="space-y-4 rounded-2xl border border-[var(--wq-border)] bg-[var(--wq-card)] p-5" data-testid="peer-review-settings">
      <div>
        <h2 className="text-sm font-semibold uppercase tracking-wide text-[var(--wq-text-muted)]">{tx('Peer review')}</h2>
        <p className="mt-1 text-sm text-[var(--wq-text-muted)]">
          {tx('Each team reviews another team’s submitted work for this activity and sends feedback (text, links, files). The reviewed team sees it as soon as it is sent, with the reviewers’ team name. Only this activity’s work is shared, nothing else from their files.')}
        </p>
      </div>
      <label className="flex items-center gap-2 text-sm font-medium text-[var(--wq-text)]">
        <input type="checkbox" checked={enabled} onChange={(e) => { setEnabled(e.target.checked); setSaved(false); }} />
        {tx('Teams review each other’s work')}
      </label>
      {enabled && (
        <div className="space-y-4">
          <fieldset className="space-y-1 text-sm text-[var(--wq-text)]">
            <legend className="mb-1 font-medium">{tx('Reviewers see the other team’s work')}</legend>
            <label className="flex items-center gap-2">
              <input type="radio" name="opens" checked={opens === 'deadline'} onChange={() => { setOpens('deadline'); setSaved(false); }} />
              {tx('after the hand-in deadline (recommended)')}
            </label>
            <label className="flex items-center gap-2">
              <input type="radio" name="opens" checked={opens === 'submitted'} onChange={() => { setOpens('submitted'); setSaved(false); }} />
              {tx('as soon as that team submits')}
            </label>
          </fieldset>
          <label className="block text-sm font-medium text-[var(--wq-text)]">
            {tx('Review deadline (Paris time, optional)')}
            <input type="datetime-local" className={cn(fieldClass, 'mt-1 block')} value={due} onChange={(e) => { setDue(e.target.value); setSaved(false); }} />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-medium text-[var(--wq-text)]">
              {tx('Instructions for reviewers (English)')}
              <textarea className={cn(fieldClass, 'mt-1 w-full')} rows={3} value={instructionsEn} onChange={(e) => { setInstructionsEn(e.target.value); setSaved(false); }} />
            </label>
            <label className="block text-sm font-medium text-[var(--wq-text)]">
              {tx('Instructions for reviewers (French, optional)')}
              <textarea className={cn(fieldClass, 'mt-1 w-full')} rows={3} value={instructionsFr} onChange={(e) => { setInstructionsFr(e.target.value); setSaved(false); }} />
            </label>
          </div>
          <div className="space-y-2">
            <p className="text-sm font-medium text-[var(--wq-text)]">{tx('Questions for the reviewers')}</p>
            {questions.map((q, i) => (
              <div key={q.id} className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]" data-testid="review-question">
                <input className={fieldClass} value={q.labelEn} onChange={(e) => update(i, { labelEn: e.target.value })} maxLength={500} aria-label={tx('Question {n} (English)', { n: i + 1 })} />
                <input className={fieldClass} value={q.labelFr ?? ''} onChange={(e) => update(i, { labelFr: e.target.value })} maxLength={500} placeholder={tx('French (optional)')} aria-label={tx('Question {n} (French)', { n: i + 1 })} />
                <Button variant="ghost" size="sm" disabled={questions.length <= 1} onClick={() => { setQuestions((qs) => qs.filter((_, k) => k !== i)); setSaved(false); }} aria-label={tx('Remove question {n}', { n: i + 1 })}>
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </div>
            ))}
            {questions.length < MAX_REVIEW_QUESTIONS && (
              <Button
                size="sm"
                onClick={() => {
                  setQuestions((qs) => [...qs, { id: `q${Date.now().toString(36)}`, labelEn: '', labelFr: null }]);
                  setSaved(false);
                }}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" /> {tx('Add a question')}
              </Button>
            )}
          </div>
          <div className="flex flex-wrap gap-4 text-sm text-[var(--wq-text)]">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={links} onChange={(e) => { setLinks(e.target.checked); setSaved(false); }} />
              {tx('Reviewers can add links')}
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={files} onChange={(e) => { setFiles(e.target.checked); setSaved(false); }} />
              {tx('Reviewers can attach files')}
            </label>
          </div>
        </div>
      )}
      <div className="flex items-center gap-3">
        <Button
          variant="primary"
          pending={pending}
          onClick={async () => {
            setPending(true);
            setError(null);
            const r = await savePeerReviewSettings({
              activityId: activity.id,
              settings: { enabled, opens, instructionsEn, instructionsFr: instructionsFr || null, questions, links, files },
              dueAt: due || null,
            });
            setPending(false);
            if (r.ok) {
              setSaved(true);
              router.refresh();
            } else setError(r.error);
          }}
        >
          {tx('Save peer review')}
        </Button>
        {saved && <span className="text-xs text-emerald-700">{tx('Saved')}</span>}
      </div>
      <ErrorText>{error}</ErrorText>
    </section>
  );
}

/** Staff, Answers tab: who reviews whom, each review's status, the feedback and its conversation. */
export function PeerReviewStaffPanel({ activity, data }: { activity: ActivityInfo; data: StaffPeerReview }) {
  const tx = useTx();
  const { lang } = useTranslation();
  const router = useRouter();
  const [reviewer, setReviewer] = useState('');
  const [reviewed, setReviewed] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!peerReviewApplies(activity)) return null;
  const on = data.settings?.enabled ?? false;
  const run = async (fn: () => Promise<PeerReviewResult>) => {
    setPending(true);
    setError(null);
    const r = await fn();
    setPending(false);
    if (r.ok) router.refresh();
    else setError(r.error);
  };
  const sent = data.rows.filter((r) => r.submittedAt).length;

  return (
    <section className="space-y-3 rounded-2xl border border-[var(--wq-border)] bg-[var(--wq-card)] p-5" data-testid="peer-review-staff">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-[var(--wq-text-muted)]">
          <MessageSquareText className="h-4 w-4" aria-hidden="true" /> {tx('Peer review')}
        </h2>
        {data.rows.length > 0 && <span className="text-sm text-[var(--wq-text)]">{tx('{n} of {total} reviews sent', { n: sent, total: data.rows.length })}</span>}
      </div>
      {!on && <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">{tx('Peer review is off for this activity. Turn it on in “Settings and questions”; you can prepare the pairs now.')}</p>}
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        <select className={cn(fieldClass, 'sm:w-44')} value={reviewer} onChange={(e) => setReviewer(e.target.value)} aria-label={tx('Team that reviews')}>
          <option value="">{tx('Team that reviews')}…</option>
          {data.teams.map((t) => (
            <option key={t.id} value={t.id}>{t.name}</option>
          ))}
        </select>
        <span className="text-sm text-[var(--wq-text-muted)]">{tx('reviews')}</span>
        <select className={cn(fieldClass, 'sm:w-44')} value={reviewed} onChange={(e) => setReviewed(e.target.value)} aria-label={tx('Team being reviewed')}>
          <option value="">{tx('Team being reviewed')}…</option>
          {data.teams.filter((t) => t.id !== reviewer).map((t) => (
            <option key={t.id} value={t.id}>{t.name}</option>
          ))}
        </select>
        <Button variant="primary" pending={pending} disabled={!reviewer || !reviewed} onClick={() => run(() => addReviewPair({ activityId: activity.id, reviewerTeamId: reviewer, reviewedTeamId: reviewed }))}>
          <Plus className="h-4 w-4" aria-hidden="true" /> {tx('Add pair')}
        </Button>
        <Button className="sm:ml-auto" pending={pending} onClick={() => run(() => ringReviewPairs({ activityId: activity.id }))}>
          <Repeat className="h-4 w-4" aria-hidden="true" /> {tx('Each team reviews the next one')}
        </Button>
      </div>
      <ErrorText>{error}</ErrorText>
      {data.rows.length === 0 ? (
        <p className="text-sm text-[var(--wq-text-muted)]">{tx('No pairs yet.')}</p>
      ) : (
        <ul className="divide-y divide-[var(--wq-border)] rounded-xl border border-[var(--wq-border)]">
          {data.rows.map((r) => (
            <li key={r.reviewId} className="space-y-2 px-4 py-3" data-testid="review-pair" data-pair={`${r.reviewer.name}>${r.reviewed.name}`}>
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <strong className="text-[var(--wq-text)]">{r.reviewer.name}</strong>
                <ArrowRight className="h-3.5 w-3.5 text-[var(--wq-text-muted)]" aria-hidden="true" />
                <span className="text-[var(--wq-text-muted)]">{tx('reviews')}</span>
                <strong className="text-[var(--wq-text)]">{r.reviewed.name}</strong>
                <StatusPill status={r.status} />
                {r.submittedAt && <span className="text-xs text-[var(--wq-text-muted)]">{tx('Sent {date}', { date: formatClassDate(r.submittedAt, lang) })}</span>}
                <div className="ml-auto flex gap-1">
                  {(r.shared || r.status !== 'not-started') && (
                    <Button size="sm" variant="ghost" onClick={() => setOpenId(openId === r.reviewId ? null : r.reviewId)} aria-expanded={openId === r.reviewId}>
                      {openId === r.reviewId ? tx('Hide') : tx('Read')}
                    </Button>
                  )}
                  {!r.submittedAt && (
                    <Button size="sm" variant="ghost" pending={pending} onClick={() => run(() => removeReviewPair({ reviewId: r.reviewId }))} aria-label={tx('Remove the pair {a} → {b}', { a: r.reviewer.name, b: r.reviewed.name })}>
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  )}
                </div>
              </div>
              {openId === r.reviewId && data.settings && (
                <div className="space-y-2 rounded-lg border border-[var(--wq-border)] p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[var(--wq-text-muted)]">{r.shared ? tx('As sent') : tx('Draft (not sent yet)')}</p>
                  <ReviewFeedback questions={data.settings.questions} answers={r.shared ?? r.draft} offeringId={activity.offeringId} />
                </div>
              )}
              <CommentsToggle
                threadKey={r.thread.key}
                total={r.thread.total}
                unread={r.thread.unread}
                label={tx('Conversation between the two teams')}
                help={tx('Only these two teams and the class staff can read this.')}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
