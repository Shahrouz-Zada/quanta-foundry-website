'use client';

import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { useTx } from '@/lib/i18n';
import {
  useTheme,
  type WQDensity,
  type WQReadingFont,
  type WQSidebarStyle,
  type WQTheme,
} from '@/lib/theme';
import { Button, fieldClass } from '@/components/workspace/files/ui';

export default function StudioSettingsDialog({
  open,
  onClose,
  inClass,
}: {
  open: boolean;
  onClose: () => void;
  inClass: boolean;
}) {
  const tx = useTx();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const {
    theme,
    sidebarStyle,
    showOutline,
    maxToolsShown,
    readingSize,
    readingFont,
    lineSpacing,
    density,
    updatePrefs,
  } = useTheme();

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open && !dlg.open) {
      dlg.showModal();
    } else if (!open && dlg.open) {
      dlg.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      aria-labelledby="studio-settings-title"
      className="wq-dialog m-auto w-[min(560px,94vw)] max-h-[90dvh] rounded-2xl border border-[var(--wq-border-hover)] bg-[var(--wq-card)] p-6 text-[var(--wq-text)] shadow-2xl"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 id="studio-settings-title" className="wq-serif text-xl font-semibold text-[var(--wq-text)]">
          {tx('Display & reading settings')}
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

      <div className="space-y-4 text-sm">
        {/* Theme */}
        <label className="flex items-center justify-between gap-4 font-medium">
          <span>{tx('Theme')}</span>
          <select
            value={theme}
            onChange={(e) => updatePrefs({ theme: e.target.value as WQTheme })}
            className={`${fieldClass} w-44`}
          >
            <option value="focus-light">Focus Light</option>
            <option value="dusk">Dusk Slate</option>
            <option value="quanta-dark">Quanta Dark</option>
          </select>
        </label>

        {/* Sidebar style */}
        {inClass && (
          <>
            <div className="space-y-1">
              <label className="flex items-center justify-between gap-4 font-medium">
                <span>{tx('Sidebar')}</span>
                <select
                  value={sidebarStyle}
                  onChange={(e) => updatePrefs({ sidebarStyle: e.target.value as WQSidebarStyle })}
                  className={`${fieldClass} w-44`}
                >
                  <option value="shell">{tx('Dark shell')}</option>
                  <option value="light">{tx('Light')}</option>
                </select>
              </label>
              <p className="text-xs text-[var(--wq-text-muted)]">
                {tx('In dark themes the light sidebar follows the page tone to avoid glare.')}
              </p>
            </div>

            <label className="flex items-center justify-between gap-4 font-medium">
              <span>{tx('Pinned tools shown in the sidebar')}</span>
              <select
                value={String(maxToolsShown)}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  updatePrefs({ maxToolsShown: v === 4 || v === 6 ? v : 5 });
                }}
                className={`${fieldClass} w-44`}
              >
                <option value="4">4</option>
                <option value="5">5</option>
                <option value="6">6</option>
              </select>
            </label>

            <label className="flex min-h-[44px] cursor-pointer items-center gap-3 font-medium">
              <input
                type="checkbox"
                checked={showOutline}
                onChange={(e) => updatePrefs({ showOutline: e.target.checked })}
                className="h-5 w-5 rounded border-[var(--wq-border-hover)]"
              />
              <span>{tx('Show the session outline in the course sidebar')}</span>
            </label>
          </>
        )}

        <hr className="border-[var(--wq-border)]" />

        {/* Reading font */}
        <label className="flex items-center justify-between gap-4 font-medium">
          <span>{tx('Reading font')}</span>
          <select
            value={readingFont}
            onChange={(e) => updatePrefs({ readingFont: e.target.value as WQReadingFont })}
            className={`${fieldClass} w-44`}
          >
            <option value="sans">Sans serif</option>
            <option value="serif">Serif</option>
          </select>
        </label>

        {/* Reading size */}
        <label className="block space-y-1.5 font-medium">
          <span className="flex items-center justify-between">
            <span>{tx('Reading size')}</span>
            <output className="wq-mono text-xs text-[var(--wq-text-muted)]">{readingSize} px</output>
          </span>
          <input
            type="range"
            min={15}
            max={22}
            step={1}
            value={readingSize}
            onChange={(e) => updatePrefs({ readingSize: Number(e.target.value) })}
            className="h-9 w-full cursor-pointer"
          />
        </label>

        {/* Line spacing */}
        <label className="flex items-center justify-between gap-4 font-medium">
          <span>{tx('Line spacing')}</span>
          <select
            value={String(lineSpacing)}
            onChange={(e) => updatePrefs({ lineSpacing: Number(e.target.value) })}
            className={`${fieldClass} w-44`}
          >
            <option value="1.5">1.5</option>
            <option value="1.65">1.65</option>
            <option value="1.7">1.7</option>
            <option value="2">2.0</option>
          </select>
        </label>

        {/* Spacing density */}
        <label className="flex items-center justify-between gap-4 font-medium">
          <span>{tx('Spacing')}</span>
          <select
            value={density}
            onChange={(e) => updatePrefs({ density: e.target.value as WQDensity })}
            className={`${fieldClass} w-44`}
          >
            <option value="compact">Compact</option>
            <option value="normal">{tx('Comfortable')}</option>
            <option value="spacious">{tx('Spacious')}</option>
          </select>
        </label>

        {/* Live preview */}
        <div className="rounded-xl bg-[var(--wq-accent-soft)] p-3.5 text-[var(--wq-text)]">
          <p className="wq-prose">
            {tx('Compare two thresholds and explain your choice.')}
          </p>
        </div>

        <div className="flex justify-end pt-1">
          <Button variant="primary" onClick={onClose}>
            {tx('Done')}
          </Button>
        </div>
      </div>
    </dialog>
  );
}
