'use client';
// =============================================================================
// WorkspaceQHeader — compact 56 px fixed application header (Scientific Studio V3.1)
// Left:   Sidebar toggle (in class) | QF logo | Workspace Q | Class quick links
// Centre: Search Workspace Q (Ctrl/⌘ K) pill | Session breadcrumb
// Right:  EN/FR switch | Theme cycle (3 themes) | Display & reading settings | Profile
// =============================================================================

import {
  useState, useRef, useEffect, useCallback, type KeyboardEvent,
} from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useParams, usePathname } from 'next/navigation';
import {
  Sun, Moon, Sunset, ChevronDown, User, FolderOpen, BookOpen,
  MessagesSquare, Trophy, PanelLeft, Search, SlidersHorizontal,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTranslation, useTx, type Lang, type MessageKey } from '@/lib/i18n';
import { useTheme } from '@/lib/theme';
import { useBreadcrumb } from '@/lib/breadcrumb-context';
import ReportProblemModal from './ReportProblemModal';

type ProfileMenuItem =
  | { id: string; labelKey: MessageKey; disabled: false; href: string | undefined; isReport?: boolean; internal?: boolean }
  | { id: string; labelKey: MessageKey; disabled: true;  href: undefined }
  | { id: string; labelKey: null;       disabled: false; href: undefined };

const PROFILE_MENU_ITEMS: ProfileMenuItem[] = [
  { id: 'my-data',     labelKey: 'header.myData',       disabled: false, href: '/workspace-q/account', internal: true },
  { id: 'my-profile',  labelKey: 'header.myProfile',    disabled: true,  href: undefined },
  { id: 'my-progress', labelKey: 'header.myProgress',   disabled: true,  href: undefined },
  { id: 'preferences', labelKey: 'header.preferences',  disabled: true,  href: undefined },
  { id: 'divider-1',   labelKey: null,                  disabled: false, href: undefined },
  { id: 'report',      labelKey: 'header.reportProblem',disabled: false, href: undefined, isReport: true },
  { id: 'privacy',     labelKey: 'header.privacy',      disabled: false, href: 'https://www.quantafoundry.com/privacy' },
];

