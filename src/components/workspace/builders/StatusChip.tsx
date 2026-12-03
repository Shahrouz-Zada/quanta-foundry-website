'use client';

import { Star } from 'lucide-react';
import { useTx } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import type { ProjectView } from '@/lib/builders-server';

/** Where a project page is: draft, waiting for review, changes asked, published. */
export function StatusChip({ project: p }: { project: ProjectView }) {
  const tx = useTx();
  const chip = 'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold';
  const status =
    p.status === 'submitted'
      ? { text: tx('Waiting for review'), cls: 'bg-blue-100 text-blue-900' }
      : p.status === 'changes'
        ? { text: tx('Changes asked'), cls: 'bg-amber-100 text-amber-900' }
        : p.publishedAt
          ? null
          : { text: p.id ? tx('Draft, not sent yet') : tx('Not started'), cls: 'bg-[var(--wq-canvas-alt)] text-[var(--wq-text-muted)]' };
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5" data-testid="status-chip">
      {p.publishedAt && <span className={cn(chip, 'bg-emerald-100 text-emerald-900')}>{tx('Published')}</span>}
      {p.featured && (
        <span className={cn(chip, 'bg-amber-100 text-amber-900')}>
          <Star className="h-3 w-3" aria-hidden="true" />
          {tx('Featured')}
        </span>
      )}
      {status && <span className={cn(chip, status.cls)}>{status.text}</span>}
    </span>
  );
}
