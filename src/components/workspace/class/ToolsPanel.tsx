'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ExternalLink, Plus, Wrench, X } from 'lucide-react';
import { addTool, deleteTool } from '@/app/workspace-q/classes/materials-actions';
import { useTranslation, useTx } from '@/lib/i18n';
import { useTheme } from '@/lib/theme';
import { cn } from '@/lib/utils';
import type { ToolView } from '@/lib/workspace-materials-server';
import { Button, ErrorText, fieldClass, useAction } from '@/components/workspace/files/ui';
import ExternalToolLink from '@/components/workspace/studio/ExternalToolLink';

/** Links students need all term (F5.3). On desktop in calm mode they live in the Studio sidebar; on mobile or in Edit mode they render here. */
export default function ToolsPanel({
  offeringId,
  tools,
  staff,
  editing = staff,
}: {
  offeringId: string;
  tools: ToolView[];
  staff: boolean;
  editing?: boolean;
}) {
  const { t } = useTranslation();
  const tx = useTx();
  const router = useRouter();
  const { openSearch, setLabToolsOpen } = useTheme();
  const [label, setLabel] = useState('');
  const [url, setUrl] = useState('');
  const add = useAction();
  const remove = useAction();

  // Calm mobile/tablet chip bar when not in staff Edit mode (desktop already shows Pinned Lab Tools in the left rail)
  if (!editing) {
    return (
      <section
        aria-labelledby="mobile-tools-title"
        className="rounded-xl border border-[var(--wq-border)] bg-[var(--wq-card)] p-3.5 lg:hidden"
      >
        <div className="flex items-center justify-between gap-2">
          <h2
            id="mobile-tools-title"
            className="wq-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--wq-text-muted)]"
          >
            {tx('Pinned Lab Tools')}
          </h2>
          <div className="flex items-center gap-3">
            {tools.length > 3 && (
              <button
                type="button"
                onClick={() => openSearch(true)}
                aria-haspopup="dialog"
                className="text-xs font-semibold text-[var(--wq-accent-ink)] hover:underline"
              >
                {tx('All tools')}
              </button>
            )}
            <button
              type="button"
              onClick={() => setLabToolsOpen(true)}
              aria-haspopup="dialog"
              className="text-xs font-semibold text-[var(--wq-accent-ink)] hover:underline"
            >
              {tx('Manage lab tools')}
            </button>
          </div>
        </div>
        {tools.length === 0 ? (
          <p className="mt-1.5 text-xs text-[var(--wq-text-muted)]">{tx('No pinned tools yet.')}</p>
        ) : (
          <div className="mt-2 flex flex-wrap gap-2">
            {tools.map((tool) => (
              <ExternalToolLink
                key={tool.id}
                href={tool.url}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[var(--wq-border-hover)] bg-[var(--wq-card-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--wq-text)] transition hover:bg-[var(--wq-accent-soft)] hover:text-[var(--wq-accent-ink)]"
              >
                <Wrench className="h-3.5 w-3.5 text-[var(--wq-accent-ink)]" aria-hidden="true" />
                <span>{tool.label}</span>
                <ExternalLink className="h-3 w-3 text-[var(--wq-text-muted)]" aria-hidden="true" />
              </ExternalToolLink>
            ))}
          </div>
        )}
      </section>
    );
  }

  return (
    <section aria-labelledby="tools-title" className="rounded-2xl border border-[var(--wq-border)] bg-[var(--wq-card)] p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 id="tools-title" className="wq-mono text-xs font-semibold uppercase tracking-wider text-[var(--wq-text-muted)]">
          {t('class.tools')}
        </h2>
        <button
          type="button"
          onClick={() => setLabToolsOpen(true)}
          aria-haspopup="dialog"
          className="text-xs font-semibold text-[var(--wq-accent-ink)] hover:underline"
        >
          {tx('Manage lab tools')}
        </button>
      </div>
      {tools.length === 0 ? (
        <p className="text-sm text-[var(--wq-text-muted)]">{t('class.noTools')}</p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {tools.map((tool) => (
            <li key={tool.id} className="flex items-center">
              <ExternalToolLink
                href={tool.url}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--wq-border)] px-3 py-1.5 text-sm font-medium text-[var(--wq-text)] hover:border-[var(--wq-accent)]"
              >
                <ExternalLink className="h-3.5 w-3.5 text-[var(--wq-accent-ink)]" aria-hidden="true" />
                {tool.label}
              </ExternalToolLink>
              {staff && (
                <button
                  type="button"
                  aria-label={tx('Remove {name}', { name: tool.label })}
                  onClick={() => remove.run(() => deleteTool({ toolId: tool.id }), () => router.refresh())}
                  className="ml-0.5 rounded p-1 text-[var(--wq-text-subtle)] hover:text-red-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {staff && (
        <form
          className="mt-3 flex flex-col gap-2 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault();
            add.run(
              () => addTool({ offeringId, label, url }),
              () => {
                setLabel('');
                setUrl('');
                router.refresh();
              },
            );
          }}
        >
          <input
            className={cn(fieldClass, 'sm:w-44')}
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder={tx('Name, e.g. Google Colab')}
            aria-label={tx('Tool name')}
            maxLength={40}
          />
          <input
            className={cn(fieldClass, 'min-w-0 flex-1')}
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://…"
            aria-label={tx('Tool address')}
            maxLength={2000}
          />
          <Button type="submit" pending={add.pending} disabled={!label.trim() || !url.trim()}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            {tx('Add tool')}
          </Button>
        </form>
      )}
      <ErrorText>{add.error || remove.error}</ErrorText>
    </section>
  );
}
