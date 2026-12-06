'use client';

import type { ReactNode } from 'react';
import { useTx } from '@/lib/i18n';
import { cleanHttpUrl } from '@/lib/workspace-materials';

/** Extracts a clean display hostname without making any network request. */
export function toolHostname(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname.replace(/^www\./i, '');
  } catch {
    return '';
  }
}

/**
 * Shared external link for Lab Tools & course links (Scientific Studio V3.1).
 * Always opens in a new tab with no opener and no referrer, never appends
 * user/course identifiers, and announces the new tab to screen readers.
 */
export default function ExternalToolLink({
  href,
  title,
  className,
  onClick,
  children,
}: {
  href: string;
  title?: string;
  className?: string;
  onClick?: () => void;
  children: ReactNode;
}) {
  const tx = useTx();
  const safeHref = cleanHttpUrl(href);
  if (!safeHref) return null;

  return (
    <a
      href={safeHref}
      title={title}
      target="_blank"
      rel="noopener noreferrer"
      referrerPolicy="no-referrer"
      onClick={() => {
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('wq:flush-draft'));
        }
        onClick?.();
      }}
      className={className}
    >
      {children}
      <span className="sr-only"> ({tx('opens in a new tab')})</span>
    </a>
  );
}
