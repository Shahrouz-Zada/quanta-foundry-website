'use client';

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  BookOpen,
  CalendarCheck,
  CalendarDays,
  ClipboardList,
  ExternalLink,
  FileText,
  FolderOpen,
  MessagesSquare,
  PlayCircle,
  Rocket,
  Search,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { BUILDERS_NAME } from '@/lib/builders';
import { useTranslation, useTx } from '@/lib/i18n';
import { readLastWork } from '@/lib/studio-resume';
import { useTheme } from '@/lib/theme';
import { pickTitle } from '@/lib/workspace-materials';
import type { StudioShellData } from '@/lib/studio-shell-server';
import ExternalToolLink, { LabToolIcon, toolHostname } from './ExternalToolLink';

function normalizeSearch(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export default function SearchPaletteDialog({
  open,
  toolsOnly,
  onClose,
  studio,
}: {
  open: boolean;
  toolsOnly: boolean;
  onClose: () => void;
  studio: StudioShellData | null;
}) {
  const { t, lang } = useTranslation();
  const tx = useTx();
  const router = useRouter();
  const { setSettingsOpen, setLabToolsOpen, toggleSidebar } = useTheme();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState('');

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open && !dlg.open) {
      setQuery('');
      dlg.showModal();
      setTimeout(() => inputRef.current?.focus(), 10);
    } else if (!open && dlg.open) {
      dlg.close();
    }
  }, [open]);

  const hit = useMemo(() => {
    const q = normalizeSearch(query.trim());
    return (text: string) => !q || normalizeSearch(text).includes(q);
  }, [query]);

  const navigate = (href: string, sessionNumber?: number, homeView?: 'today' | 'plan') => {
    onClose();
    if (typeof window !== 'undefined') {
      if (homeView) {
        window.dispatchEvent(new CustomEvent('wq:set-home-view', { detail: homeView }));
      }
      if (sessionNumber !== undefined) {
        window.dispatchEvent(new CustomEvent('wq:set-home-view', { detail: 'plan' }));
        window.dispatchEvent(new CustomEvent('wq:open-session', { detail: sessionNumber }));
      }
    }
    router.push(href);
  };

  const offeringId = studio?.offering.id;
  const staff = studio?.role === 'staff';

  const toolItems = (studio?.tools ?? []).filter((tool) =>
    hit(`${tool.label} ${toolHostname(tool.url)} ${tool.note ?? ''}`),
  );

  const scopeText = (scope: 'COURSE' | 'PROJECT' | 'PERSONAL') =>
    scope === 'COURSE' ? tx('Recommended') : scope === 'PROJECT' ? tx('Project') : tx('Mine');

  const pageItems = useMemo(() => {
    if (toolsOnly) return [];
    const list: {
      id: string;
      label: string;
      sub: string;
      href: string;
      icon: typeof BookOpen;
      homeView?: 'today' | 'plan';
    }[] = [];
    if (offeringId) {
      list.push(
        { id: 'p-today', label: tx('Today'), sub: studio?.offering.name ?? 'Workspace Q', href: `/workspace-q/${offeringId}`, icon: CalendarCheck, homeView: 'today' },
        { id: 'p-plan', label: tx('Course plan'), sub: tx('Page'), href: `/workspace-q/${offeringId}?view=plan`, icon: BookOpen, homeView: 'plan' },
        { id: 'p-files', label: t('files.nav'), sub: tx('Page'), href: `/workspace-q/${offeringId}/files`, icon: FolderOpen },
        { id: 'p-disc', label: t('discussion.nav'), sub: tx('Page'), href: `/workspace-q/${offeringId}/discussion`, icon: MessagesSquare },
        { id: 'p-board', label: tx('Live board'), sub: tx('Page'), href: `/workspace-q/${offeringId}/board`, icon: Trophy },
      );
      if (studio?.buildersShow) {
        list.push({ id: 'p-builders', label: BUILDERS_NAME, sub: tx('Page'), href: `/workspace-q/${offeringId}/builders`, icon: Rocket });
      }
      if (staff) {
        list.push({ id: 'p-manage', label: tx('Pass code & students'), sub: tx('Page'), href: `/workspace-q/${offeringId}/manage`, icon: Settings });
      }
    }
    list.push(
      { id: 'p-wq', label: 'Workspace Q', sub: tx('All classes'), href: '/workspace-q', icon: BookOpen },
      { id: 'p-community', label: tx('Quanta Community'), sub: tx('Events & network'), href: '/community', icon: Sparkles },
      { id: 'p-account', label: t('header.myData'), sub: tx('Page'), href: '/workspace-q/account', icon: FileText },
    );
    return list.filter((p) => hit(`${p.label} ${p.sub}`));
  }, [toolsOnly, offeringId, studio, staff, t, tx, hit]);

  const sessionItems = useMemo(() => {
    if (toolsOnly || !studio || !offeringId) return [];
    return studio.sessions
      .map((s) => ({
        id: s.id,
        number: s.number,
        title: pickTitle(s, lang),
        label: `${t('class.session', { n: s.number })}`,
      }))
      .filter((s) => hit(`${s.label} ${s.title}`));
  }, [toolsOnly, studio, offeringId, lang, t, hit]);

  const resourceItems = useMemo(() => {
    if (toolsOnly || !studio || !offeringId) return [];
    const items: {
      key: string;
      title: string;
      sub: string;
      href: string;
      external?: boolean;
      isActivity?: boolean;
    }[] = [];

    for (const s of studio.sessions) {
      const sLabel = t('class.session', { n: s.number });
      for (const a of s.activities) {
        const title = pickTitle(a, lang);
        items.push({
          key: `act-${a.id}`,
          title,
          sub: `${sLabel} · ${t(`activity.kind.${a.kind}`)}`,
          href: `/workspace-q/${offeringId}/activities/${a.id}`,
          isActivity: true,
        });
      }
      for (const m of s.materials) {
        const title = pickTitle(m, lang);
        const href =
          m.kind === 'LINK' && m.externalUrl
            ? m.externalUrl
            : m.canOpen
              ? `/workspace-q/${offeringId}/materials/${m.id}`
              : `/workspace-q/${offeringId}#session-${s.number}`;
        items.push({
          key: `mat-${m.id}`,
          title,
          sub: `${sLabel} · ${t(`class.kind.${m.kind}`)}`,
          href,
          external: m.kind === 'LINK' && Boolean(m.externalUrl),
        });
      }
    }

    for (const a of studio.generalActivities) {
      const title = pickTitle(a, lang);
      items.push({
        key: `act-${a.id}`,
        title,
        sub: `${t('class.general')} · ${t(`activity.kind.${a.kind}`)}`,
        href: `/workspace-q/${offeringId}/activities/${a.id}`,
        isActivity: true,
      });
    }

    for (const m of studio.generalMaterials) {
      const title = pickTitle(m, lang);
      const href =
        m.kind === 'LINK' && m.externalUrl
          ? m.externalUrl
          : m.canOpen
            ? `/workspace-q/${offeringId}/materials/${m.id}`
            : `/workspace-q/${offeringId}`;
      items.push({
        key: `mat-${m.id}`,
        title,
        sub: `${t('class.general')} · ${t(`class.kind.${m.kind}`)}`,
        href,
        external: m.kind === 'LINK' && Boolean(m.externalUrl),
      });
    }

    return items.filter((item) => hit(`${item.title} ${item.sub}`));
  }, [toolsOnly, studio, offeringId, lang, t, hit]);

  const actionItems = useMemo(() => {
    if (toolsOnly) return [];
    const list: { id: string; label: string; sub: string; icon?: typeof SlidersHorizontal; run: () => void }[] = [];
    if (offeringId) {
      const localLast = open ? readLastWork(offeringId) : null;
      const serverResume = studio?.resumeWork ?? null;
      const resumeHref =
        serverResume?.inProgress
          ? serverResume.href
          : localLast?.href ?? serverResume?.href ?? null;
      const resumeTitle =
        serverResume?.inProgress
          ? pickTitle(serverResume, lang)
          : localLast
            ? pickTitle(localLast, lang)
            : serverResume
              ? pickTitle(serverResume, lang)
              : null;
      if (resumeHref && resumeTitle) {
        list.push({
          id: 'act-resume',
          label: tx('Resume work'),
          sub: resumeTitle,
          icon: PlayCircle,
          run: () => navigate(resumeHref),
        });
      }
    }
    list.push({
      id: 'act-settings',
      label: tx('Display & reading settings'),
      sub: tx('Theme, sidebar, font size and spacing'),
      run: () => {
        onClose();
        setSettingsOpen(true);
      },
    });
    if (offeringId) {
      list.push(
        {
          id: 'act-tools',
          label: tx('Manage lab tools'),
          sub: tx('Add, pin, reorder or recommend shortcuts'),
          run: () => {
            onClose();
            setLabToolsOpen(true);
          },
        },
        {
          id: 'act-rail',
          label: tx('Toggle course sidebar'),
          sub: tx('Show or hide the left navigation'),
          run: () => {
            onClose();
            toggleSidebar();
          },
        },
      );
    }
    return list.filter((a) => hit(`${a.label} ${a.sub}`));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toolsOnly, offeringId, open, studio, lang, tx, onClose, setSettingsOpen, setLabToolsOpen, toggleSidebar, hit]);

  const focusItems = () =>
    Array.from(resultsRef.current?.querySelectorAll<HTMLElement>('button, a') ?? []);

  const handleInputKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      focusItems()[0]?.focus();
    } else if (e.key === 'Enter') {
      const first = focusItems()[0];
      if (first) {
        e.preventDefault();
        first.click();
      }
    }
  };

  const handleResultsKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const list = focusItems();
    const idx = list.indexOf(document.activeElement as HTMLElement);
    const next = idx + (e.key === 'ArrowDown' ? 1 : -1);
    if (next < 0) inputRef.current?.focus();
    else list[Math.min(next, list.length - 1)]?.focus();
  };

  const hasAny =
    toolItems.length > 0 ||
    pageItems.length > 0 ||
    sessionItems.length > 0 ||
    resourceItems.length > 0 ||
    actionItems.length > 0;

  const rowClass =
    'flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm text-[var(--wq-text)] transition hover:bg-[var(--wq-accent-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--wq-accent)]';
  const iconBox =
    'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--wq-accent-soft)] text-[var(--wq-accent-ink)]';
  const groupHeading =
    'wq-mono px-2 pt-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--wq-accent-ink)]';

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      aria-labelledby="studio-search-title"
      className="wq-dialog m-auto w-[min(600px,94vw)] max-h-[88dvh] rounded-2xl border border-[var(--wq-border-hover)] bg-[var(--wq-card)] p-5 text-[var(--wq-text)] shadow-2xl"
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 id="studio-search-title" className="wq-serif text-lg font-semibold text-[var(--wq-text)]">
          {toolsOnly ? tx('Open a lab tool') : tx('Search Workspace Q')}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label={tx('Close')}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[var(--wq-text-muted)] hover:bg-[var(--wq-accent-soft)] hover:text-[var(--wq-text)]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <label className="block">
        <span className="sr-only">
          {toolsOnly ? tx('Tool name or website') : tx('Pages, sessions, activities or tools')}
        </span>
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--wq-text-muted)]"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder={
              toolsOnly ? tx('Tool name or website') : tx('Pages, sessions, activities or tools')
            }
            autoComplete="off"
            aria-controls="wq-search-results"
            className="min-h-[44px] w-full rounded-xl border border-[var(--wq-border-hover)] bg-[var(--wq-card-surface)] py-2 pl-9 pr-3 text-sm text-[var(--wq-text)] placeholder:text-[var(--wq-text-muted)] focus:border-[var(--wq-accent)] focus:outline-none"
          />
        </div>
      </label>

      <p className="mt-2 text-xs text-[var(--wq-text-muted)]">
        {tx('Tools open in a new tab. Your work here stays open. Arrow keys move through results.')}
      </p>

      <div
        id="wq-search-results"
        ref={resultsRef}
        role="region"
        aria-live="polite"
        aria-label={tx('Results')}
        onKeyDown={handleResultsKeyDown}
        className="mt-2 max-h-[52dvh] overflow-y-auto pr-1"
      >
        {!hasAny ? (
          <p className="py-6 text-center text-sm text-[var(--wq-text-muted)]">{tx('No matches')}</p>
        ) : (
          <>
            {toolItems.length > 0 && (
              <div>
                <h3 className={groupHeading}>{tx('Lab tools')}</h3>
                {toolItems.map((tool) => (
                  <ExternalToolLink
                    key={tool.id}
                    href={tool.url}
                    title={`${tool.label} · ${toolHostname(tool.url)}`}
                    onClick={onClose}
                    className={rowClass}
                  >
                    <span className={iconBox}>
                      <LabToolIcon kind={tool.kind} className="h-4 w-4" />
                    </span>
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

            {pageItems.length > 0 && (
              <div>
                <h3 className={groupHeading}>{tx('Pages')}</h3>
                {pageItems.map((p) => {
                  const Icon = p.icon;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => navigate(p.href, undefined, p.homeView)}
                      className={rowClass}
                    >
                      <span className={iconBox}>
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{p.label}</span>
                        <span className="block truncate text-xs text-[var(--wq-text-muted)]">{p.sub}</span>
                      </span>
                      <ArrowRight className="h-4 w-4 shrink-0 text-[var(--wq-text-muted)]" aria-hidden="true" />
                    </button>
                  );
                })}
              </div>
            )}

            {sessionItems.length > 0 && offeringId && (
              <div>
                <h3 className={groupHeading}>{tx('Sessions')}</h3>
                {sessionItems.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => navigate(`/workspace-q/${offeringId}?view=plan#session-${s.number}`, s.number)}
                    className={rowClass}
                  >
                    <span className={`${iconBox} wq-mono text-xs font-bold`}>
                      {String(s.number).padStart(2, '0')}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{s.title}</span>
                      <span className="block truncate text-xs text-[var(--wq-text-muted)]">{s.label}</span>
                    </span>
                    <CalendarDays className="h-4 w-4 shrink-0 text-[var(--wq-text-muted)]" aria-hidden="true" />
                  </button>
                ))}
              </div>
            )}

            {resourceItems.length > 0 && (
              <div>
                <h3 className={groupHeading}>{tx('Activities and resources')}</h3>
                {resourceItems.map((r) =>
                  r.external ? (
                    <ExternalToolLink
                      key={r.key}
                      href={r.href}
                      onClick={onClose}
                      className={rowClass}
                    >
                      <span className={iconBox}>
                        <ExternalLink className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{r.title}</span>
                        <span className="block truncate text-xs text-[var(--wq-text-muted)]">{r.sub}</span>
                      </span>
                      <ExternalLink className="h-4 w-4 shrink-0 text-[var(--wq-text-muted)]" aria-hidden="true" />
                    </ExternalToolLink>
                  ) : (
                    <button
                      key={r.key}
                      type="button"
                      onClick={() => navigate(r.href)}
                      className={rowClass}
                    >
                      <span className={iconBox}>
                        {r.isActivity ? (
                          <ClipboardList className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <FileText className="h-4 w-4" aria-hidden="true" />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{r.title}</span>
                        <span className="block truncate text-xs text-[var(--wq-text-muted)]">{r.sub}</span>
                      </span>
                      <ArrowRight className="h-4 w-4 shrink-0 text-[var(--wq-text-muted)]" aria-hidden="true" />
                    </button>
                  ),
                )}
              </div>
            )}

            {actionItems.length > 0 && (
              <div>
                <h3 className={groupHeading}>{tx('Actions')}</h3>
                {actionItems.map((a) => {
                  const Icon = a.icon ?? SlidersHorizontal;
                  return (
                    <button key={a.id} type="button" onClick={a.run} className={rowClass}>
                      <span className={iconBox}>
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{a.label}</span>
                        <span className="block truncate text-xs text-[var(--wq-text-muted)]">{a.sub}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </dialog>
  );
}
