'use client';

import { useRef, useState } from 'react';
import { Paperclip, Upload, X } from 'lucide-react';
import { useTranslation } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import type { AttachedFile } from '@/lib/workspace-activities';
import type { AttachableFile } from '@/lib/workspace-activities-server';
import NotebookPreviewLink from '@/components/workspace/notebook/NotebookPreviewLink';
import { Button, fieldClass } from '@/components/workspace/files/ui';

/**
 * Files attached to a file activity, or to one file field of a form: the list,
 * and (while editable) "attach from Files" and "upload a new file".
 */
export default function AttachBox({
  offeringId,
  files,
  attachedVersionIds,
  attachable,
  editable,
  team,
  max,
  missing,
  label,
  onAttach,
  onUpload,
  onDetach,
}: {
  offeringId: string;
  /** Files attached here */
  files: AttachedFile[];
  /** Every version attached anywhere in this answer (can't be picked twice) */
  attachedVersionIds: Set<string>;
  attachable: AttachableFile[];
  editable: boolean;
  team: boolean;
  max: number;
  /** "Attach at least one file" after a refused submit */
  missing: boolean;
  /** Names the box for screen readers (the field's label in a form) */
  label?: string;
  onAttach: (fileId: string) => Promise<void>;
  onUpload: (file: File, progress: (text: string | null) => void) => Promise<void>;
  onDetach: (versionId: string) => Promise<void>;
}) {
  const { t } = useTranslation();
  const [pick, setPick] = useState('');
  const [upload, setUpload] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const attachText = team ? t('activity.attachTeam') : t('activity.attach');
  const full = files.length >= max;

  return (
    <div className="space-y-3" data-testid="attach-box">
      <ul className="space-y-1.5">
        {files.length === 0 && <li className="text-sm text-[var(--wq-text-muted)]">{t('activity.noFiles')}</li>}
        {files.map((f) => (
          <li key={f.versionId} className="flex items-center justify-between gap-2 rounded-lg bg-[var(--wq-canvas-alt)] px-3 py-2 text-sm">
            <a
              href={`/api/workspace-q/files/${f.fileId}/download?version=${f.versionId}`}
              className="flex min-w-0 items-center gap-2 font-medium text-[var(--wq-accent)] hover:underline"
            >
              <Paperclip className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{f.fileName}</span>
            </a>
            <NotebookPreviewLink offeringId={offeringId} fileId={f.fileId} versionId={f.versionId} fileName={f.fileName} plain />
            {editable && (
              <button
                type="button"
                onClick={() => void onDetach(f.versionId)}
                aria-label={`${t('activity.remove')}: ${f.fileName}`}
                className="rounded p-1 text-[var(--wq-text-subtle)] hover:text-red-600"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </li>
        ))}
      </ul>
      {missing && (
        <p role="alert" className="text-xs text-red-600">
          {t('activity.problem.file')}
        </p>
      )}
      {editable && !full && (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <select
            className={cn(fieldClass, 'sm:flex-1')}
            value={pick}
            onChange={async (e) => {
              const fileId = e.target.value;
              setPick(fileId);
              if (fileId) await onAttach(fileId);
              setPick('');
            }}
            aria-label={label ? `${label}: ${attachText}` : attachText}
          >
            <option value="">{attachText}</option>
            {attachable.length === 0 && <option disabled>{t('activity.noAttachable')}</option>}
            {attachable.map((f) => (
              <option key={f.fileId} value={f.fileId} disabled={attachedVersionIds.has(f.versionId)}>
                {f.title} ({f.fileName})
              </option>
            ))}
          </select>
          <Button onClick={() => fileInput.current?.click()} pending={upload !== null}>
            {upload === null && <Upload className="h-4 w-4" aria-hidden="true" />}
            {upload ?? t('activity.upload')}
          </Button>
          <input
            ref={fileInput}
            type="file"
            className="sr-only"
            tabIndex={-1}
            aria-label={label ? `${label}: ${t('activity.upload')}` : t('activity.upload')}
            onChange={async (e) => {
              const file = e.target.files?.[0];
              // Progress events can arrive after the upload has finished: ignore those.
              let finished = false;
              if (file) await onUpload(file, (text) => !finished && setUpload(text));
              finished = true;
              setUpload(null);
              if (fileInput.current) fileInput.current.value = '';
            }}
          />
        </div>
      )}
      {editable && (
        <p className="text-xs text-[var(--wq-text-muted)]">
          {max === 1 ? t('activity.upToOneFile') : t('activity.upToFiles', { n: max })}{' '}
          {team ? t('activity.uploadNoteTeam') : t('activity.uploadNote')}
        </p>
      )}
    </div>
  );
}
