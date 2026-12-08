'use client';

import { useState } from 'react';
import { Check, Link2, Linkedin } from 'lucide-react';
import { linkedInShareUrl } from '@/lib/builders';
import { SITE_URL } from '@/lib/constants';
import { useTx } from '@/lib/i18n';
import { cn } from '@/lib/utils';

/**
 * Direct "Share on LinkedIn" and "Copy link" controls inside Workspace Q
 * for a published Q Builders project page (/builders/[slug]).
 */
export default function WorkspaceProjectShare({
  slug,
  tone = 'studio',
}: {
  slug: string;
  tone?: 'studio' | 'dark';
}) {
  const tx = useTx();
  const [copied, setCopied] = useState(false);
  const pageUrl = `${SITE_URL}/builders/${slug}`;
  const shareHref = linkedInShareUrl(pageUrl);

  return (
    <div className="inline-flex flex-wrap items-center gap-2">
      <a
        href={shareHref}
        target="_blank"
        rel="noopener noreferrer"
        referrerPolicy="no-referrer"
        data-testid="workspace-share-linkedin"
        className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-[#0A66C2] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#004182] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A66C2]"
      >
        <Linkedin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{tx('Share on LinkedIn')}</span>
        <span className="sr-only"> ({tx('opens in a new tab')})</span>
      </a>

      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(pageUrl);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          } catch {
            window.prompt(tx('Copy link'), pageUrl);
          }
        }}
        data-testid="workspace-copy-project-link"
        className={cn(
          'inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--wq-accent)]',
          tone === 'dark'
            ? 'border-slate-700 text-slate-200 hover:border-slate-500'
            : 'border-[var(--wq-border-hover)] bg-[var(--wq-card-surface)] text-[var(--wq-text)] hover:bg-[var(--wq-accent-soft)]',
        )}
      >
        {copied ? (
          <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        ) : (
          <Link2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        )}
        <span role="status">{copied ? tx('Link copied') : tx('Copy link')}</span>
      </button>
    </div>
  );
}
