'use client';

import { Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  BookOpen,
  CalendarCheck,
  Check,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  FolderOpen,
  Menu,
  MessagesSquare,
  PanelLeftClose,
  Plus,
  Rocket,
  Search,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Trophy,
  Wrench,
  X,
} from 'lucide-react';
import { BUILDERS_NAME } from '@/lib/builders';
import { useTranslation, useTx } from '@/lib/i18n';
import { useTheme } from '@/lib/theme';
import { cn } from '@/lib/utils';
import { formatClassDate, pickTitle } from '@/lib/workspace-materials';
import type { StudioShellData } from '@/lib/studio-shell-server';
import ExternalToolLink, { LabToolIcon, toolHostname } from './ExternalToolLink';
import LabToolsDialog from './LabToolsDialog';
import SearchPaletteDialog from './SearchPaletteDialog';
import StudioSettingsDialog from './StudioSettingsDialog';

function HomeViewUrlSync({
  onSync,
}: {
  onSync: (view: 'today' | 'plan') => void;
}) {
  const searchParams = useSearchParams();
  const view = searchParams.get('view') === 'plan' ? 'plan' : 'today';
  useEffect(() => {
    onSync(view);
  }, [view, onSync]);
  return null;
}

export default function ClassStudioShell({
  studio,
  children,
}: {
  studio: StudioShellData | null;
  children: ReactNode;
}) {
  const { t, lang } = useTranslation();
  const tx = useTx();
  const pathname = usePathname();
  const router = useRouter();
  const {
    sidebarCollapsed,
    toggleSidebar,
    showOutline,
    maxToolsShown,
    searchOpen,
    searchToolsOnly,
    openSearch,
    closeSearch,
    settingsOpen,
    setSettingsOpen,
    labToolsOpen,
    setLabToolsOpen,
    deepFocus,
    expandedView,
  } = useTheme();

  const [homeView, setHomeView] = useState<'today' | 'plan'>('today');
  const [outlineOpen, setOutlineOpen] = useState(true);
  const [openSessions, setOpenSessions] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    for (const s of studio?.sessions ?? []) {
      if (s.isNext) init[s.id] = true;
    }
    return init;
  });
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const mobileDialogRef = useRef<HTMLDialogElement>(null);

  // Keep sidebar active state synchronized with instant client-side Today / Course plan tab switches
  useEffect(() => {
    const onViewChanged = (e: Event) => {
      const next = (e as CustomEvent<'today' | 'plan'>).detail;
      if (next === 'today' || next === 'plan') setHomeView(next);
    };
    window.addEventListener('wq:home-view-changed', onViewChanged);
    return () => window.removeEventListener('wq:home-view-changed', onViewChanged);
  }, []);

  useEffect(() => {
    const dlg = mobileDialogRef.current;
    if (!dlg) return;
    if (mobileMoreOpen && !dlg.open) dlg.showModal();
    else if (!mobileMoreOpen && dlg.open) dlg.close();
  }, [mobileMoreOpen]);

  // Global Ctrl/⌘ + K shortcut for "Search Workspace Q" (tools-only when in Deep Focus)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openSearch(deepFocus);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [openSearch, deepFocus]);

  // Full-screen routes (material viewer, projector QR invite) or signed-out / non-enrolled states suppress the Studio rail
  const isFullScreenRoute =
    /\/materials\/[^/]+/.test(pathname) || /\/builders\/invite(\/|$)/.test(pathname);
  const showChrome = Boolean(studio) && !isFullScreenRoute && !deepFocus;
  const showDesktopRail = showChrome && !sidebarCollapsed && !expandedView;

  const offeringId = studio?.offering.id ?? '';
  const baseHref = `/workspace-q/${offeringId}`;
  const onClassRoot = pathname === baseHref;
  const onToday = onClassRoot && homeView === 'today';
  const onPlan =
    (onClassRoot && homeView === 'plan') || pathname.startsWith(`${baseHref}/activities/`);
  const onFiles = pathname.startsWith(`${baseHref}/files`);
  const onDiscussion = pathname.startsWith(`${baseHref}/discussion`);
  const onBoard = pathname.startsWith(`${baseHref}/board`);
  const onBuilders = pathname.startsWith(`${baseHref}/builders`);
  const onManage = pathname.startsWith(`${baseHref}/manage`);

  const switchHomeView = (target: 'today' | 'plan') => {
    setHomeView(target);
    const url = target === 'plan' ? `${baseHref}?view=plan` : baseHref;
    if (onClassRoot && typeof window !== 'undefined') {
      window.history.replaceState(null, '', url);
      window.dispatchEvent(new CustomEvent('wq:set-home-view', { detail: target }));
    } else {
      router.push(url);
    }
  };

  const navItems = studio
    ? [
        {
          key: 'today',
          href: baseHref,
          label: tx('Today'),
          short: tx('Today'),
          active: onToday,
          icon: CalendarCheck,
          onSelect: () => switchHomeView('today'),
        },
        {
          key: 'plan',
          href: `${baseHref}?view=plan`,
          label: tx('Course plan'),
          short: tx('Course plan'),
          active: onPlan,
          icon: BookOpen,
          onSelect: () => switchHomeView('plan'),
        },
        { key: 'files', href: `${baseHref}/files`, label: t('files.nav'), short: t('files.nav'), active: onFiles, icon: FolderOpen },
        { key: 'discussion', href: `${baseHref}/discussion`, label: t('discussion.nav'), short: t('discussion.nav'), active: onDiscussion, icon: MessagesSquare },
        { key: 'board', href: `${baseHref}/board`, label: tx('Live board'), short: tx('Board'), active: onBoard, icon: Trophy },
        ...(studio.buildersShow
          ? [{ key: 'builders', href: `${baseHref}/builders`, label: BUILDERS_NAME, short: BUILDERS_NAME, active: onBuilders, icon: Rocket }]
          : []),
        ...(studio.role === 'staff'
          ? [{ key: 'manage', href: `${baseHref}/manage`, label: tx('Pass code & students'), short: tx('Settings'), active: onManage, icon: Settings }]
          : []),
      ]
    : [];

  const pinnedTools = (studio?.tools ?? []).filter((tool) => tool.pinned);
  const shownTools = pinnedTools.slice(0, maxToolsShown);
  const extraToolsCount = Math.max(0, (studio?.tools.length ?? 0) - shownTools.length);

  const scopeText = (scope: 'COURSE' | 'PROJECT' | 'PERSONAL') =>
    scope === 'COURSE' ? tx('Recommended') : scope === 'PROJECT' ? tx('Project') : tx('Mine');

  const jumpToSession = (num: number) => {
    setHomeView('plan');
    if (typeof window !== 'undefined') {
      if (onClassRoot) {
        window.history.replaceState(null, '', `${baseHref}?view=plan#session-${num}`);
        window.dispatchEvent(new CustomEvent('wq:set-home-view', { detail: 'plan' }));
        window.dispatchEvent(new CustomEvent('wq:open-session', { detail: num }));
        return;
      }
      window.dispatchEvent(new CustomEvent('wq:open-session', { detail: num }));
    }
    router.push(`${baseHref}?view=plan#session-${num}`);
  };

  return (
    <>
      <Suspense fallback={null}>
        <HomeViewUrlSync onSync={setHomeView} />
      </Suspense>
      <div className={cn('flex flex-1 flex-col', !deepFocus && 'pt-[var(--wq-header-h)]')}>
        <div className="flex flex-1">
          {/* ── Desktop Collapsible Course Sidebar (≥1024px) ──────────────── */}
          {showDesktopRail && studio && (
            <aside
              aria-label={tx('Course navigation')}
              className="hidden lg:flex lg:w-[var(--wq-rail-w)] lg:shrink-0 lg:flex-col border-r border-[var(--wq-rail-border)] bg-[var(--wq-rail)] text-[var(--wq-rail-text)]"
            >
              <div className="sticky top-[var(--wq-header-h)] flex max-h-[calc(100vh-var(--wq-header-h))] flex-col overflow-y-auto px-2 py-3.5">
                {/* Course Title Eyebrow + Direct Collapse Toggle */}
                <div className="px-2 pb-2.5">
                  <div className="flex items-center justify-between gap-1">
                    <p className="wq-mono truncate text-[10px] font-semibold uppercase tracking-widest text-[var(--wq-rail-muted)] opacity-80">
                      {tx('Current course')}
                    </p>
                    <button
                      type="button"
                      onClick={toggleSidebar}
                      aria-label={tx('Toggle course sidebar')}
                      title={tx('Toggle course sidebar')}
                      className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[var(--wq-rail-muted)] hover:bg-[var(--wq-rail-hover)] hover:text-[var(--wq-rail-active)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--wq-rail-active)]"
                    >
                      <PanelLeftClose className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  <p
                    title={studio.offering.name}
                    className="mt-0.5 line-clamp-2 text-[13px] font-semibold leading-snug text-[var(--wq-rail-text)]"
                  >
                    {studio.offering.name}
                  </p>
                </div>

                {/* Primary Course Navigation */}
                <nav aria-label={tx('Course pages')} className="space-y-0.5">
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.key}
                        href={item.href}
                        title={item.label}
                        onClick={
                          'onSelect' in item && item.onSelect
                            ? (e) => {
                                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0) {
                                  e.preventDefault();
                                  item.onSelect!();
                                }
                              }
                            : undefined
                        }
                        aria-current={item.active ? 'page' : undefined}
                        className={cn(
                          'flex min-h-[36px] items-center gap-2 rounded-lg px-2 py-1 text-[13px] font-medium transition-colors',
                          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--wq-rail-active)]',
                          item.active
                            ? 'bg-[var(--wq-rail-hover)] font-semibold text-[var(--wq-rail-active)]'
                            : 'text-[var(--wq-rail-muted)] hover:bg-[var(--wq-rail-hover)] hover:text-[var(--wq-rail-active)]',
                        )}
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">{item.label}</span>
                        {item.active && (
                          <span
                            aria-hidden="true"
                            className="ml-auto h-1.5 w-1.5 shrink-0 rounded-full bg-current"
                          />
                        )}
                      </Link>
                    );
                  })}
                </nav>

                {/* Pinned Lab Tools (V3.1: directly under course menu, above session outline) */}
                <section aria-labelledby="studio-tools-head" className="mt-4 border-t border-[var(--wq-rail-border)] pt-3">
                  <div className="flex items-center justify-between gap-1 px-2 pb-1">
                    <h2
                      id="studio-tools-head"
                      className="wq-mono truncate text-[10.5px] font-semibold uppercase tracking-wider text-[var(--wq-rail-muted)]"
                    >
                      {tx('Pinned Lab Tools')}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setLabToolsOpen(true)}
                      aria-haspopup="dialog"
                      aria-label={tx('Manage lab tools')}
                      title={tx('Manage lab tools')}
                      className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[var(--wq-rail-muted)] hover:bg-[var(--wq-rail-hover)] hover:text-[var(--wq-rail-active)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--wq-rail-active)]"
                    >
                      <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  {shownTools.length === 0 ? (
                    <div className="px-2 py-1">
                      <p className="text-xs text-[var(--wq-rail-muted)] opacity-75">
                        {tx('No pinned tools yet.')}
                      </p>
                      <button
                        type="button"
                        onClick={() => setLabToolsOpen(true)}
                        aria-haspopup="dialog"
                        className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[var(--wq-rail-active)] hover:underline"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span className="truncate">{tx('Add or pin tools')}</span>
                      </button>
                    </div>
                  ) : (
                    <ul className="space-y-0.5">
                      {shownTools.map((tool) => {
                        const domain = toolHostname(tool.url);
                        return (
                          <li key={tool.id}>
                            <ExternalToolLink
                              href={tool.url}
                              title={domain ? `${tool.label} · ${domain}` : tool.label}
                              className="flex min-h-[38px] items-center gap-2 rounded-lg px-2 py-1 text-[var(--wq-rail-muted)] transition-colors hover:bg-[var(--wq-rail-hover)] hover:text-[var(--wq-rail-active)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--wq-rail-active)]"
                            >
                              <LabToolIcon kind={tool.kind} className="h-3.5 w-3.5 shrink-0" />
                              <span className="min-w-0 flex-1 leading-tight">
                                <span className="block truncate text-[12.5px] font-semibold">
                                  {tool.label}
                                </span>
                                <span className="block truncate text-[10.5px] opacity-75">
                                  {scopeText(tool.scope)}
                                  {domain ? ` · ${domain}` : ''}
                                </span>
                              </span>
                              <ExternalLink className="h-3 w-3 shrink-0 opacity-75" aria-hidden="true" />
                            </ExternalToolLink>
                          </li>
                        );
                      })}
                    </ul>
                  )}

                  {extraToolsCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setLabToolsOpen(true)}
                      aria-haspopup="dialog"
                      className="mt-1 flex min-h-[34px] w-full items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold text-[var(--wq-rail-active)] hover:bg-[var(--wq-rail-hover)]"
                    >
                      <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{tx('More tools ({n})', { n: extraToolsCount })}</span>
                    </button>
                  )}
                </section>

                {/* Optional Collapsible Session Outline (V3.1) */}
                {showOutline && studio.sessions.length > 0 && (
                  <section className="mt-3.5 border-t border-[var(--wq-rail-border)] pt-2.5">
                    <button
                      type="button"
                      onClick={() => setOutlineOpen((v) => !v)}
                      aria-expanded={outlineOpen}
                      aria-controls="studio-outline-list"
                      className="flex min-h-[34px] w-full items-center justify-between rounded-lg px-2 py-1 text-left wq-mono text-[10.5px] font-semibold uppercase tracking-wider text-[var(--wq-rail-muted)] hover:bg-[var(--wq-rail-hover)] hover:text-[var(--wq-rail-active)]"
                    >
                      <span className="truncate">{tx('Session outline')}</span>
                      {outlineOpen ? (
                        <ChevronDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      ) : (
                        <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      )}
                    </button>

                    {outlineOpen && (
                      <ol id="studio-outline-list" className="mt-1 space-y-0.5">
                        {studio.sessions.map((s) => {
                          const hasChildren = s.materials.length > 0 || s.activities.length > 0;
                          const isExpanded = Boolean(openSessions[s.id]);
                          const title = pickTitle(s, lang);
                          return (
                            <li key={s.id}>
                              <div className="flex items-center min-w-0">
                                {hasChildren ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setOpenSessions((prev) => ({ ...prev, [s.id]: !prev[s.id] }))
                                    }
                                    aria-expanded={isExpanded}
                                    aria-controls={`studio-ol-${s.id}`}
                                    aria-label={`${tx('Contents of')} ${t('class.session', { n: s.number })}`}
                                    className="inline-flex h-7 w-5 shrink-0 items-center justify-center rounded text-[var(--wq-rail-muted)] hover:bg-[var(--wq-rail-hover)] hover:text-[var(--wq-rail-active)]"
                                  >
                                    {isExpanded ? (
                                      <ChevronDown className="h-3 w-3" aria-hidden="true" />
                                    ) : (
                                      <ChevronRight className="h-3 w-3" aria-hidden="true" />
                                    )}
                                  </button>
                                ) : (
                                  <span className="w-5 shrink-0" aria-hidden="true" />
                                )}

                                <button
                                  type="button"
                                  onClick={() => jumpToSession(s.number)}
                                  title={title}
                                  className={cn(
                                    'flex min-h-[34px] min-w-0 flex-1 items-start gap-1.5 rounded-lg px-1.5 py-1 text-left text-[12.5px] transition-colors hover:bg-[var(--wq-rail-hover)]',
                                    s.isNext
                                      ? 'font-semibold text-[var(--wq-rail-active)]'
                                      : 'font-medium text-[var(--wq-rail-muted)] hover:text-[var(--wq-rail-active)]',
                                  )}
                                >
                                  <span className="wq-mono mt-0.5 shrink-0 text-[10.5px] font-semibold">
                                    {String(s.number).padStart(2, '0')}
                                  </span>
                                  <span className="line-clamp-2 flex-1 leading-snug">{title}</span>
                                  {s.isNext ? (
                                    <span className="wq-mono mt-0.5 shrink-0 text-[9.5px] font-semibold uppercase">
                                      {tx('Today')}
                                    </span>
                                  ) : s.isPast ? (
                                    <span className="mt-0.5 shrink-0 text-[var(--wq-rail-active)]">
                                      <Check className="h-3 w-3" aria-hidden="true" />
                                      <span className="sr-only">{t('action.done')}</span>
                                    </span>
                                  ) : s.startsAt ? (
                                    <span className="sr-only">{formatClassDate(s.startsAt, lang)}</span>
                                  ) : null}
                                </button>
                              </div>

                              {hasChildren && isExpanded && (
                                <ul
                                  id={`studio-ol-${s.id}`}
                                  className="ml-4 mt-0.5 mb-1 space-y-0.5 border-l border-[var(--wq-rail-border)] pl-1.5"
                                >
                                  {s.materials.map((m) => {
                                    const mTitle = pickTitle(m, lang);
                                    if (m.kind === 'LINK' && m.externalUrl) {
                                      return (
                                        <li key={`m-${m.id}`}>
                                          <ExternalToolLink
                                            href={m.externalUrl}
                                            title={mTitle}
                                            className="flex min-h-[28px] items-center justify-between gap-1 rounded px-1.5 py-0.5 text-[11.5px] text-[var(--wq-rail-muted)] hover:bg-[var(--wq-rail-hover)] hover:text-[var(--wq-rail-active)]"
                                          >
                                            <span className="truncate">{mTitle}</span>
                                            <ExternalLink className="h-2.5 w-2.5 shrink-0 opacity-70" aria-hidden="true" />
                                          </ExternalToolLink>
                                        </li>
                                      );
                                    }
                                    return (
                                      <li key={`m-${m.id}`}>
                                        <Link
                                          href={
                                            m.canOpen
                                              ? `${baseHref}/materials/${m.id}`
                                              : `${baseHref}?view=plan#session-${s.number}`
                                          }
                                          title={mTitle}
                                          className="block min-h-[28px] truncate rounded px-1.5 py-0.5 text-[11.5px] text-[var(--wq-rail-muted)] hover:bg-[var(--wq-rail-hover)] hover:text-[var(--wq-rail-active)]"
                                        >
                                          {mTitle}
                                        </Link>
                                      </li>
                                    );
                                  })}
                                  {s.activities.map((a) => {
                                    const aTitle = pickTitle(a, lang);
                                    return (
                                      <li key={`a-${a.id}`}>
                                        <Link
                                          href={`${baseHref}/activities/${a.id}`}
                                          title={aTitle}
                                          className="block min-h-[28px] truncate rounded px-1.5 py-0.5 text-[11.5px] font-medium text-[var(--wq-rail-muted)] hover:bg-[var(--wq-rail-hover)] hover:text-[var(--wq-rail-active)]"
                                        >
                                          {aTitle}
                                        </Link>
                                      </li>
                                    );
                                  })}
                                </ul>
                              )}
                            </li>
                          );
                        })}
                      </ol>
                    )}
                  </section>
                )}

                {/* Bottom Community & Quick Preferences Links */}
                <div className="mt-auto space-y-0.5 pt-5">
                  <Link
                    href="/community"
                    title={tx('Quanta Community')}
                    className="flex min-h-[34px] w-full items-center gap-2 rounded-lg px-2 py-1 text-xs font-medium text-[var(--wq-rail-muted)] hover:bg-[var(--wq-rail-hover)] hover:text-[var(--wq-rail-active)]"
                  >
                    <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{tx('Quanta Community')}</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => setSettingsOpen(true)}
                    aria-haspopup="dialog"
                    title={tx('Display & reading settings')}
                    className="flex min-h-[34px] w-full items-center gap-2 rounded-lg px-2 py-1 text-xs font-medium text-[var(--wq-rail-muted)] hover:bg-[var(--wq-rail-hover)] hover:text-[var(--wq-rail-active)]"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{tx('Display & reading settings')}</span>
                  </button>
                </div>
              </div>
            </aside>
          )}

          {/* ── Main Content Slot ──────────────────────────────────────────── */}
          <div className={cn('flex min-w-0 flex-1 flex-col', showChrome && 'pb-20 lg:pb-0')}>
            {children}
          </div>
        </div>
      </div>

      {/* ── Mobile Bottom Navigation Bar (<1024px) ───────────────────────── */}
      {showChrome && studio && (
        <nav
          aria-label={tx('Course navigation')}
          className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t border-[var(--wq-border)] bg-[var(--wq-card)] px-1 pt-1 pb-[calc(0.25rem+env(safe-area-inset-bottom,0px))] lg:hidden"
        >
          {navItems.slice(0, 4).map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.key}
                href={item.href}
                onClick={
                  'onSelect' in item && item.onSelect
                    ? (e) => {
                        if (!e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0) {
                          e.preventDefault();
                          item.onSelect!();
                        }
                      }
                    : undefined
                }
                aria-current={item.active ? 'page' : undefined}
                className={cn(
                  'flex min-h-[44px] min-w-[44px] flex-1 flex-col items-center justify-center gap-0.5 rounded-lg px-1 py-1 text-[11px] font-semibold transition-colors',
                  item.active
                    ? 'bg-[var(--wq-accent-soft)] text-[var(--wq-accent-ink)]'
                    : 'text-[var(--wq-text-muted)] hover:text-[var(--wq-text)]',
                )}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span className="max-w-full truncate">{item.short}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileMoreOpen(true)}
            aria-haspopup="dialog"
            className="flex min-h-[44px] min-w-[44px] flex-1 flex-col items-center justify-center gap-0.5 rounded-lg px-1 py-1 text-[11px] font-semibold text-[var(--wq-text-muted)] hover:text-[var(--wq-text)]"
          >
            <Menu className="h-4 w-4" aria-hidden="true" />
            <span>{tx('More')}</span>
          </button>
        </nav>
      )}

      {/* ── Mobile "More" Drawer Dialog (Pages + Pinned Lab Tools + Settings) ── */}
      <dialog
        ref={mobileDialogRef}
        onClose={() => setMobileMoreOpen(false)}
        onClick={(e) => {
          if (e.target === mobileDialogRef.current) setMobileMoreOpen(false);
        }}
        aria-labelledby="studio-mobile-more-title"
        className="wq-dialog m-auto w-[min(440px,94vw)] max-h-[85dvh] rounded-2xl border border-[var(--wq-border-hover)] bg-[var(--wq-card)] p-5 text-[var(--wq-text)] shadow-2xl"
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 id="studio-mobile-more-title" className="wq-serif text-lg font-semibold">
            Workspace Q
          </h2>
          <button
            type="button"
            onClick={() => setMobileMoreOpen(false)}
            aria-label={tx('Close')}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[var(--wq-text-muted)] hover:bg-[var(--wq-accent-soft)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-4 text-sm">
          <div className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  onClick={(e) => {
                    setMobileMoreOpen(false);
                    if ('onSelect' in item && item.onSelect && !e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0) {
                      e.preventDefault();
                      item.onSelect();
                    }
                  }}
                  aria-current={item.active ? 'page' : undefined}
                  className={cn(
                    'flex min-h-[44px] items-center gap-3 rounded-xl px-3 py-2 font-medium',
                    item.active
                      ? 'bg-[var(--wq-accent-soft)] text-[var(--wq-accent-ink)]'
                      : 'text-[var(--wq-text)] hover:bg-[var(--wq-accent-soft)]',
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
            <Link
              href="/community"
              onClick={() => setMobileMoreOpen(false)}
              className="flex min-h-[44px] items-center gap-3 rounded-xl px-3 py-2 font-medium text-[var(--wq-text)] hover:bg-[var(--wq-accent-soft)]"
            >
              <Sparkles className="h-4 w-4 shrink-0 text-[var(--wq-accent-ink)]" aria-hidden="true" />
              <span>{tx('Quanta Community')}</span>
            </Link>
          </div>

          {studio && (
            <div className="border-t border-[var(--wq-border)] pt-3">
              <div className="flex items-center justify-between px-2 pb-1.5">
                <h3 className="wq-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--wq-accent-ink)]">
                  {tx('Pinned Lab Tools')}
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMoreOpen(false);
                    setLabToolsOpen(true);
                  }}
                  aria-haspopup="dialog"
                  className="text-xs font-semibold text-[var(--wq-accent-ink)] hover:underline"
                >
                  {tx('Manage lab tools')}
                </button>
              </div>
              {shownTools.length === 0 ? (
                <p className="px-2 py-1 text-xs text-[var(--wq-text-muted)]">
                  {tx('No pinned tools yet.')}
                </p>
              ) : (
                <div className="space-y-1">
                  {shownTools.map((tool) => (
                    <ExternalToolLink
                      key={tool.id}
                      href={tool.url}
                      onClick={() => setMobileMoreOpen(false)}
                      className="flex min-h-[44px] items-center gap-3 rounded-xl px-3 py-2 text-[var(--wq-text)] hover:bg-[var(--wq-accent-soft)]"
                    >
                      <LabToolIcon kind={tool.kind} className="h-4 w-4 shrink-0 text-[var(--wq-accent-ink)]" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{tool.label}</span>
                        <span className="block truncate text-xs text-[var(--wq-text-muted)]">
                          {scopeText(tool.scope)} · {toolHostname(tool.url)}
                        </span>
                      </span>
                      <ExternalLink className="h-4 w-4 shrink-0 text-[var(--wq-text-muted)]" aria-hidden="true" />
                    </ExternalToolLink>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex flex-wrap gap-2 border-t border-[var(--wq-border)] pt-3">
            <button
              type="button"
              onClick={() => {
                setMobileMoreOpen(false);
                openSearch(false);
              }}
              aria-haspopup="dialog"
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-[var(--wq-border-hover)] px-3 py-2 text-xs font-semibold text-[var(--wq-text)] hover:bg-[var(--wq-accent-soft)]"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              {tx('Search Workspace Q')}
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMoreOpen(false);
                setSettingsOpen(true);
              }}
              aria-haspopup="dialog"
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-[var(--wq-border-hover)] px-3 py-2 text-xs font-semibold text-[var(--wq-text)] hover:bg-[var(--wq-accent-soft)]"
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              {tx('Settings')}
            </button>
          </div>
        </div>
      </dialog>

      {/* ── Shared Studio Dialogs ────────────────────────────────────────── */}
      <SearchPaletteDialog
        open={searchOpen}
        toolsOnly={searchToolsOnly}
        onClose={closeSearch}
        studio={studio}
      />
      <StudioSettingsDialog
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        inClass={Boolean(studio)}
      />
      {studio && (
        <LabToolsDialog
          open={labToolsOpen}
          onClose={() => setLabToolsOpen(false)}
          offeringId={studio.offering.id}
          staff={studio.role === 'staff'}
          labTools={studio.labTools}
          sessions={studio.sessions}
        />
      )}
    </>
  );
}
