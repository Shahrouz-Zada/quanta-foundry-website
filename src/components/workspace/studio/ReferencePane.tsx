'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  Download,
  ExternalLink,
  FileCode2,
  FileText,
  ListChecks,
  Maximize2,
} from 'lucide-react';
import { useTranslation, useTx } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import type { RubricCriterion } from '@/lib/grading';
import type { ActivityInfo } from '@/lib/workspace-activities-server';
import { pickTitle, type MaterialKind } from '@/lib/workspace-materials';
import NotebookViewer from '@/components/workspace/notebook/NotebookViewer';
import { NotebookReadOnlyNote } from '@/components/workspace/notebook/NotebookLabels';
import ExternalToolLink, { toolHostname } from './ExternalToolLink';
import ScientificText from './ScientificText';

export interface ReferenceMaterialItem {
  id: string;
  sessionNumber: number | null;
  isActivitySession: boolean;
  titleEn: string;
  titleFr: string | null;
  kind: MaterialKind;
  mode: 'html' | 'pdf' | 'image' | 'text' | 'notebook' | 'link' | 'download';
  externalUrl: string | null;
  colabUrl: string | null;
  canDownload: boolean;
}

export interface ReferenceNotebookItem {
  fileId: string;
  versionId: string;
  title: string;
  fileName: string;
  ownerLabel: string | null;
}

export interface WorkbenchReferences {
  materials: ReferenceMaterialItem[];
  peerNotebooks: ReferenceNotebookItem[];
  rubricCriteria: RubricCriterion[];
}

