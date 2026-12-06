'use client';

import { useTx } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { SafeMarkdown } from '@/components/workspace/notebook/SafeMarkdown';

/**
 * Shared scientific prose renderer for instructions, answers, feedback, and
 * discussions. Renders safe Markdown, code blocks, and KaTeX MathML formulas
 * while respecting the user's Studio reading font, size, and line spacing.
 */
export default function ScientificText({
  source,
  className,
}: {
  source: string;
  className?: string;
}) {
  const tx = useTx();
  return (
    <SafeMarkdown
      source={source}
      imageLabel={tx('External image')}
      className={cn(
        'wq-prose max-w-[72ch] text-[var(--wq-text)] [&>*:first-child]:mt-0 [&>*:last-child]:mb-0',
        className,
      )}
    />
  );
}
