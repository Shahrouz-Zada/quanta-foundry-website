'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import {
  BookOpen,
  Columns2,
  Expand,
  Focus,
  Minimize2,
  Pause,
  PenLine,
  Play,
  RotateCcw,
  Shrink,
  Timer,
  Wrench,
  X,
} from 'lucide-react';
import { useTx } from '@/lib/i18n';
import { useTheme } from '@/lib/theme';
import { cn } from '@/lib/utils';

type DesktopLayout = 'ref' | 'split' | 'write';
type MobilePane = 'ref' | 'write';

const SPLIT_STORAGE_KEY = 'wq-workbench-split-v1';
const MIN_SPLIT = 34;
const MAX_SPLIT = 60;
const DEFAULT_SPLIT = 46;

function clampSplit(pct: number): number {
  return Math.min(MAX_SPLIT, Math.max(MIN_SPLIT, Math.round(pct)));
}

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function SplitWorkbench({
  activityTitle,
  defaultLayout = 'split',
  referenceCount = 0,
  headerSlot,
  referencePane,
  answerPane,
}: {
  activityTitle: string;
  defaultLayout?: DesktopLayout;
  referenceCount?: number;
  headerSlot?: ReactNode;
  referencePane: ReactNode;
  answerPane: ReactNode;
}) {
  const tx = useTx();
  const {
    deepFocus,
    setDeepFocus,
    expandedView,
    setExpandedView,
    openSearch,
  } = useTheme();

  const [layout, setLayout] = useState<DesktopLayout>(defaultLayout);
  const [mobilePane, setMobilePane] = useState<MobilePane>('write');
  const [splitPct, setSplitPct] = useState<number>(DEFAULT_SPLIT);
  const [announcement, setAnnouncement] = useState('');

  // Optional personal Focus Timer (5 / 15 / 25 min — never locks or submits work)
  const [timerDialogOpen, setTimerDialogOpen] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState<number | null>(null);
  const [timerRunning, setTimerRunning] = useState(false);

  const gridRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);
  const deepFocusBtnRef = useRef<HTMLButtonElement>(null);
  const timerDialogRef = useRef<HTMLDialogElement>(null);

  // Restore saved split ratio
  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem(SPLIT_STORAGE_KEY));
      if (Number.isFinite(saved) && saved >= MIN_SPLIT && saved <= MAX_SPLIT) {
        setSplitPct(clampSplit(saved));
      }
    } catch {
      /* ignore */
    }
  }, []);

  // Ensure leaving the activity resets Deep Focus and Expanded View
  useEffect(() => {
    return () => {
      setDeepFocus(false);
      setExpandedView(false);
    };
  }, [setDeepFocus, setExpandedView]);

  // Sync timer native <dialog>
  useEffect(() => {
    const dlg = timerDialogRef.current;
    if (!dlg) return;
    if (timerDialogOpen && !dlg.open) dlg.showModal();
    else if (!timerDialogOpen && dlg.open) dlg.close();
  }, [timerDialogOpen]);

  // Tick timer once per second while running
  useEffect(() => {
    if (!timerRunning || timerSeconds === null) return;
    if (timerSeconds <= 0) {
      setTimerRunning(false);
      setAnnouncement(tx('Focus timer finished.'));
      return;
    }
    const id = setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev === null || prev <= 1) return 0;
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning, timerSeconds, tx]);

  const persistSplit = useCallback((next: number) => {
    const clamped = clampSplit(next);
    setSplitPct(clamped);
    try {
      localStorage.setItem(SPLIT_STORAGE_KEY, String(clamped));
    } catch {
      /* ignore */
    }
  }, []);

  const enterDeepFocus = useCallback(() => {
    setDeepFocus(true);
    setAnnouncement(tx('Deep Focus on. Navigation is hidden. Press Escape to exit.'));
  }, [setDeepFocus, tx]);

  const exitDeepFocus = useCallback(() => {
    setDeepFocus(false);
    setAnnouncement(tx('Deep Focus off.'));
    requestAnimationFrame(() => {
      deepFocusBtnRef.current?.focus();
    });
  }, [setDeepFocus, tx]);

  // V3.1 two-stage Escape: if a dialog (e.g. tools-only palette or timer) is open,
  // first Escape closes the dialog and keeps Deep Focus active; second Escape exits Deep Focus.
  useEffect(() => {
    if (!deepFocus) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      if (document.querySelector('dialog[open]')) return;
      if (e.target instanceof Element && e.target.closest('dialog')) return;
      e.preventDefault();
      exitDeepFocus();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [deepFocus, exitDeepFocus]);

  // Pointer resize on vertical splitter
  const onSplitterPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    draggingRef.current = true;
    const target = e.currentTarget;
    target.setPointerCapture?.(e.pointerId);

    const onMove = (ev: PointerEvent) => {
      if (!draggingRef.current || !gridRef.current) return;
      const rect = gridRef.current.getBoundingClientRect();
      if (rect.width <= 0) return;
      const pct = ((ev.clientX - rect.left) / rect.width) * 100;
      persistSplit(pct);
    };
    const onUp = () => {
      draggingRef.current = false;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const onSplitterKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      persistSplit(splitPct - 2);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      persistSplit(splitPct + 2);
    } else if (e.key === 'Home') {
      e.preventDefault();
      persistSplit(MIN_SPLIT);
    } else if (e.key === 'End') {
      e.preventDefault();
      persistSplit(MAX_SPLIT);
    }
  };

  const startPreset = (minutes: number) => {
    setTimerSeconds(minutes * 60);
    setTimerRunning(true);
    setTimerDialogOpen(false);
  };

  const wide = deepFocus || expandedView || layout === 'split';

  return (
    <div className="flex-1 bg-[var(--wq-canvas)] pb-24">
      {/* Screen reader live region for Deep Focus & timer state */}
      <div aria-live="polite" className="sr-only">
        {announcement}
      </div>

      <div
        className={cn(
          'mx-auto space-y-5 px-4 sm:px-6 lg:px-8 transition-[max-width]',
          deepFocus ? 'pt-4 max-w-[1800px]' : wide ? 'pt-6 max-w-[1680px]' : 'pt-6 max-w-5xl',
        )}
      >
        {/* Full Activity Header (hidden in Deep Focus) */}
        {!deepFocus && headerSlot}

        {/* Workbench Control Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-[var(--wq-border)] bg-[var(--wq-card)] px-3 py-2">
          {/* Left: Layout switcher (Desktop >860px) + Pane tabs (Mobile ≤860px) */}
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            {deepFocus && (
              <span className="wq-serif mr-1 max-w-[240px] truncate text-sm font-semibold text-[var(--wq-text)] sm:max-w-[340px]">
                {activityTitle}
              </span>
            )}

            {/* Desktop layout group (>860px) */}
            <div
              role="group"
              aria-label={tx('Workbench layout')}
              className="hidden min-[861px]:inline-flex items-center rounded-xl border border-[var(--wq-border)] bg-[var(--wq-card-surface)] p-0.5"
            >
              {(
                [
                  { id: 'ref' as const, label: tx('Reference only'), icon: BookOpen },
                  { id: 'split' as const, label: tx('Split'), icon: Columns2 },
                  { id: 'write' as const, label: tx('Writing only'), icon: PenLine },
                ] as const
              ).map((opt) => {
                const Icon = opt.icon;
                const active = layout === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setLayout(opt.id)}
                    aria-pressed={active}
                    className={cn(
                      'inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--wq-accent)]',
                      active
                        ? 'bg-[var(--wq-accent)] text-white'
                        : 'text-[var(--wq-text-muted)] hover:text-[var(--wq-text)]',
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Mobile pane tabs (≤860px) — keeps both panes mounted */}
            <div
              role="group"
              aria-label={tx('Workbench view')}
              className="inline-flex min-[861px]:hidden items-center rounded-xl border border-[var(--wq-border)] bg-[var(--wq-card-surface)] p-0.5"
            >
              <button
                type="button"
                onClick={() => setMobilePane('ref')}
                aria-pressed={mobilePane === 'ref'}
                className={cn(
                  'inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold transition-colors',
                  mobilePane === 'ref'
                    ? 'bg-[var(--wq-accent)] text-white'
                    : 'text-[var(--wq-text-muted)] hover:text-[var(--wq-text)]',
                )}
              >
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{tx('Reference')}</span>
                {referenceCount > 0 && (
                  <span
                    className={cn(
                      'wq-mono rounded px-1 py-0.5 text-[10px]',
                      mobilePane === 'ref'
                        ? 'bg-white/20 text-white'
                        : 'bg-[var(--wq-canvas-alt)] text-[var(--wq-text-muted)]',
                    )}
                  >
                    {referenceCount}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setMobilePane('write')}
                aria-pressed={mobilePane === 'write'}
                className={cn(
                  'inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold transition-colors',
                  mobilePane === 'write'
                    ? 'bg-[var(--wq-accent)] text-white'
                    : 'text-[var(--wq-text-muted)] hover:text-[var(--wq-text)]',
                )}
              >
                <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{tx('Answer')}</span>
              </button>
            </div>
          </div>

          {/* Right: Deep Focus hint + Tools (in focus) + Timer + Expand + Single Deep Focus / Exit focus control */}
          <div className="flex flex-wrap items-center gap-1.5">
            {deepFocus && (
              <>
                <span className="hidden md:inline px-2 text-xs text-[var(--wq-text-muted)]">
                  {tx('Esc exits · Exit focus to submit')}
                </span>
                <button
                  type="button"
                  onClick={() => openSearch(true)}
                  aria-haspopup="dialog"
                  aria-keyshortcuts="Control+K Meta+K"
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--wq-border-hover)] bg-[var(--wq-card-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--wq-text)] hover:bg-[var(--wq-accent-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--wq-accent)]"
                >
                  <Wrench className="h-3.5 w-3.5 text-[var(--wq-accent-ink)]" aria-hidden="true" />
                  <span>{tx('Tools')}</span>
                </button>
              </>
            )}

            {/* Personal Focus Timer */}
            <button
              type="button"
              onClick={() => setTimerDialogOpen(true)}
              aria-haspopup="dialog"
              className={cn(
                'inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--wq-accent)]',
                timerSeconds !== null
                  ? 'border-[var(--wq-accent)] bg-[var(--wq-accent-soft)] text-[var(--wq-accent-ink)]'
                  : 'border-[var(--wq-border-hover)] bg-[var(--wq-card-surface)] text-[var(--wq-text)] hover:bg-[var(--wq-accent-soft)]',
              )}
            >
              <Timer className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className={cn(timerSeconds !== null && 'wq-mono tabular-nums')}>
                {timerSeconds !== null ? formatTimer(timerSeconds) : tx('Timer')}
              </span>
            </button>

            {/* Expand (desktop rail hide without hiding header/submit) */}
            {!deepFocus && (
              <button
                type="button"
                onClick={() => setExpandedView(!expandedView)}
                aria-pressed={expandedView}
                className="hidden lg:inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--wq-border-hover)] bg-[var(--wq-card-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--wq-text)] hover:bg-[var(--wq-accent-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--wq-accent)]"
              >
                {expandedView ? (
                  <Shrink className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Expand className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{tx('Expand')}</span>
              </button>
            )}

            {/* Single Deep Focus / Exit focus button (V3.1 Section 4) */}
            <button
              ref={deepFocusBtnRef}
              type="button"
              onClick={deepFocus ? exitDeepFocus : enterDeepFocus}
              aria-pressed={deepFocus}
              className={cn(
                'inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--wq-accent)]',
                deepFocus
                  ? 'bg-[var(--wq-accent)] text-white hover:bg-[var(--wq-accent-hover)]'
                  : 'border border-[var(--wq-border-hover)] bg-[var(--wq-card-surface)] text-[var(--wq-text)] hover:bg-[var(--wq-accent-soft)]',
              )}
            >
              {deepFocus ? (
                <>
                  <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{tx('Exit focus')}</span>
                </>
              ) : (
                <>
                  <Focus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{tx('Deep Focus')}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Mobile Deep Focus hint line */}
        {deepFocus && (
          <p className="md:hidden text-center text-xs text-[var(--wq-text-muted)]">
            {tx('Esc exits · Exit focus to submit')}
          </p>
        )}

        {/* Resizable Split Grid (both panes stay mounted across view switches!) */}
        <div
          ref={gridRef}
          style={{ ['--wq-split-left' as string]: `${splitPct}%` }}
          className={cn(
            'grid items-start gap-4 min-[861px]:gap-0',
            layout === 'split'
              ? 'min-[861px]:grid-cols-[minmax(0,var(--wq-split-left))_16px_minmax(0,1fr)]'
              : 'min-[861px]:grid-cols-1',
          )}
        >
          {/* Reference Pane Wrapper */}
          <div
            className={cn(
              'min-w-0',
              mobilePane === 'ref' ? 'block' : 'max-[860px]:hidden',
              layout === 'write' ? 'min-[861px]:hidden' : 'min-[861px]:block',
            )}
          >
            {referencePane}
          </div>

          {/* Accessible Vertical Resizer (visible only in desktop Split mode) */}
          {layout === 'split' && (
            <div
              role="separator"
              tabIndex={0}
              aria-orientation="vertical"
              aria-label={tx('Resize reference and answer panes')}
              aria-valuemin={MIN_SPLIT}
              aria-valuemax={MAX_SPLIT}
              aria-valuenow={splitPct}
              onPointerDown={onSplitterPointerDown}
              onKeyDown={onSplitterKeyDown}
              className="group hidden min-[861px]:flex h-full min-h-[240px] cursor-col-resize items-center justify-center select-none touch-none focus-visible:outline-none"
            >
              <span
                aria-hidden="true"
                className="h-16 w-1.5 rounded-full bg-[var(--wq-border-hover)] transition-colors group-hover:bg-[var(--wq-accent)] group-focus-visible:bg-[var(--wq-accent)]"
              />
            </div>
          )}

          {/* Answer / Writing Pane Wrapper */}
          <div
            className={cn(
              'min-w-0',
              mobilePane === 'write' ? 'block' : 'max-[860px]:hidden',
              layout === 'ref' ? 'min-[861px]:hidden' : 'min-[861px]:block',
            )}
          >
            {answerPane}
          </div>
        </div>
      </div>

      {/* Optional Personal Focus Timer Dialog */}
      <dialog
        ref={timerDialogRef}
        onClose={() => setTimerDialogOpen(false)}
        onClick={(e) => {
          if (e.target === timerDialogRef.current) setTimerDialogOpen(false);
        }}
        aria-labelledby="wq-focus-timer-title"
        className="wq-dialog m-auto w-[min(380px,92vw)] rounded-2xl border border-[var(--wq-border-hover)] bg-[var(--wq-card)] p-5 text-[var(--wq-text)] shadow-2xl"
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 id="wq-focus-timer-title" className="wq-serif text-lg font-semibold">
            {tx('Focus timer')}
          </h2>
          <button
            type="button"
            onClick={() => setTimerDialogOpen(false)}
            aria-label={tx('Close')}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[var(--wq-text-muted)] hover:bg-[var(--wq-accent-soft)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p className="text-xs text-[var(--wq-text-muted)]">
          {tx('Optional personal pace timer. It never locks or submits your work.')}
        </p>

        {timerSeconds !== null && (
          <div className="mt-4 flex items-center justify-between rounded-xl border border-[var(--wq-border)] bg-[var(--wq-card-surface)] px-4 py-3">
            <span className="wq-mono text-2xl font-semibold tabular-nums text-[var(--wq-text)]">
              {formatTimer(timerSeconds)}
            </span>
            <div className="flex items-center gap-1.5">
              {timerSeconds > 0 && (
                <button
                  type="button"
                  onClick={() => setTimerRunning((r) => !r)}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[var(--wq-accent)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--wq-accent-hover)]"
                >
                  {timerRunning ? (
                    <>
                      <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{tx('Pause')}</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{tx('Resume')}</span>
                    </>
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setTimerRunning(false);
                  setTimerSeconds(null);
                }}
                aria-label={tx('Clear timer')}
                title={tx('Clear timer')}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--wq-border-hover)] text-[var(--wq-text-muted)] hover:bg-[var(--wq-accent-soft)] hover:text-[var(--wq-text)]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        <div className="mt-4 grid grid-cols-3 gap-2">
          {[5, 15, 25].map((mins) => (
            <button
              key={mins}
              type="button"
              onClick={() => startPreset(mins)}
              className="min-h-[42px] rounded-xl border border-[var(--wq-border-hover)] bg-[var(--wq-card-surface)] px-3 py-2 text-xs font-semibold text-[var(--wq-text)] hover:border-[var(--wq-accent)] hover:bg-[var(--wq-accent-soft)]"
            >
              {mins} min
            </button>
          ))}
        </div>
      </dialog>
    </div>
  );
}
