'use client';

import { Download, FileArchive } from 'lucide-react';
import { useTranslation, useTx } from '@/lib/i18n';
import { formatBytes } from '@/lib/course-files';
import { formatClassDate } from '@/lib/workspace-materials';

/** Class settings: download the whole class's work as ZIP files (staff only). */
export default function ExportCard({
  offeringId,
  sizes,
  deleteAfter,
}: {
  offeringId: string;
  /** Rough sizes in bytes */
  sizes: { activities: number; files: number };
  /** ISO date-time of the class's data deletion, or null */
  deleteAfter: string | null;
}) {
  const tx = useTx();
  const { lang } = useTranslation();
  // French units: o, Ko, Mo, Go; decimal comma.
  const bytesText = (bytes: number) =>
    lang === 'fr' ? formatBytes(bytes).replace('.', ',').replace(/\b([KMG]?)B$/, (_m, k: string) => `${k}o`) : formatBytes(bytes);
  const size = (bytes: number) => (bytes > 0 ? tx('about {size}', { size: bytesText(bytes) }) : tx('no files'));
  const button =
    'inline-flex items-center gap-2 rounded-lg border border-[var(--wq-border)] px-3 py-2 text-sm font-medium text-[var(--wq-text)] hover:border-[var(--wq-accent)]';
  return (
    <section data-testid="export-card" className="space-y-3 rounded-2xl border border-[var(--wq-border)] bg-[var(--wq-card)] p-5">
      <div className="flex items-start gap-3">
        <FileArchive className="mt-0.5 h-5 w-5 shrink-0 text-[var(--wq-accent)]" aria-hidden="true" />
        <div>
          <h2 className="font-semibold text-[var(--wq-text)]">{tx('Download the class’s work')}</h2>
          <p className="mt-1 text-sm text-[var(--wq-text-muted)]">
            {tx('ZIP files with one folder per team, or per student for individual activities: their answers, the links they gave (clickable) and the files they handed in, plus a table of who submitted and when.')}
          </p>
        </div>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <a href={`/api/workspace-q/classes/${offeringId}/export?what=activities`} className={button} data-testid="export-activities">
          <Download className="h-4 w-4" aria-hidden="true" />
          {tx('All activities')} <span className="font-normal text-[var(--wq-text-muted)]">({size(sizes.activities)})</span>
        </a>
        <a href={`/api/workspace-q/classes/${offeringId}/export?what=files`} className={button} data-testid="export-files">
          <Download className="h-4 w-4" aria-hidden="true" />
          {tx('Everything in Files')} <span className="font-normal text-[var(--wq-text-muted)]">({size(sizes.files)})</span>
        </a>
      </div>
      <p className="text-xs text-[var(--wq-text-muted)]">
        {tx('Each activity also has its own download on its Answers tab. Large downloads can take a few minutes: keep the page open.')}
        {deleteAfter && <> {tx('Download before {date}, when the class’s student data is deleted.', { date: formatClassDate(deleteAfter, lang, false) })}</>}
      </p>
    </section>
  );
}
