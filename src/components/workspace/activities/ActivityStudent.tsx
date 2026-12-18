'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Award, BookOpenCheck, CheckCircle2, Loader2 } from 'lucide-react';
import { attachFile, detachFile, getMySubmission, saveAnswers, submitActivity, type AnswerResult } from '@/app/workspace-q/classes/activity-actions';
import { useTranslation } from '@/lib/i18n';
import { useTheme } from '@/lib/theme';
import { SCORED_KINDS, canWork, filesOfField, scoreAnswers, type Answers, type SubmitProblem } from '@/lib/workspace-activities';
import type { ActivityInfo, AttachableFile, SubmissionView } from '@/lib/workspace-activities-server';
import CommentsToggle from '@/components/workspace/discussion/CommentsToggle';
import type { StudentPeerReview } from '@/lib/peer-review-server';
import { PeerReviewStudentPanel } from './PeerReview';
import { formatClassDate, pickTitle } from '@/lib/workspace-materials';
import { recordLastWork } from '@/lib/studio-resume';
import { Button } from '@/components/workspace/files/ui';
import { uploadOne } from '@/components/workspace/files/FileUploader';
import ReferencePane, { type WorkbenchReferences } from '@/components/workspace/studio/ReferencePane';
import SplitWorkbench from '@/components/workspace/studio/SplitWorkbench';
import AnswerFields from './AnswerFields';
import AttachBox from './AttachBox';
import { ActivityHeader, StatusPill } from './ActivityHeader';
import MyGrade from './MyGrade';
import type { MyGrade as MyGradeData } from '@/lib/grading-server';

const SAVE_DELAY_MS = 800;
const POLL_MS = 15_000;

/**
 * A student's view of an activity: their own or their team's answer, saved
 * as they type (only the changed fields are sent, so teammates working on
 * other fields don't overwrite each other), then submitted.
 */