export default function WorkspaceQHeader() {
  const { lang, setLang, t } = useTranslation();
  const tx = useTx();
  const {
    theme,
    toggleTheme,
    sidebarCollapsed,
    toggleSidebar,
    openSearch,
    setSettingsOpen,
    deepFocus,
  } = useTheme();
  const { track, sessionLabel, stageLabel } = useBreadcrumb();
  const params = useParams<{ offeringId?: string }>();
  const pathname = usePathname();

  const onInteractiveSession = pathname.includes('/session/');
  const isFullScreenViewer = /\/materials\/[^/]+/.test(pathname) || /\/builders\/invite(\/|$)/.test(pathname);
  const inStudioClass = Boolean(params?.offeringId) && !onInteractiveSession;

  const filesHref = params?.offeringId ? `/workspace-q/${params.offeringId}/files` : null;
  const onFiles = filesHref !== null && pathname === filesHref;
  const discussionHref = params?.offeringId ? `/workspace-q/${params.offeringId}/discussion` : null;
  const onDiscussion = discussionHref !== null && pathname === discussionHref;
  const boardHref = params?.offeringId ? `/workspace-q/${params.offeringId}/board` : null;
  const onBoard = boardHref !== null && pathname === boardHref;
  const classHref = params?.offeringId ? `/workspace-q/${params.offeringId}` : null;
  const onClass =
    classHref !== null &&
    (pathname === classHref ||
      pathname.startsWith(`${classHref}/materials/`) ||
      pathname.startsWith(`${classHref}/activities/`));

  const [profileOpen, setProfileOpen] = useState(false);
  const [reportOpen,  setReportOpen]  = useState(false);

  const profileBtnRef  = useRef<HTMLButtonElement>(null);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!profileOpen) return;
    const handleClick = (e: MouseEvent) => {
      if (
        !profileMenuRef.current?.contains(e.target as Node) &&
        !profileBtnRef.current?.contains(e.target as Node)
      ) setProfileOpen(false);
    };
    const handleKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        setProfileOpen(false);
        profileBtnRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', handleClick);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('keydown', handleKey);
    };
  }, [profileOpen]);

  useEffect(() => {
    if (!profileOpen) return;
    const first = profileMenuRef.current?.querySelector<HTMLElement>(
      'button:not([disabled]), a[href]'
    );
    first?.focus();
  }, [profileOpen]);

  const handleProfileKeyDown = useCallback((e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setProfileOpen((p) => !p);
    }
    if (e.key === 'Escape') setProfileOpen(false);
  }, []);

  if (deepFocus) return null;

  const themeLabel =
    theme === 'focus-light' ? 'Focus Light' : theme === 'dusk' ? 'Dusk Slate' : 'Quanta Dark';

  return (
    <>
      {/* ── Fixed header bar ──────────────────────────────────────────── */}
      <header
        className={cn(
          'fixed top-0 left-0 right-0 z-[60]',
          'h-[var(--wq-header-h)] flex items-center',
          'bg-[var(--wq-shell)] border-b border-[var(--wq-shell-border)]',
          'px-3 sm:px-5 gap-2.5'
        )}
        aria-label={tx('Workspace Q navigation')}
      >
        {/* ── Left: Sidebar toggle + Logo + Workspace Q + Class links ── */}
        <div className="flex items-center gap-2 shrink-0">
          {inStudioClass && !isFullScreenViewer && (
            <button
              type="button"
              onClick={toggleSidebar}
              aria-expanded={!sidebarCollapsed}
              aria-label={tx('Toggle course sidebar')}
              title={tx('Toggle course sidebar')}
              className="hidden lg:inline-flex h-8 w-8 items-center justify-center rounded-lg text-white/60 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--wq-accent)]"
            >
              <PanelLeft size={15} aria-hidden="true" />
            </button>
          )}

          {/* QF logo → public homepage */}
          <Link
            href="https://www.quantafoundry.com"
            aria-label={tx('Return to Quanta Foundry homepage')}
            className="flex items-center gap-2 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--wq-accent)] rounded"
          >
            <Image
              src="/images/logo.jpg"
              alt={tx('Quanta Foundry logo')}
              width={28}
              height={28}
              className="rounded transition-opacity group-hover:opacity-80"
              priority
            />
            <span className="hidden sm:block text-xs font-semibold text-white/55 group-hover:text-white/80 transition-colors whitespace-nowrap">
              Quanta Foundry
            </span>
          </Link>

          <span className="text-white/15 text-sm select-none" aria-hidden="true">/</span>

          <Link
            href="/workspace-q"
            className="text-xs font-semibold text-white/80 hover:text-white transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--wq-accent)] rounded"
          >
            {t('nav.workspaceQ')}
          </Link>

          {classHref && (
            <>
              <span className="text-white/15 text-sm select-none" aria-hidden="true">/</span>
              <Link
                href={classHref}
                aria-current={onClass ? 'page' : undefined}
                aria-label={t('class.home')}
                className={cn(
                  'flex items-center gap-1 text-xs font-semibold transition-colors whitespace-nowrap rounded',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--wq-accent)]',
                  onClass ? 'text-white' : 'text-white/55 hover:text-white'
                )}
              >
                <BookOpen size={13} aria-hidden="true" />
                <span className="hidden sm:inline">{t('class.home')}</span>
              </Link>
            </>
          )}

          {filesHref && (
            <>
              <span className="hidden xl:inline text-white/15 text-sm select-none" aria-hidden="true">/</span>
              <Link
                href={filesHref}
                aria-current={onFiles ? 'page' : undefined}
                aria-label={t('files.nav')}
                className={cn(
                  'hidden xl:flex items-center gap-1 text-xs font-semibold transition-colors whitespace-nowrap rounded',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--wq-accent)]',
                  onFiles ? 'text-white' : 'text-white/55 hover:text-white'
                )}
              >
                <FolderOpen size={13} aria-hidden="true" />
                <span>{t('files.nav')}</span>
              </Link>
            </>
          )}

          {discussionHref && (
            <>
              <span className="hidden xl:inline text-white/15 text-sm select-none" aria-hidden="true">/</span>
              <Link
                href={discussionHref}
                aria-current={onDiscussion ? 'page' : undefined}
                aria-label={t('discussion.nav')}
                className={cn(
                  'hidden xl:flex items-center gap-1 text-xs font-semibold transition-colors whitespace-nowrap rounded',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--wq-accent)]',
                  onDiscussion ? 'text-white' : 'text-white/55 hover:text-white'
                )}
              >
                <MessagesSquare size={13} aria-hidden="true" />
                <span>{t('discussion.nav')}</span>
              </Link>
            </>
          )}

          {boardHref && (
            <>
              <span className="hidden xl:inline text-white/15 text-sm select-none" aria-hidden="true">/</span>
              <Link
                href={boardHref}
                aria-current={onBoard ? 'page' : undefined}
                aria-label={tx('Live board')}
                className={cn(
                  'hidden xl:flex items-center gap-1 text-xs font-semibold transition-colors whitespace-nowrap rounded',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--wq-accent)]',
                  onBoard ? 'text-white' : 'text-white/55 hover:text-white'
                )}
              >
                <Trophy size={13} aria-hidden="true" />
                <span>{tx('Live board')}</span>
              </Link>
            </>
          )}
        </div>

        {/* ── Centre: Search Workspace Q pill (in Studio) or Session Breadcrumb ── */}
        {inStudioClass ? (
          <div className="flex flex-1 items-center justify-end md:justify-center min-w-0">
            <button
              type="button"
              onClick={() => openSearch(false)}
              aria-haspopup="dialog"
              aria-keyshortcuts="Control+K Meta+K"
              aria-label={tx('Search Workspace Q')}
              className="inline-flex items-center justify-between gap-4 rounded-lg border border-white/12 bg-white/6 px-2.5 py-1.5 text-xs text-white/65 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--wq-accent)] md:min-w-[230px] lg:min-w-[280px]"
            >
              <span className="flex items-center gap-2 truncate">
                <Search size={13} aria-hidden="true" />
                <span className="hidden md:inline truncate">{tx('Search Workspace Q')}</span>
              </span>
              <kbd className="wq-mono hidden md:inline rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-white/75">
                Ctrl K
              </kbd>
            </button>
          </div>
        ) : (
          <>
            <nav
              className="hidden md:flex flex-1 items-center justify-center min-w-0"
              aria-label={tx('Session breadcrumb')}
            >
              <ol className="flex items-center gap-1.5 text-xs text-white/35 min-w-0">
                {track && (
                  <>
                    <li className="truncate max-w-[12rem]">
                      <span className="font-medium text-white/50 whitespace-nowrap">{track}</span>
                    </li>
                    <li aria-hidden="true" className="text-white/20 shrink-0">›</li>
                  </>
                )}
                {sessionLabel && (
                  <>
                    <li>
                      <Link
                        href="/workspace-q/learning-sessions/session-01?stage=overview"
                        className="hover:text-white/70 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--wq-accent)] rounded"
                      >
                        {sessionLabel}
                      </Link>
                    </li>
                    <li aria-hidden="true" className="text-white/20 shrink-0">›</li>
                  </>
                )}
                {stageLabel && (
                  <li aria-current="page">
                    <span className="text-white/75 font-medium whitespace-nowrap">{stageLabel}</span>
                  </li>
                )}
              </ol>
            </nav>
            <div className="flex-1 md:hidden" aria-hidden="true" />
          </>
        )}

        {/* ── Right: Controls ──────────────────────────────────────── */}
        <div className="flex items-center gap-1.5 shrink-0">

          {/* Language selector — EN / FR */}
          <div
            className="flex items-center rounded-lg overflow-hidden border border-white/10 bg-white/5"
            role="group"
            aria-label={t('header.language')}
          >
            {(['en', 'fr'] as Lang[]).map((code) => (
              <button
                key={code}
                onClick={() => setLang(code)}
                aria-pressed={lang === code}
                aria-label={code === 'en' ? 'English' : 'Français'}
                className={cn(
                  'px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide transition-colors duration-150',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--wq-accent)]',
                  lang === code
                    ? 'bg-[var(--wq-accent)] text-white'
                    : 'text-white/45 hover:text-white/70'
                )}
              >
                {code.toUpperCase()}
              </button>
            ))}
          </div>

          {/* Theme cycle (Focus Light → Dusk Slate → Quanta Dark) */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`${t('header.switchTheme')}: ${themeLabel}`}
            title={`${t('header.switchTheme')}: ${themeLabel}`}
            className={cn(
              'flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-white/55',
              'hover:text-white hover:bg-white/8 transition-colors duration-150',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--wq-accent)]',
            )}
          >
            {theme === 'focus-light' ? (
              <Sun size={14} aria-hidden="true" />
            ) : theme === 'dusk' ? (
              <Sunset size={14} aria-hidden="true" />
            ) : (
              <Moon size={14} aria-hidden="true" />
            )}
            <span className="hidden lg:block text-[11px] font-medium whitespace-nowrap">
              {themeLabel}
            </span>
          </button>

          {/* Display & Reading Settings button (in Studio classes) */}
          {inStudioClass && (
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-haspopup="dialog"
              aria-label={tx('Display & reading settings')}
              title={tx('Display & reading settings')}
              className="inline-flex items-center justify-center rounded-lg px-2 py-1.5 text-white/55 transition-colors hover:bg-white/8 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--wq-accent)]"
            >
              <SlidersHorizontal size={14} aria-hidden="true" />
            </button>
          )}

          {/* Profile avatar */}
          <div className="relative">
            <button
              ref={profileBtnRef}
              onClick={() => setProfileOpen((p) => !p)}
              onKeyDown={handleProfileKeyDown}
              aria-haspopup="menu"
              aria-expanded={profileOpen}
              aria-label={t(profileOpen ? 'header.closeProfile' : 'header.openProfile')}
              className={cn(
                'flex items-center gap-1.5 pl-1 pr-2 py-1 rounded-lg transition-colors duration-150',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--wq-accent)]',
                profileOpen ? 'bg-white/10 text-white' : 'text-white/45 hover:text-white hover:bg-white/8'
              )}
            >
              <span
                aria-hidden="true"
                className="w-6 h-6 rounded-full bg-[var(--wq-accent)] flex items-center justify-center text-white text-[10px] font-bold"
              >
                <User size={12} />
              </span>
              <ChevronDown
                size={12}
                aria-hidden="true"
                className={cn(
                  'hidden sm:block transition-transform duration-150',
                  profileOpen && 'rotate-180'
                )}
              />
            </button>

            {profileOpen && (
              <div
                ref={profileMenuRef}
                role="menu"
                aria-label={t('header.profile')}
                className={cn(
                  'absolute right-0 top-[calc(100%+8px)] z-10 w-56',
                  'rounded-xl border border-[var(--wq-shell-border)] shadow-xl shadow-black/25',
                  'bg-[var(--wq-shell)] py-1.5 overflow-hidden',
                )}
              >
                {PROFILE_MENU_ITEMS.map((item) => {
                  if (item.labelKey === null) {
                    return (
                      <div key={item.id} className="h-px mx-2 my-1 bg-white/8" role="separator" />
                    );
                  }

                  const label = t(item.labelKey as MessageKey);

                  if (item.disabled) {
                    return (
                      <div
                        key={item.id}
                        role="menuitem"
                        aria-disabled="true"
                        className="flex items-center justify-between px-4 py-2.5 text-sm text-white/25 cursor-not-allowed select-none"
                      >
                        <span>{label}</span>
                        <span className="text-[10px] font-semibold text-[var(--wq-accent)]/50 uppercase tracking-wide border border-[var(--wq-accent)]/20 px-1.5 py-0.5 rounded">
                          {t('header.comingLater')}
                        </span>
                      </div>
                    );
                  }

                  if (item.href) {
                    return (
                      <a
                        key={item.id}
                        href={item.href}
                        target={'internal' in item && item.internal ? undefined : '_blank'}
                        rel={'internal' in item && item.internal ? undefined : 'noopener noreferrer'}
                        role="menuitem"
                        onClick={() => setProfileOpen(false)}
                        className={cn(
                          'block px-4 py-2.5 text-sm transition-colors duration-100',
                          'focus-visible:outline-none focus-visible:bg-white/8',
                          'text-white/70 hover:text-white hover:bg-white/8',
                        )}
                      >
                        {label}
                      </a>
                    );
                  }

                  return (
                    <button
                      key={item.id}
                      role="menuitem"
                      onClick={() => {
                        setProfileOpen(false);
                        if ((item as { isReport?: boolean }).isReport) setReportOpen(true);
                      }}
                      className={cn(
                        'w-full text-left px-4 py-2.5 text-sm transition-colors duration-100',
                        'focus-visible:outline-none focus-visible:bg-white/8',
                        'text-white/70 hover:text-white hover:bg-white/8',
                      )}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </header>

      <ReportProblemModal
        isOpen={reportOpen}
        onClose={() => setReportOpen(false)}
      />
    </>
  );
}
