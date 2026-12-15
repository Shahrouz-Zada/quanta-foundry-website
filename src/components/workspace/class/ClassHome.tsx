'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  BookOpen,
  CalendarCheck,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Eye,
  FolderOpen,
  MapPin,
  Pencil,
  Pin,
  PlayCircle,
  Plus,
  Rocket,
  Settings,
  Sparkles,
  Trash2,
  Trophy,
  Wrench,
} from 'lucide-react';
import { BUILDERS_NAME } from '@/lib/builders';
import { deleteSession, setTodaySession } from '@/app/workspace-q/classes/materials-actions';
import { useTranslation, useTx } from '@/lib/i18n';
import { readLastWork, type LastWorkEntry } from '@/lib/studio-resume';
import { cn } from '@/lib/utils';
import { formatClassDate, pickTitle } from '@/lib/workspace-materials';
import type { ClassHomeData, MaterialView, SessionView, ToolView } from '@/lib/workspace-materials-server';
import { Button, ErrorText, fieldClass, useAction } from '@/components/workspace/files/ui';
import ExternalToolLink, { toolHostname } from '@/components/workspace/studio/ExternalToolLink';
import CommunityHoloCard from '@/components/workspace/studio/CommunityHoloCard';
import type { CommunityCardData } from '@/lib/community';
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
  pinnedTodaySessionId = null,
  todayMode = 'auto',
  initialView = 'today',
  storageConnected,
  builders = { open: false, show: false },
  communityCard = null,
}: {
  offering: { id: string; name: string };
  staff: boolean;
  data: ClassHomeData;
  activities: ActivitySummary[];
  /** Resolved active session for the Today tab (manual pin or smart auto-detect) */
  nextSessionId: string | null;
  /** Explicit Offering.todaySessionId set by staff (null = automatic) */
  pinnedTodaySessionId?: string | null;
  todayMode?: 'pinned' | 'auto';
  initialView?: 'today' | 'plan';
  storageConnected: boolean;
  /** Q Builders: whether the end-of-course invitation is open, and whether to show the link */
  builders?: { open: boolean; show: boolean };
  /** Active Workspace Q holographic community announcement card (null if deactivated) */
  communityCard?: CommunityCardData | null;
}) {
  const { t, lang } = useTranslation();
  const tx = useTx();
  const router = useRouter();
  const todayPinAction = useAction();

  const isEmptyCourse =
    data.sessions.length === 0 && data.general.length === 0 && activities.length === 0;
  const [courseMode, setCourseMode] = useState<'view' | 'edit'>(() =>
    staff && isEmptyCourse ? 'edit' : 'view',
  );
  const canManage = staff && courseMode === 'edit';

  const [activeView, setActiveView] = useState<'today' | 'plan'>(() =>
    data.sessions.length === 0 ? 'plan' : initialView,
  );
  const [adding, setAdding] = useState(false);
  const [lastWork, setLastWork] = useState<LastWorkEntry | null>(null);

  // Read last-opened work in this class on mount (client-only localStorage continuity)
  useEffect(() => {
    setLastWork(readLastWork(offering.id));
  }, [offering.id]);

  // Keep activeView synced withinitialView prop updates
  useEffect(() => {
    if (data.sessions.length === 0) {
      setActiveView('plan');
    } else {
      setActiveView(initialView);
    }
  }, [initialView, data.sessions.length]);

  const selectView = useCallback(
    (next: 'today' | 'plan', hash = '') => {
      const resolved = data.sessions.length === 0 ? 'plan' : next;
      setActiveView(resolved);
      if (typeof window !== 'undefined') {
        const base = `/workspace-q/${offering.id}`;
        const url = resolved === 'plan' ? `${base}?view=plan${hash}` : `${base}${hash}`;
        window.history.replaceState(null, '', url);
        window.dispatchEvent(new CustomEvent('wq:home-view-changed', { detail: resolved }));
      }
    },
    [data.sessions.length, offering.id],
  );

  // Collapsible sessions on Course plan: default to opening all when ≤2 sessions, else open Today's session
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

  // Listen to sidebar Today/Course plan switches, outline session jumps, and URL #session-N hashes
  useEffect(() => {
    const openByNumber = (num: number) => {
      const target = data.sessions.find((s) => s.number === num);
      if (!target) return;
      selectView('plan', `#session-${num}`);
      setOpenIds((prev) => new Set(prev).add(target.id));
      setTimeout(() => {
        document.getElementById(`session-${num}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 40);
    };

    const onJump = (e: Event) => {
      const num = (e as CustomEvent<number>).detail;
      if (typeof num === 'number') openByNumber(num);
    };

    const onSetView = (e: Event) => {
      const v = (e as CustomEvent<'today' | 'plan'>).detail;
      if (v === 'today' || v === 'plan') {
        setActiveView(data.sessions.length === 0 ? 'plan' : v);
      }
    };

    const checkHash = () => {
      const m = /^#session-(\d+)$/.exec(window.location.hash);
      if (m) openByNumber(Number(m[1]));
    };

    checkHash();
    window.addEventListener('wq:open-session', onJump);
    window.addEventListener('wq:set-home-view', onSetView);
    window.addEventListener('hashchange', checkHash);
    return () => {
      window.removeEventListener('wq:open-session', onJump);
      window.removeEventListener('wq:set-home-view', onSetView);
      window.removeEventListener('hashchange', checkHash);
    };
  }, [data.sessions, selectView]);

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

  const todaySession = useMemo(
    () =>
      (nextSessionId ? data.sessions.find((s) => s.id === nextSessionId) : null) ??
      data.sessions[data.sessions.length - 1] ??
      null,
    [data.sessions, nextSessionId],
  );

  // Validate local lastWork against currently visible materials/activities
  const validLastWork = useMemo(() => {
    if (!lastWork) return null;
    if (lastWork.kind === 'activity') {
      const act = activities.find((a) => a.id === lastWork.id && (staff || a.visible));
      return act ? lastWork : null;
    }
    const allMats = [...data.general, ...data.sessions.flatMap((s) => s.materials)];
    const mat = allMats.find((m) => m.id === lastWork.id && m.canOpen);
    return mat ? lastWork : null;
  }, [lastWork, activities, data.general, data.sessions, staff]);

  // Compute primary "Resume work" / Today Focus hero target + optional secondary reading resume
  const { heroTarget, secondaryResume, quickResume } = useMemo(() => {
    const inProgressList = !staff
      ? activities
          .filter((a) => a.visible && a.window === 'open' && a.myStatus === 'in-progress')
          .sort((a, b) => {
            const ta = a.myLastSavedAt ? new Date(a.myLastSavedAt).getTime() : 0;
            const tb = b.myLastSavedAt ? new Date(b.myLastSavedAt).getTime() : 0;
            return tb - ta;
          })
      : [];

    const lastVisitedReading =
      validLastWork && (validLastWork.kind === 'material' || validLastWork.kind === 'notebook')
        ? {
            label: pickTitle(validLastWork, lang),
            href: validLastWork.href,
          }
        : null;

    if (!staff) {
      // 1. Server-saved in-progress draft (highest priority: "Resume work")
      const activeDraft = inProgressList[0] ?? null;
      if (activeDraft) {
        const sess = data.sessions.find((s) => s.id === activeDraft.sessionId);
        const title = pickTitle(activeDraft, lang);
        const href = `/workspace-q/${offering.id}/activities/${activeDraft.id}`;
        return {
          heroTarget: {
            eyebrow: sess
              ? `${tx('Continue your work')} · ${t('class.session', { n: sess.number })}`
              : tx('Continue your work'),
            title,
            subtitle: activeDraft.dueAt
              ? `${t(`activity.kind.${activeDraft.kind}`)} · ${t('activity.due', { date: formatClassDate(activeDraft.dueAt, lang) })}`
              : t(`activity.kind.${activeDraft.kind}`),
            cta: tx('Resume work'),
            href,
            sessionNum: null as number | null,
          },
          secondaryResume: lastVisitedReading,
          quickResume: { label: title, href },
        };
      }

      // 2. Open unsubmitted activity in Today's session (or across the course)
      const todayTodo =
        activities.find(
          (a) =>
            a.visible &&
            a.sessionId === todaySession?.id &&
            a.window === 'open' &&
            a.myStatus !== 'submitted' &&
            a.myStatus !== 'late',
        ) ??
        activities.find(
          (a) =>
            a.visible &&
            a.window === 'open' &&
            a.myStatus !== 'submitted' &&
            a.myStatus !== 'late',
        ) ??
        null;

      if (todayTodo) {
        const sess = data.sessions.find((s) => s.id === todayTodo.sessionId);
        const visitedBefore = validLastWork?.kind === 'activity' && validLastWork.id === todayTodo.id;
        const title = pickTitle(todayTodo, lang);
        const href = `/workspace-q/${offering.id}/activities/${todayTodo.id}`;
        return {
          heroTarget: {
            eyebrow: sess
              ? `${t('class.session', { n: sess.number })} · ${tx('Active work')}`
              : tx('Active work'),
            title,
            subtitle: todayTodo.dueAt
              ? `${t(`activity.kind.${todayTodo.kind}`)} · ${t('activity.due', { date: formatClassDate(todayTodo.dueAt, lang) })}`
              : t(`activity.kind.${todayTodo.kind}`),
            cta: visitedBefore ? tx('Resume work') : tx('Start activity'),
            href,
            sessionNum: null as number | null,
          },
          secondaryResume: lastVisitedReading,
          quickResume: validLastWork
            ? { label: pickTitle(validLastWork, lang), href: validLastWork.href }
            : { label: title, href },
        };
      }

      // 3. Released mark / feedback in Today's session
      const gradedToday = activities.find(
        (a) => a.visible && a.sessionId === todaySession?.id && a.myMark !== null,
      );
      if (gradedToday) {
        const title = pickTitle(gradedToday, lang);
        const href = `/workspace-q/${offering.id}/activities/${gradedToday.id}`;
        return {
          heroTarget: {
            eyebrow: todaySession
              ? `${t('class.session', { n: todaySession.number })} · ${tx('Feedback ready')}`
              : tx('Feedback ready'),
            title,
            subtitle: t(`activity.kind.${gradedToday.kind}`),
            cta: tx('Read feedback'),
            href,
            sessionNum: null as number | null,
          },
          secondaryResume: lastVisitedReading,
          quickResume: validLastWork
            ? { label: pickTitle(validLastWork, lang), href: validLastWork.href }
            : null,
        };
      }

      // 4. Last visited slide deck / notebook / activity when all tasks are done
      if (validLastWork) {
        const title = pickTitle(validLastWork, lang);
        return {
          heroTarget: {
            eyebrow: tx('Continue your work'),
            title,
            subtitle: todaySession ? pickTitle(todaySession, lang) : '',
            cta: tx('Resume work'),
            href: validLastWork.href,
            sessionNum: null as number | null,
          },
          secondaryResume: null,
          quickResume: { label: title, href: validLastWork.href },
        };
      }
    }

    // Staff or learner fallback: Today's active session overview
    if (!todaySession) {
      return { heroTarget: null, secondaryResume: null, quickResume: null };
    }

    const firstOpenableMat = todaySession.materials.find((m) => m.canOpen) ?? null;
    return {
      heroTarget: {
        eyebrow: `${t('class.session', { n: todaySession.number })} · ${tx('Today')}`,
        title: pickTitle(todaySession, lang),
        subtitle: [
          todaySession.startsAt ? formatClassDate(todaySession.startsAt, lang) : null,
          todaySession.room ? t('class.room', { room: todaySession.room }) : null,
        ]
          .filter(Boolean)
          .join(' · '),
        cta: todaySession.interactiveHref
          ? t('class.interactive')
          : firstOpenableMat
            ? tx('Open first resource')
            : tx('View in Course plan'),
        href: todaySession.interactiveHref
          ? todaySession.interactiveHref
          : firstOpenableMat
            ? `/workspace-q/${offering.id}/materials/${firstOpenableMat.id}`
            : `?view=plan#session-${todaySession.number}`,
        sessionNum:
          !todaySession.interactiveHref && !firstOpenableMat ? todaySession.number : null,
      },
      secondaryResume: lastVisitedReading,
      quickResume: validLastWork
        ? { label: pickTitle(validLastWork, lang), href: validLastWork.href }
        : null,
    };
  }, [staff, activities, data.sessions, todaySession, validLastWork, offering.id, lang, t, tx]);

  const handleSetToday = (sessionId: string | null) => {
    todayPinAction.run(
      () => setTodaySession({ offeringId: offering.id, sessionId }),
      () => router.refresh(),
    );
  };

  const effectiveView = data.sessions.length === 0 ? 'plan' : activeView;
  const todayActivities = todaySession
    ? activities.filter((a) => a.sessionId === todaySession.id)
    : [];
  const otherOpenTodos = !staff
    ? activities.filter(
        (a) =>
          a.visible &&
          a.sessionId !== todaySession?.id &&
          a.window === 'open' &&
          a.myStatus !== 'submitted' &&
          a.myStatus !== 'late',
      )
    : [];
  const todayRecommendedTools = todaySession
    ? data.tools.filter((tool) => tool.sessionId === todaySession.id || tool.sessionId === null)
    : courseWideTools;

  return (
    <div className="flex-1 bg-[var(--wq-canvas)] pb-20">
      <div className="mx-auto max-w-7xl space-y-6 px-4 pt-7 sm:px-6 lg:px-8">
        {/* ── Header + Today / Course Plan Tabs + Resume Work + Teaching / Edit ── */}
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
            {/* Quick "Resume work" button whenever browsing Course plan */}
            {effectiveView === 'plan' && quickResume && (
              <Link
                href={quickResume.href}
                title={quickResume.label}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--wq-accent)] bg-[var(--wq-accent-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--wq-accent-ink)] transition hover:bg-[var(--wq-accent)] hover:text-white"
              >
                <PlayCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{tx('Resume work')}</span>
              </Link>
            )}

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

        {/* ── Primary Sub-View Switcher: Today | Course plan ───────────── */}
        {data.sessions.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--wq-border)] pb-3">
            <div
              role="group"
              aria-label={tx('Course view')}
              className="inline-flex rounded-xl border border-[var(--wq-border-hover)] bg-[var(--wq-card)] p-1"
            >
              <button
                type="button"
                onClick={() => selectView('today')}
                aria-pressed={effectiveView === 'today'}
                className={cn(
                  'inline-flex min-h-[36px] items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition',
                  effectiveView === 'today'
                    ? 'bg-[var(--wq-accent)] text-white shadow-xs'
                    : 'text-[var(--wq-text-muted)] hover:text-[var(--wq-text)]',
                )}
              >
                <CalendarCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{tx('Today')}</span>
              </button>
              <button
                type="button"
                onClick={() => selectView('plan')}
                aria-pressed={effectiveView === 'plan'}
                className={cn(
                  'inline-flex min-h-[36px] items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition',
                  effectiveView === 'plan'
                    ? 'bg-[var(--wq-accent)] text-white shadow-xs'
                    : 'text-[var(--wq-text-muted)] hover:text-[var(--wq-text)]',
                )}
              >
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{tx('Course plan')}</span>
                <span
                  className={cn(
                    'wq-mono rounded px-1.5 py-0.5 text-[10px]',
                    effectiveView === 'plan'
                      ? 'bg-white/20 text-white'
                      : 'bg-[var(--wq-canvas-alt)] text-[var(--wq-text-muted)]',
                  )}
                >
                  {data.sessions.length}
                </span>
              </button>
            </div>

            {/* Staff Today-Session Selector (manual pin or smart auto-detect) */}
            {staff && (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1 font-medium text-[var(--wq-text-muted)]">
                  {todayMode === 'pinned' ? (
                    <Pin className="h-3.5 w-3.5 text-[var(--wq-accent-ink)]" aria-hidden="true" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5 text-[var(--wq-accent-ink)]" aria-hidden="true" />
                  )}
                  <span>{tx('Today’s session')}:</span>
                </span>
                <select
                  aria-label={tx('Today’s session')}
                  disabled={todayPinAction.pending}
                  value={pinnedTodaySessionId ?? ''}
                  onChange={(e) => handleSetToday(e.target.value || null)}
                  className={cn(fieldClass, 'h-9 py-1 text-xs sm:w-64')}
                >
                  <option value="">{tx('Automatic (date & latest activity)')}</option>
                  {data.sessions.map((s) => (
                    <option key={s.id} value={s.id}>
                      {t('class.session', { n: s.number })} · {pickTitle(s, lang)}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        )}

        {todayPinAction.error && <ErrorText>{todayPinAction.error}</ErrorText>}

        {staff && !storageConnected && (
          <p className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
            {tx('File storage is not connected yet (STUDENT_FILES_READ_WRITE_TOKEN), so materials can’t be uploaded. Links, sessions and tools work.')}
          </p>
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

        {/* ===================================================================
            VIEW 1: TODAY — Distraction-Free Focus on Today's Session & Tasks
           =================================================================== */}
        {effectiveView === 'today' && todaySession ? (
          <div className="space-y-6">
            {/* Mobile Lab Tools Strip */}
            <ToolsPanel offeringId={offering.id} tools={data.tools} staff={staff} editing={false} />

            {/* Today's Active Session Summary Card */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--wq-border)] bg-[var(--wq-card)] px-4 py-3.5 sm:px-5">
              <div className="flex min-w-0 items-center gap-3.5">
                <span className="wq-mono flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--wq-accent)] text-sm font-bold text-white">
                  {String(todaySession.number).padStart(2, '0')}
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate text-base font-semibold text-[var(--wq-text)] sm:text-lg">
                      {pickTitle(todaySession, lang)}
                    </h2>
                    <span className="wq-mono rounded-md bg-[var(--wq-accent-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--wq-accent-ink)]">
                      {tx('Today')}
                    </span>
                    {staff && (
                      <span className="text-xs text-[var(--wq-text-muted)]">
                        · {todayMode === 'pinned' ? tx('Pinned') : tx('Auto-detected')}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--wq-text-muted)]">
                    {todaySession.startsAt && (
                      <span className="inline-flex items-center gap-1">
                        <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                        {formatClassDate(todaySession.startsAt, lang)}
                      </span>
                    )}
                    {todaySession.room && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                        {t('class.room', { room: todaySession.room })}
                      </span>
                    )}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {todaySession.interactiveHref && (
                  <Link
                    href={todaySession.interactiveHref}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[var(--wq-accent)] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[var(--wq-accent-hover)]"
                  >
                    <PlayCircle className="h-4 w-4" aria-hidden="true" />
                    <span>{t('class.interactive')}</span>
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => {
                    selectView('plan', `#session-${todaySession.number}`);
                    setOpenIds((prev) => new Set(prev).add(todaySession.id));
                  }}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--wq-border-hover)] bg-[var(--wq-card-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--wq-text)] hover:bg-[var(--wq-accent-soft)]"
                >
                  <span>{tx('View in Course plan')}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Scientific Studio Hero Card ("Resume work / Current focus") + Optional Holographic Community Card */}
            {(heroTarget || (!canManage && communityCard)) && (
              <div className="flex flex-col gap-5 lg:flex-row lg:items-stretch">
                {heroTarget && (
                  <section
                    aria-label={tx('Current focus')}
                    className="relative isolate flex min-w-0 flex-1 flex-col justify-between overflow-hidden rounded-2xl bg-[var(--wq-shell-alt)] px-6 py-6 text-white shadow-sm sm:px-7"
                  >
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

                    <div>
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
                    </div>

                    <div className="mt-5 flex flex-wrap items-center gap-2.5">
                      {heroTarget.sessionNum !== null ? (
                        <button
                          type="button"
                          onClick={() => {
                            window.dispatchEvent(
                              new CustomEvent('wq:open-session', { detail: heroTarget.sessionNum }),
                            );
                          }}
                          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[var(--wq-hero-hl)] px-4 py-2 text-sm font-semibold text-[var(--wq-shell)] transition hover:bg-white"
                        >
                          <span>{heroTarget.cta}</span>
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </button>
                      ) : (
                        <Link
                          href={heroTarget.href}
                          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[var(--wq-hero-hl)] px-4 py-2 text-sm font-semibold text-[var(--wq-shell)] transition hover:bg-white"
                        >
                          <span>{heroTarget.cta}</span>
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                      )}

                      {secondaryResume && secondaryResume.href !== heroTarget.href && (
                        <Link
                          href={secondaryResume.href}
                          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
                        >
                          <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span className="max-w-[240px] truncate">
                            {tx('Continue reading')}: {secondaryResume.label}
                          </span>
                        </Link>
                      )}
                    </div>
                  </section>
                )}

                {!canManage && communityCard && (
                  <CommunityHoloCard card={communityCard} className="mx-auto lg:mx-0" />
                )}
              </div>
            )}

            {/* Two-Column Today Split: Left = Today's Tasks & To-Do, Right = Today's Resources & Tools */}
            <div className="grid items-start gap-6 lg:grid-cols-[1.08fr_1fr]">
              {/* Left: Today's Activities + Any Other Open Unsubmitted Tasks */}
              <section aria-labelledby="today-tasks-title" className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 id="today-tasks-title" className="wq-serif text-xl font-normal text-[var(--wq-text)]">
                    {tx('Today’s tasks')}
                  </h2>
                  {activities.length > todayActivities.length && (
                    <button
                      type="button"
                      onClick={() => selectView('plan')}
                      className="text-xs font-semibold text-[var(--wq-accent-ink)] hover:underline"
                    >
                      {tx('All sessions')} →
                    </button>
                  )}
                </div>

                <div className="rounded-2xl border border-[var(--wq-border)] bg-[var(--wq-card)] p-4 sm:p-5 space-y-4">
                  {!canManage && todayActivities.length === 0 ? (
                    <p className="text-sm text-[var(--wq-text-muted)]">
                      {tx('No activities scheduled for today’s session.')}
                    </p>
                  ) : (
                    <ActivityList
                      offeringId={offering.id}
                      sessionId={todaySession.id}
                      activities={todayActivities}
                      staff={staff}
                      canManage={canManage}
                      deboxed
                    />
                  )}

                  {otherOpenTodos.length > 0 && (
                    <div className="border-t border-[var(--wq-border)] pt-3 space-y-2">
                      <h3 className="wq-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--wq-accent-ink)]">
                        {tx('Also open from other sessions')}
                      </h3>
                      <ul className="divide-y divide-[var(--wq-border)]">
                        {otherOpenTodos.map((act) => {
                          const sess = data.sessions.find((s) => s.id === act.sessionId);
                          return (
                            <li key={act.id} className="py-2 first:pt-0 last:pb-0">
                              <Link
                                href={`/workspace-q/${offering.id}/activities/${act.id}`}
                                className="flex items-center justify-between gap-3 rounded-xl px-2 py-1.5 text-sm text-[var(--wq-text)] transition hover:bg-[var(--wq-accent-soft)]"
                              >
                                <span className="min-w-0">
                                  <span className="flex items-center gap-2">
                                    {sess && (
                                      <span className="wq-mono rounded bg-[var(--wq-accent-soft)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--wq-accent-ink)]">
                                        S{String(sess.number).padStart(2, '0')}
                                      </span>
                                    )}
                                    <span className="truncate font-semibold">{pickTitle(act, lang)}</span>
                                  </span>
                                  <span className="mt-0.5 block text-xs text-[var(--wq-text-muted)]">
                                    {act.myStatus === 'in-progress' ? tx('Resume work') : tx('Start activity')}
                                    {act.dueAt ? ` · ${t('activity.due', { date: formatClassDate(act.dueAt, lang) })}` : ''}
                                  </span>
                                </span>
                                <ArrowRight className="h-4 w-4 shrink-0 text-[var(--wq-text-muted)]" aria-hidden="true" />
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}
                </div>
              </section>

              {/* Right: Today's Session Materials & Recommended Tools */}
              <section aria-labelledby="today-resources-title" className="space-y-3">
                <h2 id="today-resources-title" className="wq-serif text-xl font-normal text-[var(--wq-text)]">
                  {tx('Today’s resources')}
                </h2>

                <div className="rounded-2xl border border-[var(--wq-border)] bg-[var(--wq-card)] p-4 sm:p-5 space-y-4">
                  <MaterialList
                    materials={todaySession.materials}
                    offeringId={offering.id}
                    staff={staff}
                    canManage={canManage}
                    sessionOptions={sessionOptions}
                  />
                  {canManage && (
                    <MaterialUploader
                      offeringId={offering.id}
                      sessionId={todaySession.id}
                      disabled={!storageConnected}
                    />
                  )}
                  {todayRecommendedTools.length > 0 && (
                    <RecommendedToolsList tools={todayRecommendedTools} />
                  )}
                </div>
              </section>
            </div>

            {/* Calm Bridge to Full Multi-Session Course Plan */}
            {data.sessions.length > 1 && (
              <div className="flex justify-center pt-2">
                <button
                  type="button"
                  onClick={() => selectView('plan')}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[var(--wq-border-hover)] bg-[var(--wq-card)] px-4 py-2 text-xs font-semibold text-[var(--wq-text)] transition hover:border-[var(--wq-accent)] hover:bg-[var(--wq-accent-soft)]"
                >
                  <BookOpen className="h-4 w-4 text-[var(--wq-accent-ink)]" aria-hidden="true" />
                  <span>{tx('View full course plan ({n} sessions)', { n: data.sessions.length })}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        ) : (
          /* =================================================================
             VIEW 2: COURSE PLAN — Full Multi-Session Syllabus & Authoring
             ================================================================= */
          <div className="flex flex-col gap-6 xl:flex-row xl:items-start">
            <div className="min-w-0 flex-1 space-y-7">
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
                  initial={{
                    number: nextNumber,
                    titleEn: '',
                    titleFr: '',
                    startsAt: '',
                    room: '',
                    releaseAt: '',
                    offeringSessionId: '',
                  }}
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
                      isToday={s.id === nextSessionId}
                      isPinnedToday={s.id === pinnedTodaySessionId}
                      onSetToday={() =>
                        handleSetToday(s.id === pinnedTodaySessionId ? null : s.id)
                      }
                      settingToday={todayPinAction.pending}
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

            {!canManage && communityCard && (
              <CommunityHoloCard card={communityCard} className="mx-auto xl:sticky xl:top-20 xl:mx-0" />
            )}
          </div>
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
  isToday,
  isPinnedToday,
  onSetToday,
  settingToday,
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
  isToday: boolean;
  isPinnedToday: boolean;
  onSetToday: () => void;
  settingToday: boolean;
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
      className={cn('scroll-mt-20 transition-colors', isToday && 'bg-[var(--wq-card-surface)]/60')}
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
                isToday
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
                {isToday && (
                  <span className="wq-mono rounded-md bg-[var(--wq-accent-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--wq-accent-ink)]">
                    {tx('Today')}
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
                  <button
                    type="button"
                    disabled={settingToday}
                    onClick={onSetToday}
                    aria-pressed={isPinnedToday}
                    title={
                      isPinnedToday
                        ? tx('Click to switch back to automatic detection')
                        : tx('Show this session on the Today tab for students')
                    }
                    className={cn(
                      'inline-flex min-h-[32px] items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition',
                      isPinnedToday
                        ? 'border-[var(--wq-accent)] bg-[var(--wq-accent)] text-white'
                        : 'border-[var(--wq-border-hover)] bg-[var(--wq-card-surface)] text-[var(--wq-text)] hover:border-[var(--wq-accent)] hover:bg-[var(--wq-accent-soft)]',
                    )}
                  >
                    {isPinnedToday ? (
                      <>
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{tx('Pinned as Today')}</span>
                      </>
                    ) : (
                      <>
                        <Pin className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{tx('Set as Today')}</span>
                      </>
                    )}
                  </button>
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