export default function ReferencePane({
  offeringId,
  activity,
  references,
}: {
  offeringId: string;
  activity: ActivityInfo;
  references: WorkbenchReferences;
}) {
  const { t, lang } = useTranslation();
  const tx = useTx();
  const instructions = (lang === 'fr' && activity.instructionsFr) || activity.instructionsEn;

  const [activeTab, setActiveTab] = useState<string>('brief');

  const tabs: {
    key: string;
    label: string;
    badge?: string;
  }[] = [
    { key: 'brief', label: tx('Brief') },
    ...(references.rubricCriteria.length > 0
      ? [{ key: 'rubric', label: tx('Rubric'), badge: String(references.rubricCriteria.length) }]
      : []),
    ...references.materials.map((m) => ({
      key: `mat:${m.id}`,
      label: pickTitle(m, lang),
      badge: m.sessionNumber !== null ? `S${String(m.sessionNumber).padStart(2, '0')}` : undefined,
    })),
    ...references.peerNotebooks.map((nb) => ({
      key: `nb:${nb.fileId}`,
      label: nb.title,
      badge: 'IPYNB',
    })),
  ];

  const currentKey = tabs.some((tab) => tab.key === activeTab) ? activeTab : 'brief';
  const activeMaterial = currentKey.startsWith('mat:')
    ? references.materials.find((m) => `mat:${m.id}` === currentKey) ?? null
    : null;
  const activeNotebook = currentKey.startsWith('nb:')
    ? references.peerNotebooks.find((nb) => `nb:${nb.fileId}` === currentKey) ?? null
    : null;

  return (
    <section
      aria-label={tx('Reference sources')}
      className="flex min-w-0 flex-col rounded-2xl border border-[var(--wq-border)] bg-[var(--wq-card)] overflow-hidden"
    >
      {/* Source Selector Strip */}
      <div className="flex items-center gap-1.5 overflow-x-auto border-b border-[var(--wq-border)] bg-[var(--wq-card-surface)] px-3 py-2">
        {tabs.map((tab) => {
          const active = tab.key === currentKey;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              aria-pressed={active}
              title={tab.label}
              className={cn(
                'inline-flex min-h-[34px] max-w-[220px] shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--wq-accent)]',
                active
                  ? 'bg-[var(--wq-accent)] text-white shadow-xs'
                  : 'text-[var(--wq-text-muted)] hover:bg-[var(--wq-accent-soft)] hover:text-[var(--wq-text)]',
              )}
            >
              {tab.key === 'brief' ? (
                <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ) : tab.key === 'rubric' ? (
                <ListChecks className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ) : tab.key.startsWith('nb:') ? (
                <FileCode2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              )}
              <span className="truncate">{tab.label}</span>
              {tab.badge && (
                <span
                  className={cn(
                    'wq-mono shrink-0 rounded px-1 py-0.5 text-[10px]',
                    active
                      ? 'bg-white/20 text-white'
                      : 'bg-[var(--wq-canvas-alt)] text-[var(--wq-text-muted)]',
                  )}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Active Reference Body */}
      <div className="p-4 sm:p-5">
        {currentKey === 'brief' && (
          <div className="space-y-4">
            {instructions ? (
              <ScientificText source={instructions} />
            ) : (
              <p className="text-sm text-[var(--wq-text-muted)]">
                {tx('No separate instructions for this activity.')}
              </p>
            )}

            {(references.materials.length > 0 || references.peerNotebooks.length > 0) && (
              <div className="border-t border-[var(--wq-border)] pt-3">
                <p className="wq-mono mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--wq-text-muted)]">
                  {tx('Available sources')}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {references.materials.slice(0, 6).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setActiveTab(`mat:${m.id}`)}
                      className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border border-[var(--wq-border-hover)] bg-[var(--wq-card-surface)] px-2.5 py-1 text-xs font-medium text-[var(--wq-text)] hover:border-[var(--wq-accent)] hover:bg-[var(--wq-accent-soft)]"
                    >
                      <FileText className="h-3.5 w-3.5 shrink-0 text-[var(--wq-accent-ink)]" aria-hidden="true" />
                      <span className="max-w-[200px] truncate">{pickTitle(m, lang)}</span>
                    </button>
                  ))}
                  {references.peerNotebooks.slice(0, 4).map((nb) => (
                    <button
                      key={nb.fileId}
                      type="button"
                      onClick={() => setActiveTab(`nb:${nb.fileId}`)}
                      className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border border-[var(--wq-border-hover)] bg-[var(--wq-card-surface)] px-2.5 py-1 text-xs font-medium text-[var(--wq-text)] hover:border-[var(--wq-accent)] hover:bg-[var(--wq-accent-soft)]"
                    >
                      <FileCode2 className="h-3.5 w-3.5 shrink-0 text-[var(--wq-accent-ink)]" aria-hidden="true" />
                      <span className="max-w-[200px] truncate">{nb.title}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {currentKey === 'rubric' && (
          <div className="space-y-3">
            <h3 className="wq-serif text-base font-semibold text-[var(--wq-text)]">
              {tx('Evaluation criteria')}
            </h3>
            <ol className="space-y-3">
              {references.rubricCriteria.map((criterion) => (
                <li
                  key={criterion.id}
                  className="rounded-xl border border-[var(--wq-border)] bg-[var(--wq-card-surface)] p-3.5"
                >
                  <p className="text-sm font-semibold text-[var(--wq-text)]">{criterion.title}</p>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    {criterion.levels.map((level) => (
                      <div
                        key={level.id}
                        className="rounded-lg border border-[var(--wq-border)] bg-[var(--wq-card)] px-3 py-2 text-xs"
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="font-semibold text-[var(--wq-text)]">{level.label}</span>
                          <span className="wq-mono shrink-0 font-semibold text-[var(--wq-accent-ink)]">
                            {level.points} pt{level.points === 1 ? '' : 's'}
                          </span>
                        </div>
                        {level.description && (
                          <p className="mt-1 text-[var(--wq-text-muted)]">{level.description}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </li>
              ))}
            </ol>
          </div>
        )}

        {activeMaterial && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="wq-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--wq-accent-ink)]">
                  {t(`class.kind.${activeMaterial.kind}`)}
                </p>
                <h3 className="truncate text-sm font-semibold text-[var(--wq-text)]">
                  {pickTitle(activeMaterial, lang)}
                </h3>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {activeMaterial.colabUrl && (
                  <ExternalToolLink
                    href={activeMaterial.colabUrl}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[var(--wq-border-hover)] px-2.5 py-1 text-xs font-semibold text-[var(--wq-text)] hover:bg-[var(--wq-accent-soft)]"
                  >
                    <span>{t('class.colab')}</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </ExternalToolLink>
                )}
                {activeMaterial.mode !== 'link' && activeMaterial.mode !== 'download' && (
                  <Link
                    href={`/workspace-q/${offeringId}/materials/${activeMaterial.id}`}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[var(--wq-border-hover)] px-2.5 py-1 text-xs font-semibold text-[var(--wq-text)] hover:bg-[var(--wq-accent-soft)]"
                  >
                    <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{tx('Full page')}</span>
                  </Link>
                )}
                {activeMaterial.canDownload && (
                  <a
                    href={`/api/workspace-q/materials/${activeMaterial.id}/file?download=1`}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[var(--wq-border-hover)] px-2.5 py-1 text-xs font-semibold text-[var(--wq-text)] hover:bg-[var(--wq-accent-soft)]"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('class.download')}</span>
                  </a>
                )}
              </div>
            </div>

            {activeMaterial.mode === 'notebook' ? (
              <div className="max-h-[68vh] overflow-y-auto pr-1">
                <NotebookReadOnlyNote />
                <NotebookViewer src={`/api/workspace-q/materials/${activeMaterial.id}/file`} />
              </div>
            ) : activeMaterial.mode === 'image' ? (
              <div className="flex max-h-[68vh] items-center justify-center overflow-auto rounded-xl border border-[var(--wq-border)] bg-[var(--wq-card-surface)] p-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/api/workspace-q/materials/${activeMaterial.id}/file`}
                  alt={pickTitle(activeMaterial, lang)}
                  className="max-h-[62vh] max-w-full"
                />
              </div>
            ) : activeMaterial.mode === 'link' && activeMaterial.externalUrl ? (
              <div className="rounded-xl border border-[var(--wq-border)] bg-[var(--wq-card-surface)] p-4">
                <p className="text-xs text-[var(--wq-text-muted)]">
                  {toolHostname(activeMaterial.externalUrl)}
                </p>
                <div className="mt-3">
                  <ExternalToolLink
                    href={activeMaterial.externalUrl}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[var(--wq-accent)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--wq-accent-hover)]"
                  >
                    <span>{t('class.openLink')}</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </ExternalToolLink>
                </div>
              </div>
            ) : activeMaterial.mode === 'download' ? (
              <div className="rounded-xl border border-[var(--wq-border)] bg-[var(--wq-card-surface)] p-4 text-sm text-[var(--wq-text-muted)]">
                <p>{tx('Download this resource to inspect it locally.')}</p>
              </div>
            ) : (
              <iframe
                src={`/api/workspace-q/materials/${activeMaterial.id}/file`}
                title={pickTitle(activeMaterial, lang)}
                className="h-[62vh] min-h-[420px] w-full rounded-xl border border-[var(--wq-border)] bg-white"
                allow="fullscreen"
                allowFullScreen
                sandbox={
                  activeMaterial.mode === 'pdf'
                    ? undefined
                    : 'allow-scripts allow-popups allow-modals allow-downloads'
                }
              />
            )}
          </div>
        )}

        {activeNotebook && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="wq-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--wq-accent-ink)]">
                  {activeNotebook.ownerLabel
                    ? `${tx('Notebook')} · ${activeNotebook.ownerLabel}`
                    : tx('Notebook')}
                </p>
                <h3 className="truncate text-sm font-semibold text-[var(--wq-text)]">
                  {activeNotebook.title}
                </h3>
              </div>
              <Link
                href={`/workspace-q/${offeringId}/files/${activeNotebook.fileId}/notebook`}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[var(--wq-border-hover)] px-2.5 py-1 text-xs font-semibold text-[var(--wq-text)] hover:bg-[var(--wq-accent-soft)]"
              >
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{tx('Full page')}</span>
              </Link>
            </div>
            <div className="max-h-[68vh] overflow-y-auto pr-1">
              <NotebookReadOnlyNote />
              <NotebookViewer
                src={`/api/workspace-q/files/${activeNotebook.fileId}/download?version=${encodeURIComponent(activeNotebook.versionId)}`}
              />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
