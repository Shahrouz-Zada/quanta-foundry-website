'use client';

import type { ReactNode } from 'react';
import { Database, FileCode2, GitBranch, Link2, Wrench } from 'lucide-react';
import { useTx } from '@/lib/i18n';
import type { LabToolKind } from '@/lib/lab-tools';
import { cleanHttpUrl } from '@/lib/workspace-materials';

/** Icon derived strictly from the shortcut kind — never fetched from external sites. */
export function LabToolIcon({
  kind = 'TOOL',
  className = 'h-4 w-4 shrink-0',
}: {
  kind?: LabToolKind;
  className?: string;
}) {
  switch (kind) {
    case 'NOTEBOOK':
      return <FileCode2 className={className} aria-hidden="true" />;
    case 'REPOSITORY':
      return <GitBranch className={className} aria-hidden="true" />;
    case 'DATASET':
      return <Database className={className} aria-hidden="true" />;
    case 'LINK':
      return <Link2 className={className} aria-hidden="true" />;
    default:
      return <Wrench className={className} aria-hidden="true" />;
  }
}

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
