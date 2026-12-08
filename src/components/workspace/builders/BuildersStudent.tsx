'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ExternalLink, FileBadge, FolderOpen, Handshake, ImageIcon, Rocket, Send } from 'lucide-react';
import { saveProjectDraft, setMyCredit, submitProject, type BuildersResult } from '@/app/workspace-q/classes/builders-actions';
import { useTx } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { BUILDERS_NAME, MAX_IMAGES, MAX_PITCH, MAX_PROBLEM, MAX_TITLE, parseTags, type BuilderChoices } from '@/lib/builders';
import type { ProjectView } from '@/lib/builders-server';
import { Button, ErrorText, fieldClass } from '@/components/workspace/files/ui';
import ChoicesForm from './ChoicesForm';
import { StatusChip } from './StatusChip';
import WorkspaceProjectShare from './WorkspaceProjectShare';

export interface ImageOption {
  fileId: string;
  fileName: string;
  tooBig: boolean;
}

/** A student's Q Builders page in a class: their choices, the team's project page, their own credit. */
export default function BuildersStudent({
  offeringId,
  className,
  choices,
  project,
  me,
  images,
  inTeam,
  certificates = 0,
  meetRequests = 0,
}: {
  offeringId: string;
  className: string;
  choices: BuilderChoices;
  project: ProjectView;
  me: string;
  images: ImageOption[];
  inTeam: boolean;
  /** How many valid certificates the student has from this class */
  certificates?: number;
  /** Partners' requests waiting for the student's answer */
  meetRequests?: number;
}) {
  const tx = useTx();
  return (
    <div className="flex-1 bg-[var(--wq-canvas)] pb-20">
      <div className="mx-auto max-w-3xl space-y-8 px-4 pt-8 sm:px-6">
        <header>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--wq-accent)]">{className}</p>
          <h1 className="mt-1 flex items-center gap-2 text-2xl font-bold text-[var(--wq-text)] sm:text-3xl">
            <Rocket className="h-7 w-7 text-[var(--wq-accent)]" aria-hidden="true" />
            {BUILDERS_NAME}
          </h1>
          <p className="mt-2 text-sm text-[var(--wq-text-muted)]">
            {tx('The course ends, the building goes on. Stay in touch with the Quanta Foundry builders community, and show what your team built.')}
          </p>
        </header>

        {meetRequests > 0 && (
          <Link
            href="/workspace-q/account"
            className="flex items-center gap-3 rounded-xl border-2 border-blue-300 bg-blue-50 p-4 text-sm text-blue-900 hover:border-blue-400"
            data-testid="meet-notice"
          >
            <Handshake className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>
              <strong>{meetRequests === 1 ? tx('A partner company would like to meet you.') : tx('{n} partner companies would like to meet you.', { n: meetRequests })}</strong>{' '}
              {tx('Answer in My data.')}
            </span>
          </Link>
        )}

        {certificates > 0 && (
          <Link
            href="/workspace-q/account"
            className="flex items-center gap-3 rounded-xl border-2 border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 hover:border-amber-400"
            data-testid="my-certs-notice"
          >
            <FileBadge className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>
              <strong>{certificates === 1 ? tx('Your certificate is ready.') : tx('Your {n} certificates are ready.', { n: certificates })}</strong>{' '}
              {tx('Open My data for the PDF and the LinkedIn button.')}
            </span>
          </Link>
        )}

        <section aria-labelledby="choices-title" className="space-y-3">
          <h2 id="choices-title" className="text-sm font-semibold uppercase tracking-wide text-[var(--wq-text-muted)]">
            {tx('1. Stay in touch')}
          </h2>
          <ChoicesForm offeringId={offeringId} initial={choices} />
        </section>

        <ProjectSection offeringId={offeringId} project={project} me={me} images={images} inTeam={inTeam} />
      </div>
    </div>
  );
}

function ProjectSection({ offeringId, project, me, images, inTeam }: { offeringId: string; project: ProjectView; me: string; images: ImageOption[]; inTeam: boolean }) {
  const tx = useTx();
  const [p, setP] = useState(project);
  const mine = p.credits.find((c) => c.userId === me);
  return (
    <section aria-labelledby="project-title" className="space-y-4">
      <div>
        <h2 id="project-title" className="text-sm font-semibold uppercase tracking-wide text-[var(--wq-text-muted)]">
          {inTeam ? tx('2. Your team’s project page') : tx('2. Your project page')}
        </h2>
        <p className="mt-1 text-sm text-[var(--wq-text-muted)]">
          {tx('Your instructor reviews the page before it appears on the public {name} page. Only the members who agree are named.', { name: BUILDERS_NAME })}
        </p>
      </div>
      <StatusBanner project={p} />
      <ProjectEditor offeringId={offeringId} project={p} images={images} onSaved={setP} />
      <CreditForm offeringId={offeringId} project={p} me={me} credit={mine} onSaved={setP} />
    </section>
  );
}

