'use client';
// =============================================================================
// WorkspaceQHeader — compact 56 px fixed application header
// Replaces the public Quanta Foundry Navbar on Learning Session routes.
//
// Left:   QF logo → quantafoundry.com  |  "Workspace Q" → /workspace-q
// Centre: Track › Session 01 › Stage breadcrumb (from BreadcrumbContext)
// Right:  Language selector (EN/FR) | Theme toggle | Profile avatar menu
// =============================================================================

import {
  useState, useRef, useEffect, useCallback, type KeyboardEvent,
} from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useParams, usePathname } from 'next/navigation';
import { Sun, Moon, ChevronDown, User, FolderOpen, BookOpen, MessagesSquare, Trophy } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTranslation, useTx, type Lang, type MessageKey } from '@/lib/i18n';
import { useTheme } from '@/lib/theme';
import { useBreadcrumb } from '@/lib/breadcrumb-context';
import ReportProblemModal from './ReportProblemModal';

// ── Profile menu items — defined once as a module constant ────────────────────
// Sign Out is excluded until an authentication layer exists.
// Privacy is active and links to the Quanta Foundry privacy page.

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

// ── Component ─────────────────────────────────────────────────────────────────

export default function WorkspaceQHeader() {
  const { lang, setLang, t } = useTranslation();
  const tx = useTx();
  const { theme, toggleTheme } = useTheme();
  const { track, sessionLabel, stageLabel } = useBreadcrumb();
  // Inside a class (/workspace-q/<offeringId>/…), link to that class's Files page.
  const params = useParams<{ offeringId?: string }>();
  const pathname = usePathname();
  const filesHref = params?.offeringId ? `/workspace-q/${params.offeringId}/files` : null;
  const onFiles = filesHref !== null && pathname === filesHref;
  const discussionHref = params?.offeringId ? `/workspace-q/${params.offeringId}/discussion` : null;
  const onDiscussion = discussionHref !== null && pathname === discussionHref;
  const boardHref = params?.offeringId ? `/workspace-q/${params.offeringId}/board` : null;
  const onBoard = boardHref !== null && pathname === boardHref;
  const classHref = params?.offeringId ? `/workspace-q/${params.offeringId}` : null;
  const onClass = classHref !== null && (pathname === classHref || pathname.startsWith(`${classHref}/materials/`) || pathname.startsWith(`${classHref}/activities/`));

  const [profileOpen, setProfileOpen] = useState(false);
  const [reportOpen,  setReportOpen]  = useState(false);

  const profileBtnRef  = useRef<HTMLButtonElement>(null);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  // Close profile menu on outside click or Escape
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

  // Move focus into menu when it opens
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

  const isDark = theme === 'quanta-dark';

  return (
    <>
      {/* ── Fixed header bar ──────────────────────────────────────────── */}
      <header
        className={cn(
          'fixed top-0 left-0 right-0 z-[60]',
          'h-[var(--wq-header-h)] flex items-center',
          'bg-[var(--wq-shell)] border-b border-[var(--wq-shell-border)]',
          'px-4 sm:px-5 gap-3'
        )}
        aria-label={tx('Workspace Q navigation')}
      >
        {/* ── Left: Logo + Workspace Q link ────────────────────────── */}
        <div className="flex items-center gap-2.5 shrink-0">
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

          {/* Separator */}
          <span className="text-white/15 text-sm select-none" aria-hidden="true">/</span>

          {/* Workspace Q → dashboard (product name, not translated) */}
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
              <span className="text-white/15 text-sm select-none" aria-hidden="true">/</span>
              <Link
                href={filesHref}
                aria-current={onFiles ? 'page' : undefined}
                aria-label={t('files.nav')}
                className={cn(
                  'flex items-center gap-1 text-xs font-semibold transition-colors whitespace-nowrap rounded',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--wq-accent)]',
                  onFiles ? 'text-white' : 'text-white/55 hover:text-white'
                )}
              >
                <FolderOpen size={13} aria-hidden="true" />
                <span className="hidden sm:inline">{t('files.nav')}</span>
              </Link>
            </>
          )}

          {discussionHref && (
            <>
              <span className="text-white/15 text-sm select-none" aria-hidden="true">/</span>
              <Link
                href={discussionHref}
                aria-current={onDiscussion ? 'page' : undefined}
                aria-label={t('discussion.nav')}
                className={cn(
                  'flex items-center gap-1 text-xs font-semibold transition-colors whitespace-nowrap rounded',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--wq-accent)]',
                  onDiscussion ? 'text-white' : 'text-white/55 hover:text-white'
                )}
              >
                <MessagesSquare size={13} aria-hidden="true" />
                <span className="hidden sm:inline">{t('discussion.nav')}</span>
              </Link>
            </>
          )}

          {boardHref && (
            <>
              <span className="text-white/15 text-sm select-none" aria-hidden="true">/</span>
              <Link
                href={boardHref}
                aria-current={onBoard ? 'page' : undefined}
                aria-label={tx('Live board')}
                className={cn(
                  'flex items-center gap-1 text-xs font-semibold transition-colors whitespace-nowrap rounded',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--wq-accent)]',
                  onBoard ? 'text-white' : 'text-white/55 hover:text-white'
                )}
              >
                <Trophy size={13} aria-hidden="true" />
                <span className="hidden sm:inline">{tx('Live board')}</span>
              </Link>
            </>
          )}
        </div>

        {/* ── Centre: Breadcrumb ───────────────────────────────────── */}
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

        {/* Spacer on small screens (breadcrumb is hidden) */}
        <div className="flex-1 md:hidden" aria-hidden="true" />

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

          {/* Theme toggle */}
          <button
            onClick={toggleTheme}
            aria-label={`${t('header.switchTheme')}: ${isDark ? t('header.focusLight') : t('header.quantaDark')}`}
            title={isDark ? t('header.focusLight') : t('header.quantaDark')}
            className={cn(
              'flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-white/45',
              'hover:text-white hover:bg-white/8 transition-colors duration-150',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--wq-accent)]',
            )}
          >
            {isDark
              ? <Sun  size={14} aria-hidden="true" />
              : <Moon size={14} aria-hidden="true" />
            }
            <span className="hidden lg:block text-[11px] font-medium whitespace-nowrap">
              {isDark ? t('header.focusLight') : t('header.quantaDark')}
            </span>
          </button>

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

            {/* Profile dropdown */}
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
                  // Divider
                  if (item.labelKey === null) {
                    return (
                      <div key={item.id} className="h-px mx-2 my-1 bg-white/8" role="separator" />
                    );
                  }

                  const label = t(item.labelKey as MessageKey);

                  // Disabled future feature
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

                  // External / internal link (Privacy)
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

                  // Active action (Report a Problem)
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

      {/* ── Report a Problem modal ────────────────────────────────────── */}
      <ReportProblemModal
        isOpen={reportOpen}
        onClose={() => setReportOpen(false)}
      />
    </>
  );
}
