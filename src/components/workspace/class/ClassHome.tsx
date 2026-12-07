'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Eye,
  FolderOpen,
  MapPin,
  Pencil,
  PlayCircle,
  Plus,
  Rocket,
  Settings,
  Trash2,
  Trophy,
  Wrench,
} from 'lucide-react';
import { BUILDERS_NAME } from '@/lib/builders';
import { deleteSession } from '@/app/workspace-q/classes/materials-actions';
import { useTranslation, useTx } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { formatClassDate, pickTitle } from '@/lib/workspace-materials';
import type { ClassHomeData, MaterialView, SessionView, ToolView } from '@/lib/workspace-materials-server';
import { Button, ErrorText, useAction } from '@/components/workspace/files/ui';
import ExternalToolLink, { toolHostname } from '@/components/workspace/studio/ExternalToolLink';
import MaterialItem, { type SessionOption } from './MaterialItem';
import MaterialUploader from './MaterialUploader';
import SessionForm from './SessionForm';
import ToolsPanel from './ToolsPanel';
import ActivityList from '@/components/workspace/activities/ActivityList';
import type { ActivitySummary } from '@/lib/workspace-activities-server';

export default function ClassHome({
  offering,
  staff,
  data,
  activities,
  nextSessionId,
  storageConnected,
  builders = { open: false, show: false },
}: {
  offering: { id: string; name: string };
  staff: boolean;
  data: ClassHomeData;
  activities: ActivitySummary[];
  nextSessionId: string | null;
  storageConnected: boolean;
  /** Q Builders: whether the end-of-course invitation is open, and whether to show the link */
  builders?: { open: boolean; show: boolean };
}) {
  const { t, lang } = useTranslation();
  const tx = useTx();

  const isEmptyCourse =
    data.sessions.length === 0 && data.general.length === 0 && activities.length === 0;
  const [courseMode, setCourseMode] = useState<'view' | 'edit'>(() =>
    staff && isEmptyCourse ? 'edit' : 'view',
  );
  const canManage = staff && courseMode === 'edit';

  const [adding, setAdding] = useState(false);

  // Collapsible sessions: default to opening all when ≤2 sessions, else open the current/next (or latest) session
  const defaultOpenIds = useMemo(() => {
    if (data.sessions.length <= 2) return new Set(data.sessions.map((s) => s.id));
    if (nextSessionId) return new Set([nextSessionId]);
    const last = data.sessions[data.sessions.length - 1];
    return last ? new Set([last.id]) : new Set<string>();
  }, [data.sessions, nextSessionId]);

  const [openIds, setOpenIds] = useState<Set<string>>(() => new Set(defaultOpenIds));

  // Ensure any newly created session opens automatically
  useEffect(() => {
    if (data.sessions.length <= 2 && data.sessions.length > 0) {
      setOpenIds((prev) => {
        const next = new Set(prev);
        for (const s of data.sessions) next.add(s.id);
        return next;
      });
    }
  }, [data.sessions]);

  // Listen to sidebar outline & Search Workspace Q session jump events + URL #session-N hash
  useEffect(() => {
    const openByNumber = (num: number) => {
      const target = data.sessions.find((s) => s.number === num);
      if (!target) return;
      setOpenIds((prev) => new Set(prev).add(target.id));
      setTimeout(() => {
        document.getElementById(`session-${num}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 30);
    };

    const onJump = (e: Event) => {
      const num = (e as CustomEvent<number>).detail;
      if (typeof num === 'number') openByNumber(num);
    };

    const checkHash = () => {
      const m = /^#session-(\d+)$/.exec(window.location.hash);
      if (m) openByNumber(Number(m[1]));
    };

    checkHash();
    window.addEventListener('wq:open-session', onJump);
    window.addEventListener('hashchange', checkHash);
    return () => {
      window.removeEventListener('wq:open-session', onJump);
      window.removeEventListener('hashchange', checkHash);
    };
  }, [data.sessions]);

  const toggleSession = (id: string) => {
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const allExpanded = data.sessions.length > 0 && data.sessions.every((s) => openIds.has(s.id));
  const toggleAll = () => {
    if (allExpanded) setOpenIds(new Set());
    else setOpenIds(new Set(data.sessions.map((s) => s.id)));
  };

  const sessionOptions: SessionOption[] = data.sessions.map((s) => ({
    id: s.id,
    label: `${t('class.session', { n: s.number })} · ${pickTitle(s, lang)}`,
  }));
  const nextNumber = data.sessions.length > 0 ? Math.max(...data.sessions.map((s) => s.number)) + 1 : 1;
  const generalActivities = activities.filter((a) => a.sessionId === null);
  const courseWideTools = data.tools.filter((tool) => tool.sessionId === null);
  const showGeneral =
    canManage || data.general.length > 0 || generalActivities.length > 0 || courseWideTools.length > 0;

  // Determine active focus item for the Today / Resume Hero Card
  const heroTarget = useMemo(() => {
    if (!staff) {
      const openTodo = activities.find(
        (a) =>
          a.visible &&
          a.window === 'open' &&
          a.myStatus !== 'submitted' &&
          a.myStatus !== 'late',
      );
      if (openTodo) {
        const sess = data.sessions.find((s) => s.id === openTodo.sessionId);
        return {
          eyebrow: sess ? `${t('class.session', { n: sess.number })} · ${tx('Active work')}` : tx('Active work'),
          title: pickTitle(openTodo, lang),
          subtitle: openTodo.dueAt
            ? `${t(`activity.kind.${openTodo.kind}`)} · ${t('activity.due', { date: formatClassDate(openTodo.dueAt, lang) })}`
            : t(`activity.kind.${openTodo.kind}`),
          cta: openTodo.myStatus === 'in-progress' ? tx('Resume work') : tx('Open activity'),
          href: `/workspace-q/${offering.id}/activities/${openTodo.id}`,
          sessionNum: null as number | null,
        };
      }
    }

    const activeSess =
      (nextSessionId ? data.sessions.find((s) => s.id === nextSessionId) : null) ??
      data.sessions[data.sessions.length - 1] ??
      null;

    if (!activeSess) return null;
    return {
      eyebrow: `${t('class.session', { n: activeSess.number })}${activeSess.id === nextSessionId ? ` · ${t('class.next')}` : ''}`,
      title: pickTitle(activeSess, lang),
      subtitle: [
        activeSess.startsAt ? formatClassDate(activeSess.startsAt, lang) : null,
        activeSess.room ? t('class.room', { room: activeSess.room }) : null,
      ]
        .filter(Boolean)
        .join(' · '),
      cta: activeSess.interactiveHref ? t('class.interactive') : tx('View session'),
      href: activeSess.interactiveHref ?? `#session-${activeSess.number}`,
      sessionNum: activeSess.interactiveHref ? null : activeSess.number,
    };
  }, [staff, activities, data.sessions, nextSessionId, offering.id, lang, t, tx]);

  return (
    <div className="flex-1 bg-[var(--wq-canvas)] pb-20">
      <div className="mx-auto max-w-5xl space-y-7 px-4 pt-7 sm:px-6 lg:px-8">
        {/* ── Header + Instructor Teaching / Edit Mode Switcher ────────── */}
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="wq-mono text-xs font-semibold uppercase tracking-widest text-[var(--wq-accent-ink)]">
              Workspace Q
            </p>
            <h1 className="wq-serif mt-1 text-3xl font-normal tracking-tight text-[var(--wq-text)] sm:text-4xl">
              {offering.name}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {staff && (
              <div
                role="group"
                aria-label={tx('Course mode')}
                className="inline-flex rounded-xl border border-[var(--wq-border-hover)] bg-[var(--wq-canvas-alt)] p-0.5"
              >
                <button
                  type="button"
                  onClick={() => {
                    setCourseMode('view');
                    setAdding(false);
                  }}
                  aria-pressed={courseMode === 'view'}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition',
                    courseMode === 'view'
                      ? 'bg-[var(--wq-card)] text-[var(--wq-accent-ink)] shadow-sm'
                      : 'text-[var(--wq-text-muted)] hover:text-[var(--wq-text)]',
                  )}
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  {tx('Teaching view')}
                </button>
                <button
                  type="button"
                  onClick={() => setCourseMode('edit')}
                  aria-pressed={courseMode === 'edit'}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition',
                    courseMode === 'edit'
                      ? 'bg-[var(--wq-card)] text-[var(--wq-accent-ink)] shadow-sm'
                      : 'text-[var(--wq-text-muted)] hover:text-[var(--wq-text)]',
                  )}
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  {tx('Edit')}
                </button>
              </div>
            )}

            <Link
              href={`/workspace-q/${offering.id}/board`}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--wq-accent)] px-3 py-1.5 text-sm font-semibold text-white hover:bg-[var(--wq-accent-hover)]"
              data-testid="board-link"
            >
              <Trophy className="h-4 w-4" aria-hidden="true" />
              {tx('Live board')}
            </Link>
            <Link
              href={`/workspace-q/${offering.id}/files`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--wq-border-hover)] bg-[var(--wq-card)] px-3 py-1.5 text-sm font-medium text-[var(--wq-text)] hover:bg-[var(--wq-accent-soft)] lg:hidden"
            >
              <FolderOpen className="h-4 w-4" aria-hidden="true" />
              {t('class.files')}
            </Link>
            {builders.show && (
              <Link
                href={`/workspace-q/${offering.id}/builders`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--wq-border-hover)] bg-[var(--wq-card)] px-3 py-1.5 text-sm font-medium text-[var(--wq-text)] hover:bg-[var(--wq-accent-soft)]"
                data-testid="builders-link"
              >
                <Rocket className="h-4 w-4" aria-hidden="true" />
                {BUILDERS_NAME}
              </Link>
            )}
            {staff && (
              <Link
                href={`/workspace-q/${offering.id}/manage`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--wq-border-hover)] bg-[var(--wq-card)] px-3 py-1.5 text-sm font-medium text-[var(--wq-text)] hover:bg-[var(--wq-accent-soft)]"
              >
                <Settings className="h-4 w-4" aria-hidden="true" />
                {tx('Pass code & students')}
              </Link>
            )}
          </div>
        </header>

        {staff && !storageConnected && (
          <p className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
            {tx('File storage is not connected yet (STUDENT_FILES_READ_WRITE_TOKEN), so materials can’t be uploaded. Links, sessions and tools work.')}
          </p>
        )}

        {/* ── Scientific Studio V3.1 Hero Card ("Today / Resume Work") ─── */}
        {heroTarget && (
          <section
            aria-label={tx('Current focus')}
            className="relative isolate overflow-hidden rounded-2xl bg-[var(--wq-shell-alt)] px-6 py-6 text-white shadow-sm sm:px-7"
          >
            {/* Subtle scientific threshold/curve plot in the background */}
            <svg
              aria-hidden="true"
              viewBox="0 0 260 120"
              fill="none"
              className="pointer-events-none absolute right-0 top-0 -z-10 h-full w-2/5 text-[var(--wq-hero-hl)] opacity-35"
              style={{ maskImage: 'linear-gradient(90deg, transparent, black 35%)' }}
            >
              <path
                d="M0 98 C55 96, 85 28, 138 34 C185 39, 210 78, 260 18"
                stroke="currentColor"
                strokeWidth="2.2"
              />
              <path
                d="M0 108 C65 104, 110 68, 168 62 C208 58, 232 42, 260 36"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeDasharray="4 4"
                opacity="0.7"
              />
            </svg>

            <p className="wq-mono text-xs font-semibold uppercase tracking-widest text-[var(--wq-hero-hl)]">
              {heroTarget.eyebrow}
            </p>
            <h2 className="wq-serif mt-2 max-w-2xl text-2xl font-normal leading-tight text-white sm:text-3xl">
              {heroTarget.title}
            </h2>
            {heroTarget.subtitle && (
              <p className="mt-1.5 max-w-xl text-sm text-[var(--wq-hero-muted)]">
                {heroTarget.subtitle}
              </p>
            )}

            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              {heroTarget.sessionNum !== null ? (
                <button
                  type="button"
                  onClick={() => {
                    window.dispatchEvent(
                      new CustomEvent('wq:open-session', { detail: heroTarget.sessionNum }),
                    );
                  }}
                  className="inline-flex items-center gap-2 rounded-lg bg-[var(--wq-hero-hl)] px-4 py-2 text-sm font-semibold text-[var(--wq-shell)] transition hover:bg-white"
                >
                  <span>{heroTarget.cta}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : (
                <Link
                  href={heroTarget.href}
                  className="inline-flex items-center gap-2 rounded-lg bg-[var(--wq-hero-hl)] px-4 py-2 text-sm font-semibold text-[var(--wq-shell)] transition hover:bg-white"
                >
                  <span>{heroTarget.cta}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              )}
            </div>
          </section>
        )}

        {!staff && builders.open && (
          <Link
            href={`/workspace-q/${offering.id}/builders`}
            className="group flex flex-col gap-3 rounded-2xl border-2 border-[var(--wq-accent)] bg-[var(--wq-card)] p-5 sm:flex-row sm:items-center sm:justify-between"
            data-testid="builders-invite-card"
          >
            <span className="flex items-start gap-3">
              <Rocket className="mt-0.5 h-6 w-6 shrink-0 text-[var(--wq-accent-ink)]" aria-hidden="true" />
              <span>
                <span className="block font-semibold text-[var(--wq-text)]">
                  {tx('The course is ending: join {name}', { name: BUILDERS_NAME })}
                </span>
                <span className="block text-sm text-[var(--wq-text-muted)]">
                  {tx('Choose whether to stay in touch, and prepare your team’s project page for the public showcase.')}
                </span>
              </span>
            </span>
            <span className="inline-flex shrink-0 items-center gap-1 self-start rounded-lg bg-[var(--wq-accent)] px-3 py-1.5 text-sm font-medium text-white group-hover:bg-[var(--wq-accent-hover)] sm:self-auto">
              {tx('Open')}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </span>
          </Link>
        )}

        <ToolsPanel offeringId={offering.id} tools={data.tools} staff={staff} editing={canManage} />

        {/* ── Collapsible Sessions Plan ─────────────────────────────────── */}
        <section aria-labelledby="sessions-title" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--wq-border)] pb-2.5">
            <h2 id="sessions-title" className="wq-serif text-xl font-normal text-[var(--wq-text)]">
              {t('class.sessions')}
            </h2>
            <div className="flex items-center gap-2">
              {data.sessions.length > 1 && (
                <button
                  type="button"
                  onClick={toggleAll}
                  className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[var(--wq-accent-ink)] hover:bg-[var(--wq-accent-soft)]"
                >
                  {allExpanded ? tx('Collapse all') : tx('Expand all')}
                </button>
              )}
              {staff && !adding && (
                <Button
                  size="sm"
                  onClick={() => {
                    setCourseMode('edit');
                    setAdding(true);
                  }}
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  {tx('Add session')}
                </Button>
              )}
            </div>
          </div>

          {staff && adding && (
            <SessionForm
              offeringId={offering.id}
              interactiveOptions={data.interactiveOptions}
              initial={{ number: nextNumber, titleEn: '', titleFr: '', startsAt: '', room: '', releaseAt: '', offeringSessionId: '' }}
              onDone={() => setAdding(false)}
            />
          )}

          {data.sessions.length === 0 ? (
            <p className="rounded-xl border border-[var(--wq-border)] bg-[var(--wq-card)] p-5 text-sm text-[var(--wq-text-muted)]">
              {t('class.noSessions')}
            </p>
          ) : (
            <ol className="divide-y divide-[var(--wq-border)] overflow-hidden rounded-2xl border border-[var(--wq-border)] bg-[var(--wq-card)]">
              {data.sessions.map((s) => (
                <SessionBlock
                  key={s.id}
                  session={s}
                  offeringId={offering.id}
                  staff={staff}
                  canManage={canManage}
                  isOpen={openIds.has(s.id)}
                  onToggle={() => toggleSession(s.id)}
                  isNext={s.id === nextSessionId}
                  sessionOptions={sessionOptions}
                  interactiveOptions={data.interactiveOptions}
                  storageConnected={storageConnected}
                  activities={activities.filter((a) => a.sessionId === s.id)}
                  recommendedTools={data.tools.filter((tool) => tool.sessionId === s.id)}
                />
              ))}
            </ol>
          )}
        </section>

        {/* ── General Course Materials & Activities ("Across the course") ── */}
        {showGeneral && (
          <section aria-labelledby="general-title" className="space-y-3">
            <h2 id="general-title" className="wq-serif text-xl font-normal text-[var(--wq-text)]">
              {t('class.general')}
            </h2>
            <div className="rounded-2xl border border-[var(--wq-border)] bg-[var(--wq-card)] p-4 sm:p-5 space-y-4">
              <MaterialList
                materials={data.general}
                offeringId={offering.id}
                staff={staff}
                canManage={canManage}
                sessionOptions={sessionOptions}
              />
              {canManage && (
                <MaterialUploader offeringId={offering.id} sessionId={null} disabled={!storageConnected} />
              )}
              <ActivityList
                offeringId={offering.id}
                sessionId={null}
                activities={generalActivities}
                staff={staff}
                canManage={canManage}
              />
              {courseWideTools.length > 0 && <RecommendedToolsList tools={courseWideTools} />}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

function RecommendedToolsList({ tools }: { tools: ToolView[] }) {
  const tx = useTx();
  if (tools.length === 0) return null;
  return (
    <div className="space-y-2 pt-2">
      <h3 className="wq-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--wq-accent-ink)]">
        {tx('Recommended tools')}
      </h3>
      <ul className="divide-y divide-[var(--wq-border)]">
        {tools.map((tool) => {
          const domain = toolHostname(tool.url);
          return (
            <li key={tool.id} className="py-2 first:pt-0 last:pb-0">
              <ExternalToolLink
                href={tool.url}
                className="flex min-h-[40px] items-center justify-between gap-3 rounded-xl px-2 py-1.5 text-sm text-[var(--wq-text)] transition hover:bg-[var(--wq-accent-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--wq-accent)]"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <Wrench className="h-4 w-4 shrink-0 text-[var(--wq-accent-ink)]" aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{tool.label}</span>
                    <span className="block truncate text-xs text-[var(--wq-text-muted)]">
                      {tool.note ? `${tool.note}${domain ? ` · ${domain}` : ''}` : domain}
                    </span>
                  </span>
                </span>
                <ExternalLink className="h-4 w-4 shrink-0 text-[var(--wq-text-muted)]" aria-hidden="true" />
              </ExternalToolLink>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function MaterialList({
  materials,
  offeringId,
  staff,
  canManage,
  sessionOptions,
}: {
  materials: MaterialView[];
  offeringId: string;
  staff: boolean;
  canManage: boolean;
  sessionOptions: SessionOption[];
}) {
  const { t } = useTranslation();
  if (materials.length === 0) return <p className="text-sm text-[var(--wq-text-muted)]">{t('class.noMaterials')}</p>;
  return (
    <ul className="divide-y divide-[var(--wq-border)]">
      {materials.map((m) => (
        <MaterialItem
          key={m.id}
          material={m}
          offeringId={offeringId}
          staff={staff}
          canManage={canManage}
          deboxed
          sessionOptions={sessionOptions}
        />
      ))}
    </ul>
  );
}

function SessionBlock({
  session,
  offeringId,
  staff,
  canManage,
  isOpen,
  onToggle,
  isNext,
  sessionOptions,
  interactiveOptions,
  storageConnected,
  activities,
  recommendedTools = [],
}: {
  session: SessionView;
  offeringId: string;
  staff: boolean;
  canManage: boolean;
  isOpen: boolean;
  onToggle: () => void;
  isNext: boolean;
  sessionOptions: SessionOption[];
  interactiveOptions: { id: string; label: string }[];
  storageConnected: boolean;
  activities: ActivitySummary[];
  recommendedTools?: ToolView[];
}) {
  const { t, lang } = useTranslation();
  const tx = useTx();
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const del = useAction();

  const submittedCount = activities.filter(
    (a) => a.myStatus === 'submitted' || a.myStatus === 'late',
  ).length;

  return (
    <li
      id={`session-${session.number}`}
      className={cn('scroll-mt-20 transition-colors', isNext && 'bg-[var(--wq-card-surface)]/60')}
    >
      {editing && canManage ? (
        <div className="p-4 sm:p-5">
          <SessionForm
            offeringId={offeringId}
            interactiveOptions={interactiveOptions}
            initial={{
              sessionId: session.id,
              number: session.number,
              titleEn: session.titleEn,
              titleFr: session.titleFr ?? '',
              startsAt: session.startsAtLocal,
              room: session.room ?? '',
              releaseAt: session.releaseLocal,
              offeringSessionId: session.offeringSessionId ?? '',
            }}
            onDone={() => setEditing(false)}
          />
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3.5 sm:px-5">
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={isOpen}
            aria-controls={`session-body-${session.id}`}
            className="flex min-w-0 flex-1 items-start gap-3.5 rounded-xl py-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--wq-accent)]"
          >
            <span
              className={cn(
                'wq-mono mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold',
                isNext
                  ? 'bg-[var(--wq-accent)] text-white'
                  : 'bg-[var(--wq-accent-soft)] text-[var(--wq-accent-ink)]',
              )}
            >
              {String(session.number).padStart(2, '0')}
            </span>

            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-2">
                <span className="text-[17px] font-semibold leading-snug text-[var(--wq-text)]">
                  {pickTitle(session, lang)}
                </span>
                {isNext && (
                  <span className="wq-mono rounded-md bg-[var(--wq-accent-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--wq-accent-ink)]">
                    {t('class.next')}
                  </span>
                )}
              </span>

              <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--wq-text-muted)]">
                {session.startsAt && (
                  <span className="inline-flex items-center gap-1">
                    <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                    {formatClassDate(session.startsAt, lang)}
                  </span>
                )}
                {session.room && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                    {t('class.room', { room: session.room })}
                  </span>
                )}
                {!staff && activities.length > 0 && (
                  <span className="wq-mono">
                    {tx('{n}/{total} submitted', { n: submittedCount, total: activities.length })}
                  </span>
                )}
                {!isOpen && session.materials.length > 0 && (
                  <span>
                    {tx('{n} resources', { n: session.materials.length })}
                  </span>
                )}
              </span>

              {staff && session.releasePending && (
                <span className="mt-1 block text-xs text-amber-700">
                  {t('class.releaseOn', { date: formatClassDate(session.materialsReleaseAt, lang) })}
                </span>
              )}
            </span>

            <span className="mt-2 shrink-0 text-[var(--wq-text-muted)]" aria-hidden="true">
              {isOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
            </span>
          </button>

          {(session.interactiveHref || canManage) && (
            <div className="flex shrink-0 flex-wrap items-center gap-1.5 pl-12 sm:pl-2">
              {session.interactiveHref && (
                <Link
                  href={session.interactiveHref}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--wq-accent)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--wq-accent-hover)]"
                >
                  <PlayCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  {t('class.interactive')}
                </Link>
              )}
              {canManage && (
                <>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setEditing(true)}
                    aria-label={tx('Edit session {n}', { n: session.number })}
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                  {!confirmDelete && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setConfirmDelete(true)}
                      aria-label={tx('Delete session {n}', { n: session.number })}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      )}

      {confirmDelete && canManage && (
        <div className="mx-5 mb-3 flex flex-wrap items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">
          <span>{tx('Delete this session?')}</span>
          <Button
            size="sm"
            variant="danger"
            pending={del.pending}
            onClick={() => del.run(() => deleteSession({ sessionId: session.id }), () => router.refresh())}
          >
            {tx('Delete')}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setConfirmDelete(false);
              del.setError(null);
            }}
          >
            {tx('Cancel')}
          </Button>
        </div>
      )}
      {del.error && (
        <div className="px-5 pb-2">
          <ErrorText>{del.error}</ErrorText>
        </div>
      )}

      {isOpen && (
        <div
          id={`session-body-${session.id}`}
          className="space-y-4 border-t border-[var(--wq-border)] px-4 pb-5 pt-3 sm:pl-[4.25rem] sm:pr-5"
        >
          {(canManage || session.materials.length > 0) && (
            <MaterialList
              materials={session.materials}
              offeringId={offeringId}
              staff={staff}
              canManage={canManage}
              sessionOptions={sessionOptions}
            />
          )}
          {canManage && (
            <MaterialUploader offeringId={offeringId} sessionId={session.id} disabled={!storageConnected} />
          )}
          {(canManage || activities.length > 0) && (
            <div className="space-y-1.5 pt-2">
              <h3 className="wq-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--wq-accent-ink)]">
                {t('activity.activities')}
              </h3>
              <ActivityList
                offeringId={offeringId}
                sessionId={session.id}
                activities={activities}
                staff={staff}
                canManage={canManage}
                deboxed
              />
            </div>
          )}
          {recommendedTools.length > 0 && <RecommendedToolsList tools={recommendedTools} />}
        </div>
      )}
    </li>
  );
}