function StatusBanner({ project: p }: { project: ProjectView }) {
  const tx = useTx();
  return (
    <div className="space-y-2.5 rounded-xl border border-[var(--wq-border)] bg-[var(--wq-card)] p-4" data-testid="project-status">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2.5">
          <StatusChip project={p} />
          {p.publishedAt && p.slug && (
            <Link href={`/builders/${p.slug}`} className="inline-flex items-center gap-1 text-sm font-medium text-[var(--wq-accent)] hover:underline" data-testid="public-link">
              {tx('See the public page')}
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          )}
        </div>
        {p.publishedAt && p.slug && <WorkspaceProjectShare slug={p.slug} />}
      </div>
      {p.status === 'changes' && p.reviewNote && (
        <p className="whitespace-pre-wrap rounded-lg bg-amber-50 p-3 text-sm text-amber-900" data-testid="review-note">
          <strong>{tx('Your instructor asks:')}</strong> {p.reviewNote}
        </p>
      )}
      {p.publishedAt && p.pendingChanges && (
        <p className="text-xs text-[var(--wq-text-muted)]">{tx('Your latest changes are not public yet: send the page for review again.')}</p>
      )}
    </div>
  );
}

function ProjectEditor({ offeringId, project: p, images, onSaved }: { offeringId: string; project: ProjectView; images: ImageOption[]; onSaved: (p: ProjectView) => void }) {
  const tx = useTx();
  const router = useRouter();
  const [title, setTitle] = useState(p.title);
  const [pitch, setPitch] = useState(p.pitch);
  const [problem, setProblem] = useState(p.problem);
  const [demoUrl, setDemoUrl] = useState(p.demoUrl);
  const [liveUrl, setLiveUrl] = useState(p.liveUrl);
  const [repoUrl, setRepoUrl] = useState(p.repoUrl);
  const [tags, setTags] = useState(p.tags.join(', '));
  const [picked, setPicked] = useState<string[]>(p.images.map((i) => i.fileId));
  const [pending, setPending] = useState<'save' | 'submit' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [problems, setProblems] = useState<string[]>([]);
  const [savedNote, setSavedNote] = useState<string | null>(null);

  const dirty =
    title !== p.title || pitch !== p.pitch || problem !== p.problem || demoUrl !== p.demoUrl || liveUrl !== p.liveUrl || repoUrl !== p.repoUrl ||
    parseTags(tags).join('\n') !== p.tags.join('\n') || picked.join('\n') !== p.images.map((i) => i.fileId).join('\n');

  const draft = () => ({ title, pitch, problem, demoUrl, liveUrl, repoUrl, tags: parseTags(tags), imageFileIds: picked });

  async function run(kind: 'save' | 'submit') {
    setPending(kind);
    setError(null);
    setProblems([]);
    setSavedNote(null);
    let r: BuildersResult = await saveProjectDraft({ offeringId, draft: draft() });
    if (r.ok && kind === 'submit') {
      // The page is saved even if it can't be sent yet.
      if (r.project) onSaved(r.project);
      r = await submitProject({ offeringId });
    }
    setPending(null);
    if (!r.ok) {
      setError(r.error);
      setProblems(r.problems ?? []);
      return;
    }
    if (r.project) onSaved(r.project);
    setSavedNote(kind === 'submit' ? tx('Sent to your instructor for review.') : tx('Saved'));
    router.refresh();
  }

  const label = 'block text-sm font-medium text-[var(--wq-text)]';
  const hint = 'mt-0.5 block text-xs font-normal text-[var(--wq-text-muted)]';
  return (
    <form
      className="space-y-4 rounded-xl border border-[var(--wq-border)] bg-[var(--wq-card)] p-4 sm:p-5"
      onSubmit={(e) => {
        e.preventDefault();
        run('save');
      }}
      data-testid="project-editor"
    >
      <label className={label}>
        {tx('Project title')}
        <input className={cn(fieldClass, 'mt-1 w-full')} value={title} maxLength={MAX_TITLE} onChange={(e) => setTitle(e.target.value)} data-testid="p-title" />
      </label>
      <label className={label}>
        {tx('One-line pitch')}
        <span className={hint}>{tx('What it does, for whom, in one sentence.')}</span>
        <input className={cn(fieldClass, 'mt-1 w-full')} value={pitch} maxLength={MAX_PITCH} onChange={(e) => setPitch(e.target.value)} data-testid="p-pitch" />
      </label>
      <label className={label}>
        {tx('The problem and what you built')}
        <span className={hint}>{tx('The problem, your approach and data, the result, and what you learned.')}</span>
        <textarea className={cn(fieldClass, 'mt-1 min-h-40 w-full')} value={problem} maxLength={MAX_PROBLEM} onChange={(e) => setProblem(e.target.value)} data-testid="p-problem" />
      </label>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className={label}>
          {tx('Demo video')}
          <input className={cn(fieldClass, 'mt-1 w-full')} type="url" inputMode="url" placeholder="https://" value={demoUrl} onChange={(e) => setDemoUrl(e.target.value)} data-testid="p-demo" />
        </label>
        <label className={label}>
          {tx('Live app')}
          <input className={cn(fieldClass, 'mt-1 w-full')} type="url" inputMode="url" placeholder="https://" value={liveUrl} onChange={(e) => setLiveUrl(e.target.value)} data-testid="p-live" />
        </label>
        <label className={label}>
          {tx('Code')}
          <input className={cn(fieldClass, 'mt-1 w-full')} type="url" inputMode="url" placeholder="https://github.com/…" value={repoUrl} onChange={(e) => setRepoUrl(e.target.value)} data-testid="p-repo" />
        </label>
      </div>
      <label className={label}>
        {tx('Tools and topics')}
        <span className={hint}>{tx('Separated by commas, for example: Python, scikit-learn, Streamlit')}</span>
        <input className={cn(fieldClass, 'mt-1 w-full')} value={tags} onChange={(e) => setTags(e.target.value)} data-testid="p-tags" />
      </label>

      <fieldset className="space-y-2">
        <legend className={label}>
          {tx('Images (up to {n})', { n: MAX_IMAGES })}
          <span className={hint}>{tx('Screenshots or a diagram from your Files: PNG, JPG, GIF or WebP, up to 8 MB each. Upload them in Files first.')}</span>
        </legend>
        {images.length === 0 ? (
          <p className="text-sm text-[var(--wq-text-muted)]">{tx('No images in your Files yet.')}</p>
        ) : (
          <ul className="flex flex-wrap gap-2" data-testid="image-options">
            {images.map((img) => {
              const on = picked.includes(img.fileId);
              const order = picked.indexOf(img.fileId) + 1;
              return (
                <li key={img.fileId}>
                  <button
                    type="button"
                    disabled={img.tooBig || (!on && picked.length >= MAX_IMAGES)}
                    aria-pressed={on}
                    onClick={() => setPicked(on ? picked.filter((x) => x !== img.fileId) : [...picked, img.fileId])}
                    className={cn(
                      'inline-flex max-w-full items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-sm disabled:cursor-not-allowed disabled:opacity-50',
                      on ? 'border-[var(--wq-accent)] bg-[var(--wq-canvas-alt)] text-[var(--wq-text)]' : 'border-[var(--wq-border)] text-[var(--wq-text-muted)]',
                    )}
                    data-testid="image-option"
                  >
                    {on ? <span className="font-mono text-xs font-bold text-[var(--wq-accent)]">{order}</span> : <ImageIcon className="h-4 w-4" aria-hidden="true" />}
                    <span className="truncate">{img.fileName}</span>
                    {img.tooBig && <span className="text-xs">({tx('over 8 MB')})</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        <Link href={`/workspace-q/${offeringId}/files`} className="inline-flex items-center gap-1 text-xs font-medium text-[var(--wq-accent)] hover:underline">
          <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
          {tx('Open Files')}
        </Link>
      </fieldset>

      <div className="flex flex-wrap items-center gap-2 border-t border-[var(--wq-border)] pt-4">
        <Button type="submit" pending={pending === 'save'} disabled={pending !== null || !dirty} data-testid="p-save">
          {tx('Save')}
        </Button>
        <Button variant="primary" pending={pending === 'submit'} disabled={pending !== null || (!dirty && (p.status === 'submitted' || (p.publishedAt !== null && !p.pendingChanges)))} onClick={() => run('submit')} data-testid="p-submit">
          <Send className="h-4 w-4" aria-hidden="true" />
          {tx('Send for review')}
        </Button>
        {savedNote && !dirty && (
          <span role="status" className="text-sm text-emerald-700">
            {savedNote}
          </span>
        )}
      </div>
      <ErrorText>{error}</ErrorText>
      {problems.length > 0 && (
        <ul className="list-disc space-y-0.5 pl-5 text-xs text-red-600" data-testid="p-problems">
          {problems.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      )}
    </form>
  );
}

function CreditForm({
  offeringId,
  project: p,
  me,
  credit,
  onSaved,
}: {
  offeringId: string;
  project: ProjectView;
  me: string;
  credit: ProjectView['credits'][number] | undefined;
  onSaved: (p: ProjectView) => void;
}) {
  const tx = useTx();
  const router = useRouter();
  const [named, setNamed] = useState<boolean | null>(credit?.named ?? null);
  const [nameStyle, setNameStyle] = useState<'full' | 'first'>(credit?.nameStyle ?? 'full');
  const [linkedinUrl, setLinkedinUrl] = useState(credit?.linkedinUrl ?? '');
  const [note, setNote] = useState(credit?.note ?? '');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const dirty =
    named !== (credit?.named ?? null) || nameStyle !== (credit?.nameStyle ?? 'full') || linkedinUrl !== (credit?.linkedinUrl ?? '') || note !== (credit?.note ?? '');

  async function save() {
    if (named === null) return;
    setPending(true);
    setError(null);
    setSaved(false);
    const r = await setMyCredit({ offeringId, named, nameStyle, linkedinUrl, note });
    setPending(false);
    if (!r.ok) return setError(r.error);
    if (r.project) onSaved(r.project);
    setSaved(true);
    router.refresh();
  }

  const answer = (c: ProjectView['credits'][number]) =>
    c.named === null ? tx('hasn’t answered yet') : c.named ? tx('named') : tx('not named');
  const radio = 'flex cursor-pointer items-center gap-2 text-sm text-[var(--wq-text)]';
  return (
    <div className="space-y-4 rounded-xl border border-[var(--wq-border)] bg-[var(--wq-card)] p-4 sm:p-5" data-testid="credit-form">
      <div>
        <h3 className="font-semibold text-[var(--wq-text)]">{tx('Your name on the page')}</h3>
        <p className="mt-1 text-sm text-[var(--wq-text-muted)]">
          {tx('You decide only for yourself. If you don’t answer, your name is not shown. You can take your name off at any time, even after publication: the page stays, without it.')}
        </p>
      </div>
      <div className="space-y-2" role="radiogroup" aria-label={tx('Your name on the page')}>
        <label className={radio}>
          <input type="radio" name="named" checked={named === true} onChange={() => setNamed(true)} className="accent-[var(--wq-accent)]" data-testid="named-yes" />
          {tx('Show my name')}
        </label>
        {named === true && (
          <div className="ml-6 space-y-3">
            <div className="flex flex-wrap gap-4">
              <label className={radio}>
                <input type="radio" name="style" checked={nameStyle === 'full'} onChange={() => setNameStyle('full')} className="accent-[var(--wq-accent)]" />
                {tx('Full name')}
              </label>
              <label className={radio}>
                <input type="radio" name="style" checked={nameStyle === 'first'} onChange={() => setNameStyle('first')} className="accent-[var(--wq-accent)]" data-testid="style-first" />
                {tx('First name only')}
              </label>
            </div>
            <label className="block text-sm font-medium text-[var(--wq-text)]">
              {tx('LinkedIn profile (optional)')}
              <input
                className={cn(fieldClass, 'mt-1 w-full')}
                type="url"
                inputMode="url"
                placeholder="https://www.linkedin.com/in/…"
                value={linkedinUrl}
                onChange={(e) => setLinkedinUrl(e.target.value)}
                data-testid="credit-linkedin"
              />
            </label>
          </div>
        )}
        <label className={radio}>
          <input type="radio" name="named" checked={named === false} onChange={() => setNamed(false)} className="accent-[var(--wq-accent)]" data-testid="named-no" />
          {tx('Don’t show my name')}
        </label>
      </div>
      <label className="block text-sm font-medium text-[var(--wq-text)]">
        {tx('A note for your instructor (optional, private)')}
        <span className="mt-0.5 block text-xs font-normal text-[var(--wq-text-muted)]">
          {tx('For example: something on the page you are not comfortable with. Only staff see it.')}
        </span>
        <textarea className={cn(fieldClass, 'mt-1 min-h-16 w-full')} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} data-testid="credit-note" />
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="primary" pending={pending} disabled={named === null || !dirty} onClick={save} data-testid="credit-save">
          {tx('Save my answer')}
        </Button>
        {saved && !dirty && (
          <span role="status" className="text-sm text-emerald-700">
            {tx('Saved')}
          </span>
        )}
      </div>
      <ErrorText>{error}</ErrorText>
      {p.credits.length > 1 && (
        <div className="border-t border-[var(--wq-border)] pt-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--wq-text-muted)]">{tx('Your team')}</p>
          <ul className="mt-1 space-y-0.5 text-sm" data-testid="team-credits">
            {p.credits.map((c) => (
              <li key={c.userId} className="text-[var(--wq-text)]">
                {c.name}
                {c.userId === me && ` (${tx('you')})`} <span className="text-[var(--wq-text-muted)]">· {answer(c)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