export default function ActivityStudent({
  activity,
  initial,
  teamName,
  noTeam,
  attachable,
  model,
  discussion = null,
  grade = null,
  references,
  peerReview = null,
}: {
  activity: ActivityInfo;
  initial: SubmissionView;
  teamName: string | null;
  noTeam: boolean;
  attachable: AttachableFile[];
  /** The conversation about this team's (or student's) answer, with the instructor */
  discussion?: { key: string; total: number; unread: number } | null;
  /** The model answer, once the instructor shares it */
  model: { id: string; title: string; canOpen: boolean } | null;
  /** This student's mark and feedback, once the instructor releases the marks */
  grade?: MyGradeData | null;
  /** Split-workbench reference sources (session materials, peer notebooks, rubric) */
  references?: WorkbenchReferences;
  /** Peer review: the reviews this team writes and the feedback it received */
  peerReview?: StudentPeerReview | null;
}) {
  const { t, lang } = useTranslation();
  const { deepFocus } = useTheme();
  const router = useRouter();
  const scored = SCORED_KINDS.includes(activity.kind);
  // Once results are shown, the answer is final (the right answers are on screen).
  // Once marks are released, the answer is final too.
  const editable = canWork(activity.window) && !noTeam && !activity.resultsShown && !activity.gradesReleasedAt;
  const [answers, setAnswers] = useState<Answers>(initial.answers);
  const [meta, setMeta] = useState(initial);
  const [saving, setSaving] = useState<'idle' | 'saving' | 'error'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [problems, setProblems] = useState<SubmitProblem[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const dirty = useRef(new Map<string, string>()); // field → value not yet confirmed by the server
  const focused = useRef<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inFlight = useRef<Promise<void> | null>(null);

  const errorText = (r: Extract<AnswerResult, { ok: false }>) => (r.errorKey ? t(r.errorKey as 'activity.err.failed') : r.error);

  /** Take the server's answers, but keep what the student is typing right now. */
  const absorb = useCallback((view: SubmissionView) => {
    setMeta(view);
    setAnswers((current) => {
      const values = { ...view.answers.values };
      for (const [k, v] of dirty.current) values[k] = v;
      if (focused.current && focused.current !== '__url' && current.values[focused.current] !== undefined) {
        values[focused.current] = current.values[focused.current];
      }
      const keepUrl = dirty.current.has('__url') || focused.current === '__url';
      return { ...view.answers, values, url: keepUrl ? current.url : view.answers.url };
    });
  }, []);

  const flush = useCallback(async () => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    if (inFlight.current) await inFlight.current;
    if (dirty.current.size === 0) return;
    const sent = new Map(dirty.current);
    const values: Record<string, string> = {};
    let url: string | undefined;
    for (const [k, v] of sent) {
      if (k === '__url') url = v;
      else values[k] = v;
    }
    setSaving('saving');
    const run = (async () => {
      const result = await saveAnswers({ activityId: activity.id, changes: { values, ...(url !== undefined ? { url } : {}) } });
      if (result.ok) {
        // Only clear what hasn't changed again while we were saving.
        for (const [k, v] of sent) if (dirty.current.get(k) === v) dirty.current.delete(k);
        absorb(result.submission);
        setSaving('idle');
        setError(null);
      } else {
        setSaving('error');
        setError(errorText(result));
        if (['activity.err.closed', 'activity.err.notAllowed', 'activity.err.locked'].includes(result.errorKey ?? '')) {
          dirty.current.clear();
          router.refresh();
        }
        else timer.current = setTimeout(() => void flush(), 5000);
      }
    })();
    inFlight.current = run;
    await run;
    inFlight.current = null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activity.id, absorb]);

  function onChange(id: string, value: string) {
    dirty.current.set(id, value);
    setProblems((p) => p.filter((x) => x.id !== id && !(id === '__url' && x.message === 'url')));
    setAnswers((a) => (id === '__url' ? { ...a, url: value } : { ...a, values: { ...a.values, [id]: value } }));
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), SAVE_DELAY_MS);
  }

  // Remember this activity for the "Resume work" shortcut on Today & Search Workspace Q.
  useEffect(() => {
    recordLastWork(activity.offeringId, {
      kind: 'activity',
      id: activity.id,
      titleEn: activity.titleEn,
      titleFr: activity.titleFr,
      href: `/workspace-q/${activity.offeringId}/activities/${activity.id}`,
      sessionNumber: null,
    });
  }, [activity.offeringId, activity.id, activity.titleEn, activity.titleFr]);

  // Pick up teammates' changes; save before leaving the page.
  useEffect(() => {
    if (!editable) return;
    const poll = setInterval(async () => {
      if (document.hidden || dirty.current.size > 0 || inFlight.current) return;
      const result = await getMySubmission({ activityId: activity.id });
      if (result.ok) absorb(result.submission);
    }, POLL_MS);
    const beforeUnload = (e: BeforeUnloadEvent) => {
      if (dirty.current.size > 0) {
        void flush();
        e.preventDefault();
      }
    };
    const onFlushDraft = () => {
      if (dirty.current.size > 0) void flush();
    };
    window.addEventListener('beforeunload', beforeUnload);
    window.addEventListener('wq:flush-draft', onFlushDraft);
    return () => {
      clearInterval(poll);
      window.removeEventListener('beforeunload', beforeUnload);
      window.removeEventListener('wq:flush-draft', onFlushDraft);
    };
  }, [editable, activity.id, absorb, flush]);

  async function onSubmit() {
    setSubmitting(true);
    await flush();
    const result = await submitActivity({ activityId: activity.id });
    setSubmitting(false);
    if (result.ok) {
      absorb(result.submission);
      setProblems([]);
      setError(null);
      router.refresh();
    } else {
      setProblems(result.problems ?? []);
      setError(errorText(result));
    }
  }

  async function onAttach(fileId: string, fieldId?: string) {
    if (!fileId) return;
    setError(null);
    const result = await attachFile({ activityId: activity.id, fileId, ...(fieldId ? { fieldId } : {}) });
    if (result.ok) {
      absorb(result.submission);
      setProblems((p) => p.filter((x) => x.message !== 'file' || (x.id ?? undefined) !== fieldId));
    } else setError(errorText(result));
  }

  /** Saves a new file in Files (team or personal), then attaches it here. */
  async function onUpload(file: File, fieldId: string | undefined, progress: (text: string | null) => void) {
    setError(null);
    progress('0%');
    let savedId: string | null = null;
    const problem = await uploadOne(file, {
      offeringId: activity.offeringId,
      space: activity.submitter === 'TEAM' ? 'team' : 'personal',
      onProgress: (p) => progress(`${p}%`),
      onSaving: () => progress(t('activity.uploading')),
      onSaved: (id) => (savedId = id),
    });
    progress(null);
    if (problem) {
      setError(problem === 'tooBig' ? t('files.tooBig') : problem);
      return;
    }
    if (savedId) await onAttach(savedId, fieldId);
    router.refresh(); // the new file now also appears in the attach list
  }

  async function onDetach(versionId: string) {
    const result = await detachFile({ activityId: activity.id, versionId });
    if (result.ok) absorb(result.submission);
    else setError(errorText(result));
  }

  const attachedVersionIds = new Set((answers.files ?? []).map((f) => f.versionId));
  const score = activity.resultsShown ? scoreAnswers(activity.kind, activity.config, answers) : null;
  const revealNote =
    scored && !activity.resultsShown
      ? activity.config.reveal === 'submit'
        ? t('activity.result.afterSubmit')
        : activity.config.reveal === 'deadline' && activity.dueAt
          ? t('activity.result.afterDeadline')
          : t('activity.result.manual')
      : null;
  const fileBox = (fieldId: string | undefined, max: number, label?: string) => (
    <AttachBox
      offeringId={activity.offeringId}
      files={filesOfField(answers, fieldId)}
      attachedVersionIds={attachedVersionIds}
      attachable={attachable}
      editable={editable}
      team={activity.submitter === 'TEAM'}
      max={max}
      missing={problems.some((p) => p.message === 'file' && (p.id ?? undefined) === fieldId)}
      label={label}
      onAttach={(fileId) => onAttach(fileId, fieldId)}
      onUpload={(file, progress) => onUpload(file, fieldId, progress)}
      onDetach={onDetach}
    />
  );

  const hasInstructions = Boolean((lang === 'fr' && activity.instructionsFr) || activity.instructionsEn);
  const safeRefs: WorkbenchReferences = references ?? { materials: [], peerNotebooks: [], rubricCriteria: [] };
  const refCount =
    (hasInstructions ? 1 : 0) +
    (safeRefs.rubricCriteria.length > 0 ? 1 : 0) +
    safeRefs.materials.length +
    safeRefs.peerNotebooks.length;

  return (
    <SplitWorkbench
      activityTitle={pickTitle(activity, lang)}
      defaultLayout={refCount > 0 ? 'split' : 'write'}
      referenceCount={refCount}
      headerSlot={
        <div className="space-y-4">
          <ActivityHeader activity={activity} hideInstructions>
            <p className="text-sm text-[var(--wq-text-muted)]">
              {activity.submitter === 'TEAM'
                ? teamName
                  ? t('activity.team', { team: teamName })
                  : t('activity.noTeam')
                : t('activity.individual')}
            </p>
          </ActivityHeader>

          {grade && <MyGrade grade={grade} />}

          {score && (
            <div className="flex items-center gap-3 rounded-2xl border border-emerald-300 bg-emerald-50 p-4 text-emerald-900" data-testid="score">
              <Award className="h-6 w-6 shrink-0" aria-hidden="true" />
              <p className="text-lg font-semibold">{t('activity.result.score', { score: score.score, max: score.max })}</p>
            </div>
          )}
          {model && (
            <Link
              href={model.canOpen ? `/workspace-q/${activity.offeringId}/materials/${model.id}` : `/api/workspace-q/materials/${model.id}/file?download=1`}
              className="flex items-center gap-3 rounded-2xl border border-[var(--wq-border)] bg-[var(--wq-card)] p-4 text-sm font-medium text-[var(--wq-text)] hover:border-[var(--wq-accent)]"
            >
              <BookOpenCheck className="h-5 w-5 shrink-0 text-[var(--wq-accent)]" aria-hidden="true" />
              <span>
                {t('activity.model')} · <span className="text-[var(--wq-accent)]">{t('activity.modelOpen')}</span>
                <span className="block text-xs font-normal text-[var(--wq-text-muted)]">{model.title}</span>
              </span>
            </Link>
          )}
        </div>
      }
      referencePane={
        <ReferencePane
          offeringId={activity.offeringId}
          activity={activity}
          references={safeRefs}
        />
      }
      answerPane={
        <div className="space-y-4">
          {noTeam ? (
            <p className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">{t('activity.noTeam')}</p>
          ) : (
            <section className="space-y-5 rounded-2xl border border-[var(--wq-border)] bg-[var(--wq-card)] p-5">
              <AnswerFields
                kind={activity.kind}
                config={activity.config}
                answers={answers}
                editable={editable}
                problems={problems}
                onChange={onChange}
                onFocusField={(id) => (focused.current = id)}
                score={score}
                offeringId={activity.offeringId}
                fileField={(f, name) => fileBox(f.id, f.maxFiles, name)}
              />

              {activity.kind === 'FILE' && fileBox(undefined, activity.config.maxFiles)}
            </section>
          )}

          {!noTeam && (
            <div className="flex flex-col gap-3 rounded-2xl border border-[var(--wq-border)] bg-[var(--wq-card)] p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1 text-sm">
                <div className="flex items-center gap-2">
                  <StatusPill status={meta.status} />
                  <span aria-live="polite" className="text-xs text-[var(--wq-text-muted)]">
                    {saving === 'saving' ? (
                      <span className="inline-flex items-center gap-1">
                        <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" /> {t('activity.saving')}
                      </span>
                    ) : saving === 'error' ? (
                      <span className="text-red-600">{t('activity.saveFailed')}</span>
                    ) : meta.lastSavedAt ? (
                      t('activity.saved', {
                        time: new Date(meta.lastSavedAt).toLocaleTimeString(lang === 'fr' ? 'fr-FR' : 'en-GB', {
                          hour: '2-digit',
                          minute: '2-digit',
                          timeZone: 'Europe/Paris',
                        }),
                        name: meta.lastSavedBy ?? '—',
                      })
                    ) : null}
                  </span>
                </div>
                {meta.submittedAt && (
                  <p className="text-xs text-[var(--wq-text-muted)]">
                    <CheckCircle2 className="mr-1 inline h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                    {t('activity.submittedAt', { date: formatClassDate(meta.submittedAt, lang) })}
                    {editable && ` · ${t('activity.editable')}`}
                  </p>
                )}
                {!editable && <p className="text-xs text-[var(--wq-text-muted)]">{t('activity.readOnly')}</p>}
                {editable && revealNote && <p className="text-xs text-[var(--wq-text-muted)]">{revealNote}</p>}
              </div>
              {editable && !deepFocus && (
                <Button variant="primary" onClick={onSubmit} pending={submitting} className="sm:min-w-32">
                  {scored && activity.config.reveal === 'submit'
                    ? t('activity.submitFinal')
                    : meta.submittedAt
                      ? t('activity.resubmit')
                      : t('activity.submit')}
                </Button>
              )}
            </div>
          )}
          {error && (
            <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">
              {error}
            </p>
          )}
          {!deepFocus && discussion && (
            <section className="rounded-2xl border border-[var(--wq-border)] bg-[var(--wq-card)] p-4">
              <CommentsToggle
                id="discussion"
                threadKey={discussion.key}
                total={discussion.total}
                unread={discussion.unread}
                label={t('discussion.activityTitle')}
                help={activity.submitter === 'TEAM' ? t('discussion.activityHelpTeam') : t('discussion.activityHelpUser')}
                defaultOpen={discussion.total > 0}
              />
            </section>
          )}
          {peerReview && <PeerReviewStudentPanel activity={activity} data={peerReview} />}
        </div>
      }
    />
  );
}
