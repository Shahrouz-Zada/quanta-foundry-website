'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  Eye,
  EyeOff,
  Pencil,
  Pin,
  PinOff,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  addLabTool,
  hideLabTool,
  pinLabTool,
  recommendLabTool,
  removeLabTool,
  reorderLabToolPins,
  showLabTool,
  unpinLabTool,
  updateLabTool,
  type LabToolResult,
} from '@/app/workspace-q/classes/lab-tools-actions';
import { useTranslation, useTx } from '@/lib/i18n';
import {
  LAB_TOOL_KINDS,
  LAB_TOOL_NAME_MAX,
  LAB_TOOL_NOTE_MAX,
  cleanLabToolName,
  moveInList,
  normalizeLabToolUrl,
  type LabToolKind,
} from '@/lib/lab-tools';
import type { LabToolView, LabToolsData } from '@/lib/lab-tools-server';
import type { StudioOutlineSession } from '@/lib/studio-shell-server';
import { cn } from '@/lib/utils';
import { pickTitle } from '@/lib/workspace-materials';
import { Button, ErrorText, fieldClass } from '@/components/workspace/files/ui';
import ExternalToolLink, { LabToolIcon, toolHostname } from './ExternalToolLink';

export default function LabToolsDialog({
  open,
  onClose,
  offeringId,
  staff,
  labTools,
  sessions,
}: {
  open: boolean;
  onClose: () => void;
  offeringId: string;
  staff: boolean;
  labTools: LabToolsData;
  sessions: StudioOutlineSession[];
}) {
  const { t, lang } = useTranslation();
  const tx = useTx();
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [orderedPinnedIds, setOrderedPinnedIds] = useState<string[]>(labTools.pinnedIds);
  const [liveNotice, setLiveNotice] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Inline confirmation & editing states
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editUrl, setEditUrl] = useState('');
  const [editKind, setEditKind] = useState<LabToolKind>('TOOL');
  const [editNote, setEditNote] = useState('');
  const [editSessionId, setEditSessionId] = useState('');
  const [editSuggestPin, setEditSuggestPin] = useState(false);
  const [editFieldInvalid, setEditFieldInvalid] = useState<'name' | 'url' | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const [editSaving, setEditSaving] = useState(false);

  // Add / Recommend form states
  const [addMode, setAddMode] = useState<'PERSONAL' | 'COURSE'>(() =>
    staff && !labTools.enabled ? 'COURSE' : staff ? 'COURSE' : 'PERSONAL',
  );
  const [newName, setNewName] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newKind, setNewKind] = useState<LabToolKind>('TOOL');
  const [newNote, setNewNote] = useState('');
  const [newSessionId, setNewSessionId] = useState('');
  const [newSuggestPin, setNewSuggestPin] = useState(true);
  const [newPinNow, setNewPinNow] = useState(true);
  const [newFieldInvalid, setNewFieldInvalid] = useState<'name' | 'url' | null>(null);
  const [newError, setNewError] = useState<string | null>(null);
  const [newSaving, setNewSaving] = useState(false);

  const moveBtnRefs = useRef(new Map<string, HTMLButtonElement | null>());
  const editBtnRefs = useRef(new Map<string, HTMLButtonElement | null>());

  useEffect(() => {
    setOrderedPinnedIds(labTools.pinnedIds);
  }, [labTools.pinnedIds]);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open && !dlg.open) {
      setActionError(null);
      setNewError(null);
      setConfirmRemoveId(null);
      dlg.showModal();
    } else if (!open && dlg.open) {
      dlg.close();
    }
  }, [open]);

  const byId = new Map(labTools.tools.map((tool) => [tool.id, tool]));
  const pinnedTools = orderedPinnedIds
    .map((id) => byId.get(id))
    .filter((tool): tool is LabToolView => Boolean(tool));
  const pinnedSet = new Set(orderedPinnedIds);

  const courseTools = labTools.tools.filter((tool) => tool.scope === 'COURSE');
  const personalTools = labTools.tools.filter((tool) => tool.scope === 'PERSONAL');

  const kindLabel = (k: LabToolKind) => {
    switch (k) {
      case 'NOTEBOOK':
        return tx('Notebook');
      case 'REPOSITORY':
        return tx('Repository');
      case 'DATASET':
        return tx('Dataset');
      case 'LINK':
        return tx('Link');
      default:
        return tx('Tool');
    }
  };

  const scopeLabel = (s: LabToolView['scope']) => {
    if (s === 'COURSE') return tx('Recommended');
    if (s === 'PROJECT') return tx('Project');
    return tx('Mine');
  };

  async function runSimple(id: string, fn: () => Promise<LabToolResult>, announcement?: string) {
    setBusyId(id);
    setActionError(null);
    const res = await fn();
    setBusyId(null);
    if (!res.ok) {
      setActionError(res.error);
      return;
    }
    if (announcement) setLiveNotice(announcement);
    router.refresh();
  }

  async function handleMovePin(tool: LabToolView, delta: -1 | 1) {
    const next = moveInList(orderedPinnedIds, tool.id, delta);
    if (next === orderedPinnedIds) return;
    const newIndex = next.indexOf(tool.id);
    setOrderedPinnedIds(next);
    setActionError(null);
    setLiveNotice(
      tx('{name} moved to position {pos} of {total}.', {
        name: tool.name,
        pos: newIndex + 1,
        total: next.length,
      }),
    );

    // Keep keyboard focus on the button just activated (or its twin if it reached the end)
    const dirKey = delta === -1 ? 'up' : 'down';
    const fallbackKey = delta === -1 ? 'down' : 'up';
    const atBoundary =
      (delta === -1 && newIndex === 0) || (delta === 1 && newIndex === next.length - 1);
    requestAnimationFrame(() => {
      const target = moveBtnRefs.current.get(`${tool.id}:${atBoundary ? fallbackKey : dirKey}`);
      target?.focus();
    });

    const res = await reorderLabToolPins({ offeringId, toolIds: next });
    if (!res.ok) {
      setOrderedPinnedIds(labTools.pinnedIds);
      setActionError(res.error);
      return;
    }
    router.refresh();
  }

  function startEdit(tool: LabToolView) {
    setEditingId(tool.id);
    setEditName(tool.name);
    setEditUrl(tool.url);
    setEditKind(tool.kind);
    setEditNote(tool.note ?? '');
    setEditSessionId(tool.sessionId ?? '');
    setEditSuggestPin(tool.suggestPin);
    setEditFieldInvalid(null);
    setEditError(null);
  }

  async function submitEdit(e: FormEvent, tool: LabToolView) {
    e.preventDefault();
    setEditFieldInvalid(null);
    setEditError(null);

    const nameCheck = cleanLabToolName(editName);
    if (!nameCheck.ok) {
      setEditFieldInvalid('name');
      setEditError(tx('Please enter a name (up to 40 characters).'));
      return;
    }
    const urlCheck = normalizeLabToolUrl(editUrl);
    if (!urlCheck.ok) {
      setEditFieldInvalid('url');
      setEditError(tx('Enter a secure https:// web address without a username or password.'));
      return;
    }

    setEditSaving(true);
    const res = await updateLabTool({
      offeringId,
      toolId: tool.id,
      name: nameCheck.name,
      url: urlCheck.url,
      kind: editKind,
      ...(tool.scope === 'COURSE'
        ? {
            note: editNote,
            sessionId: editSessionId || null,
            suggestPin: editSuggestPin,
          }
        : {}),
    });
    setEditSaving(false);

    if (!res.ok) {
      setEditError(res.error);
      return;
    }

    const savedId = tool.id;
    setEditingId(null);
    setLiveNotice(tx('{name} saved.', { name: nameCheck.name }));
    router.refresh();
    requestAnimationFrame(() => {
      editBtnRefs.current.get(savedId)?.focus();
    });
  }

  async function submitAdd(e: FormEvent) {
    e.preventDefault();
    setNewFieldInvalid(null);
    setNewError(null);

    const nameCheck = cleanLabToolName(newName);
    if (!nameCheck.ok) {
      setNewFieldInvalid('name');
      setNewError(tx('Please enter a name (up to 40 characters).'));
      return;
    }
    const urlCheck = normalizeLabToolUrl(newUrl);
    if (!urlCheck.ok) {
      setNewFieldInvalid('url');
      setNewError(tx('Enter a secure https:// web address without a username or password.'));
      return;
    }

    setNewSaving(true);
    const res =
      staff && addMode === 'COURSE'
        ? await recommendLabTool({
            offeringId,
            name: nameCheck.name,
            url: urlCheck.url,
            kind: newKind,
            note: newNote || null,
            sessionId: newSessionId || null,
            suggestPin: newSuggestPin,
          })
        : await addLabTool({
            offeringId,
            name: nameCheck.name,
            url: urlCheck.url,
            kind: newKind,
            pin: newPinNow,
          });
    setNewSaving(false);

    if (!res.ok) {
      setNewError(res.error);
      return;
    }

    setNewName('');
    setNewUrl('');
    setNewNote('');
    setNewSessionId('');
    setLiveNotice(tx('{name} added.', { name: nameCheck.name }));
    router.refresh();
  }

  const renderToolCard = (tool: LabToolView) => {
    const isPinned = pinnedSet.has(tool.id);
    const domain = toolHostname(tool.url);
    const isEditing = editingId === tool.id;
    const isConfirming = confirmRemoveId === tool.id;

    if (isEditing) {
      return (
        <li
          key={tool.id}
          className="rounded-xl border border-[var(--wq-accent)] bg-[var(--wq-card-surface)] p-3.5"
        >
          <form onSubmit={(e) => void submitEdit(e, tool)} className="space-y-3">
            <div className="grid gap-2.5 sm:grid-cols-2">
              <label className="block text-xs font-medium">
                <span>{tx('Tool name')}</span>
                <input
                  value={editName}
                  onChange={(e) => {
                    setEditName(e.target.value);
                    if (editFieldInvalid === 'name') setEditFieldInvalid(null);
                  }}
                  maxLength={LAB_TOOL_NAME_MAX}
                  aria-invalid={editFieldInvalid === 'name'}
                  className={cn(fieldClass, 'mt-1 w-full')}
                />
              </label>
              <label className="block text-xs font-medium">
                <span>{tx('Type')}</span>
                <select
                  value={editKind}
                  onChange={(e) => setEditKind(e.target.value as LabToolKind)}
                  className={cn(fieldClass, 'mt-1 w-full')}
                >
                  {LAB_TOOL_KINDS.map((k) => (
                    <option key={k} value={k}>
                      {kindLabel(k)}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="block text-xs font-medium">
              <span>{tx('Web address (https://)')}</span>
              <input
                value={editUrl}
                onChange={(e) => {
                  setEditUrl(e.target.value);
                  if (editFieldInvalid === 'url') setEditFieldInvalid(null);
                }}
                aria-invalid={editFieldInvalid === 'url'}
                placeholder="https://…"
                className={cn(fieldClass, 'mt-1 w-full')}
              />
            </label>

            {tool.scope === 'COURSE' && staff && (
              <>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <label className="block text-xs font-medium">
                    <span>{tx('Where in the course')}</span>
                    <select
                      value={editSessionId}
                      onChange={(e) => setEditSessionId(e.target.value)}
                      className={cn(fieldClass, 'mt-1 w-full')}
                    >
                      <option value="">{t('class.general')}</option>
                      {sessions.map((s) => (
                        <option key={s.id} value={s.id}>
                          {t('class.session', { n: s.number })} · {pickTitle(s, lang)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-xs font-medium">
                    <span>{tx('Short note (optional)')}</span>
                    <input
                      value={editNote}
                      onChange={(e) => setEditNote(e.target.value)}
                      maxLength={LAB_TOOL_NOTE_MAX}
                      className={cn(fieldClass, 'mt-1 w-full')}
                    />
                  </label>
                </div>
                <label className="flex min-h-[36px] cursor-pointer items-center gap-2 text-xs font-medium">
                  <input
                    type="checkbox"
                    checked={editSuggestPin}
                    onChange={(e) => setEditSuggestPin(e.target.checked)}
                    className="h-4 w-4 rounded"
                  />
                  <span>{tx('Suggest pinning for students')}</span>
                </label>
              </>
            )}

            <ErrorText>{editError}</ErrorText>

            <div className="flex flex-wrap items-center gap-2">
              <Button type="submit" size="sm" variant="primary" pending={editSaving}>
                {tx('Save')}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  setEditingId(null);
                  requestAnimationFrame(() => editBtnRefs.current.get(tool.id)?.focus());
                }}
              >
                {tx('Cancel')}
              </Button>
            </div>
          </form>
        </li>
      );
    }

    return (
      <li
        key={tool.id}
        className="rounded-xl border border-[var(--wq-border)] bg-[var(--wq-card-surface)] px-3.5 py-2.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <ExternalToolLink
            href={tool.url}
            className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg py-1 text-left text-[var(--wq-text)] hover:text-[var(--wq-accent-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--wq-accent)]"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--wq-accent-soft)] text-[var(--wq-accent-ink)]">
              <LabToolIcon kind={tool.kind} className="h-4 w-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-1.5">
                <span className="truncate text-sm font-semibold">{tool.name}</span>
                {tool.sessionNumber !== null && (
                  <span className="wq-mono rounded bg-[var(--wq-accent-soft)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--wq-accent-ink)]">
                    S{String(tool.sessionNumber).padStart(2, '0')}
                  </span>
                )}
              </span>
              <span className="block truncate text-xs text-[var(--wq-text-muted)]">
                {scopeLabel(tool.scope)}
                {domain ? ` · ${domain}` : ''}
              </span>
            </span>
            <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[var(--wq-text-muted)]" aria-hidden="true" />
          </ExternalToolLink>

          <div className="flex shrink-0 items-center gap-1">
            {labTools.enabled && (
              <button
                type="button"
                disabled={busyId === tool.id}
                onClick={() =>
                  void runSimple(
                    tool.id,
                    () =>
                      isPinned
                        ? unpinLabTool({ offeringId, toolId: tool.id })
                        : pinLabTool({ offeringId, toolId: tool.id }),
                    isPinned
                      ? tx('{name} unpinned.', { name: tool.name })
                      : tx('{name} pinned.', { name: tool.name }),
                  )
                }
                aria-label={
                  isPinned
                    ? tx('Unpin {name}', { name: tool.name })
                    : tx('Pin {name}', { name: tool.name })
                }
                title={
                  isPinned
                    ? tx('Unpin {name}', { name: tool.name })
                    : tx('Pin {name}', { name: tool.name })
                }
                className={cn(
                  'inline-flex h-8 items-center gap-1 rounded-lg border px-2 text-xs font-semibold transition-colors',
                  isPinned
                    ? 'border-[var(--wq-accent)] bg-[var(--wq-accent-soft)] text-[var(--wq-accent-ink)]'
                    : 'border-[var(--wq-border-hover)] text-[var(--wq-text-muted)] hover:bg-[var(--wq-accent-soft)] hover:text-[var(--wq-text)]',
                )}
              >
                {isPinned ? (
                  <>
                    <PinOff className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">{tx('Unpin')}</span>
                  </>
                ) : (
                  <>
                    <Pin className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">{tx('Pin')}</span>
                  </>
                )}
              </button>
            )}

            {labTools.enabled && tool.scope === 'COURSE' && (
              <button
                type="button"
                disabled={busyId === tool.id}
                onClick={() =>
                  void runSimple(
                    tool.id,
                    () => hideLabTool({ offeringId, toolId: tool.id }),
                    tx('{name} hidden.', { name: tool.name }),
                  )
                }
                aria-label={tx('Hide {name}', { name: tool.name })}
                title={tx('Hide {name}', { name: tool.name })}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--wq-text-muted)] hover:bg-[var(--wq-accent-soft)] hover:text-[var(--wq-text)]"
              >
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}

            {tool.editable && (
              <>
                <button
                  ref={(el) => {
                    editBtnRefs.current.set(tool.id, el);
                  }}
                  type="button"
                  onClick={() => startEdit(tool)}
                  aria-label={tx('Edit {name}', { name: tool.name })}
                  title={tx('Edit {name}', { name: tool.name })}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--wq-text-muted)] hover:bg-[var(--wq-accent-soft)] hover:text-[var(--wq-text)]"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmRemoveId(tool.id)}
                  aria-label={tx('Remove {name}', { name: tool.name })}
                  title={tx('Remove {name}', { name: tool.name })}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--wq-text-muted)] hover:bg-red-500/10 hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </>
            )}
          </div>
        </div>

        {tool.note && (
          <p className="mt-1.5 pl-10 text-xs text-[var(--wq-text-muted)]">{tool.note}</p>
        )}

        {isConfirming && tool.editable && (
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-900">
            <span>{tx('Remove “{name}”?', { name: tool.name })}</span>
            <div className="flex items-center gap-1.5">
              <Button
                size="sm"
                variant="danger"
                pending={busyId === tool.id}
                onClick={() => {
                  setConfirmRemoveId(null);
                  void runSimple(
                    tool.id,
                    () => removeLabTool({ offeringId, toolId: tool.id }),
                    tx('{name} removed.', { name: tool.name }),
                  );
                }}
              >
                {tx('Remove')}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setConfirmRemoveId(null)}>
                {tx('Cancel')}
              </Button>
            </div>
          </div>
        )}
      </li>
    );
  };

  const canShowAddForm = staff || labTools.enabled;

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      aria-labelledby="studio-lab-tools-title"
      className="wq-dialog m-auto w-[min(640px,95vw)] max-h-[90dvh] rounded-2xl border border-[var(--wq-border-hover)] bg-[var(--wq-card)] p-5 sm:p-6 text-[var(--wq-text)] shadow-2xl"
    >
      <div aria-live="polite" className="sr-only">
        {liveNotice}
      </div>

      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 id="studio-lab-tools-title" className="wq-serif text-xl font-semibold text-[var(--wq-text)]">
          {tx('Lab tools')}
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

      <div className="max-h-[76dvh] space-y-5 overflow-y-auto pr-1 text-sm">
        {/* Privacy & external link guarantee */}
        <div className="flex items-start gap-2.5 rounded-xl border border-[var(--wq-border)] bg-[var(--wq-accent-soft)]/60 px-3.5 py-2.5 text-xs text-[var(--wq-text)]">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--wq-accent-ink)]" aria-hidden="true" />
          <p>
            {tx('Tools open in a new tab without sharing your Workspace Q page or account. Never paste private links containing passwords or access tokens.')}
          </p>
        </div>

        {actionError && <ErrorText>{actionError}</ErrorText>}

        {/* ── 1. Pinned shortcuts with keyboard Move Up / Move Down ────── */}
        {labTools.enabled && (
          <section aria-labelledby="lab-tools-pinned-head" className="space-y-2">
            <div className="flex items-center justify-between">
              <h3
                id="lab-tools-pinned-head"
                className="wq-mono text-xs font-semibold uppercase tracking-wider text-[var(--wq-accent-ink)]"
              >
                {tx('Pinned')} · {pinnedTools.length} / {labTools.maxPins}
              </h3>
            </div>

            {pinnedTools.length === 0 ? (
              <p className="rounded-xl border border-[var(--wq-border)] bg-[var(--wq-card-surface)] px-3.5 py-3 text-xs text-[var(--wq-text-muted)]">
                {tx('No pinned tools yet.')}
              </p>
            ) : (
              <ol className="space-y-1.5">
                {pinnedTools.map((tool, index) => {
                  const domain = toolHostname(tool.url);
                  return (
                    <li
                      key={tool.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[var(--wq-border)] bg-[var(--wq-card-surface)] px-3 py-2"
                    >
                      <ExternalToolLink
                        href={tool.url}
                        className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg py-0.5 text-[var(--wq-text)] hover:text-[var(--wq-accent-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--wq-accent)]"
                      >
                        <LabToolIcon kind={tool.kind} className="h-4 w-4 shrink-0 text-[var(--wq-accent-ink)]" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold">{tool.name}</span>
                          <span className="block truncate text-xs text-[var(--wq-text-muted)]">
                            {scopeLabel(tool.scope)}
                            {domain ? ` · ${domain}` : ''}
                          </span>
                        </span>
                        <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[var(--wq-text-muted)]" aria-hidden="true" />
                      </ExternalToolLink>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          ref={(el) => {
                            moveBtnRefs.current.set(`${tool.id}:up`, el);
                          }}
                          type="button"
                          disabled={index === 0}
                          onClick={() => void handleMovePin(tool, -1)}
                          aria-label={tx('Move {name} up', { name: tool.name })}
                          title={tx('Move {name} up', { name: tool.name })}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--wq-border-hover)] text-[var(--wq-text)] disabled:opacity-35 hover:bg-[var(--wq-accent-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--wq-accent)]"
                        >
                          <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          ref={(el) => {
                            moveBtnRefs.current.set(`${tool.id}:down`, el);
                          }}
                          type="button"
                          disabled={index === pinnedTools.length - 1}
                          onClick={() => void handleMovePin(tool, 1)}
                          aria-label={tx('Move {name} down', { name: tool.name })}
                          title={tx('Move {name} down', { name: tool.name })}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--wq-border-hover)] text-[var(--wq-text)] disabled:opacity-35 hover:bg-[var(--wq-accent-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--wq-accent)]"
                        >
                          <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={busyId === tool.id}
                          onClick={() =>
                            void runSimple(
                              tool.id,
                              () => unpinLabTool({ offeringId, toolId: tool.id }),
                              tx('{name} unpinned.', { name: tool.name }),
                            )
                          }
                          aria-label={tx('Unpin {name}', { name: tool.name })}
                          title={tx('Unpin {name}', { name: tool.name })}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--wq-text-muted)] hover:bg-[var(--wq-accent-soft)] hover:text-[var(--wq-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--wq-accent)]"
                        >
                          <PinOff className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>
        )}

        {/* ── 2. Course recommendations ─────────────────────────────────── */}
        <section aria-labelledby="lab-tools-course-head" className="space-y-2">
          <h3
            id="lab-tools-course-head"
            className="wq-mono text-xs font-semibold uppercase tracking-wider text-[var(--wq-accent-ink)]"
          >
            {tx('Recommended for this course')}
          </h3>
          {courseTools.length === 0 ? (
            <p className="text-xs text-[var(--wq-text-muted)]">
              {tx('No course recommendations yet.')}
            </p>
          ) : (
            <ul className="space-y-2">{courseTools.map(renderToolCard)}</ul>
          )}
        </section>

        {/* ── 3. Personal shortcuts ("Mine") ────────────────────────────── */}
        {labTools.enabled && (
          <section aria-labelledby="lab-tools-personal-head" className="space-y-2">
            <h3
              id="lab-tools-personal-head"
              className="wq-mono text-xs font-semibold uppercase tracking-wider text-[var(--wq-accent-ink)]"
            >
              {tx('My shortcuts')}
            </h3>
            {personalTools.length === 0 ? (
              <p className="text-xs text-[var(--wq-text-muted)]">
                {tx('Add your own notebooks, repositories or calculators below.')}
              </p>
            ) : (
              <ul className="space-y-2">{personalTools.map(renderToolCard)}</ul>
            )}
          </section>
        )}

        {/* ── 4. Hidden recommendations ("Show again") ──────────────────── */}
        {labTools.enabled && labTools.hidden.length > 0 && (
          <section aria-labelledby="lab-tools-hidden-head" className="space-y-2">
            <h3
              id="lab-tools-hidden-head"
              className="wq-mono text-xs font-semibold uppercase tracking-wider text-[var(--wq-text-muted)]"
            >
              {tx('Hidden recommendations')}
            </h3>
            <ul className="space-y-1.5">
              {labTools.hidden.map((tool) => (
                <li
                  key={tool.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[var(--wq-border)] bg-[var(--wq-card-surface)] px-3 py-2 text-xs"
                >
                  <span className="truncate font-medium text-[var(--wq-text-muted)]">
                    {tool.name} · {toolHostname(tool.url)}
                  </span>
                  <button
                    type="button"
                    disabled={busyId === tool.id}
                    onClick={() =>
                      void runSimple(
                        tool.id,
                        () => showLabTool({ offeringId, toolId: tool.id }),
                        tx('{name} shown again.', { name: tool.name }),
                      )
                    }
                    className="inline-flex min-h-[32px] shrink-0 items-center gap-1.5 rounded-lg border border-[var(--wq-border-hover)] px-2.5 py-1 font-semibold text-[var(--wq-text)] hover:bg-[var(--wq-accent-soft)]"
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{tx('Show again')}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* ── 5. Add or Recommend Form ──────────────────────────────────── */}
        {canShowAddForm && (
          <section
            aria-labelledby="lab-tools-add-head"
            className="rounded-2xl border border-[var(--wq-border)] bg-[var(--wq-card-surface)] p-4"
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 id="lab-tools-add-head" className="wq-serif text-base font-semibold text-[var(--wq-text)]">
                {staff ? tx('Add or recommend a tool') : tx('Add a personal shortcut')}
              </h3>

              {staff && labTools.enabled && (
                <div
                  role="group"
                  aria-label={tx('Shortcut scope')}
                  className="inline-flex rounded-lg border border-[var(--wq-border-hover)] bg-[var(--wq-card)] p-0.5 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => setAddMode('COURSE')}
                    aria-pressed={addMode === 'COURSE'}
                    className={cn(
                      'rounded-md px-2.5 py-1 font-semibold transition-colors',
                      addMode === 'COURSE'
                        ? 'bg-[var(--wq-accent)] text-white'
                        : 'text-[var(--wq-text-muted)] hover:text-[var(--wq-text)]',
                    )}
                  >
                    {tx('Recommend to class')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAddMode('PERSONAL')}
                    aria-pressed={addMode === 'PERSONAL'}
                    className={cn(
                      'rounded-md px-2.5 py-1 font-semibold transition-colors',
                      addMode === 'PERSONAL'
                        ? 'bg-[var(--wq-accent)] text-white'
                        : 'text-[var(--wq-text-muted)] hover:text-[var(--wq-text)]',
                    )}
                  >
                    {tx('Only for me')}
                  </button>
                </div>
              )}
            </div>

            <form onSubmit={(e) => void submitAdd(e)} className="space-y-3">
              <div className="grid gap-2.5 sm:grid-cols-2">
                <label className="block text-xs font-medium">
                  <span>{tx('Tool name')}</span>
                  <input
                    value={newName}
                    onChange={(e) => {
                      setNewName(e.target.value);
                      if (newFieldInvalid === 'name') setNewFieldInvalid(null);
                    }}
                    placeholder={tx('Name, e.g. Google Colab')}
                    maxLength={LAB_TOOL_NAME_MAX}
                    aria-invalid={newFieldInvalid === 'name'}
                    className={cn(fieldClass, 'mt-1 w-full')}
                  />
                </label>

                <label className="block text-xs font-medium">
                  <span>{tx('Type')}</span>
                  <select
                    value={newKind}
                    onChange={(e) => setNewKind(e.target.value as LabToolKind)}
                    className={cn(fieldClass, 'mt-1 w-full')}
                  >
                    {LAB_TOOL_KINDS.map((k) => (
                      <option key={k} value={k}>
                        {kindLabel(k)}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="block text-xs font-medium">
                <span>{tx('Web address (https://)')}</span>
                <input
                  value={newUrl}
                  onChange={(e) => {
                    setNewUrl(e.target.value);
                    if (newFieldInvalid === 'url') setNewFieldInvalid(null);
                  }}
                  placeholder="https://colab.research.google.com"
                  aria-invalid={newFieldInvalid === 'url'}
                  className={cn(fieldClass, 'mt-1 w-full')}
                />
              </label>

              {staff && addMode === 'COURSE' ? (
                <>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <label className="block text-xs font-medium">
                      <span>{tx('Where in the course')}</span>
                      <select
                        value={newSessionId}
                        onChange={(e) => setNewSessionId(e.target.value)}
                        className={cn(fieldClass, 'mt-1 w-full')}
                      >
                        <option value="">{t('class.general')}</option>
                        {sessions.map((s) => (
                          <option key={s.id} value={s.id}>
                            {t('class.session', { n: s.number })} · {pickTitle(s, lang)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block text-xs font-medium">
                      <span>{tx('Short note (optional)')}</span>
                      <input
                        value={newNote}
                        onChange={(e) => setNewNote(e.target.value)}
                        maxLength={LAB_TOOL_NOTE_MAX}
                        placeholder={tx('When or why to use it')}
                        className={cn(fieldClass, 'mt-1 w-full')}
                      />
                    </label>
                  </div>
                  <label className="flex min-h-[36px] cursor-pointer items-center gap-2 text-xs font-medium">
                    <input
                      type="checkbox"
                      checked={newSuggestPin}
                      onChange={(e) => setNewSuggestPin(e.target.checked)}
                      className="h-4 w-4 rounded"
                    />
                    <span>{tx('Suggest pinning for students')}</span>
                  </label>
                </>
              ) : (
                <label className="flex min-h-[36px] cursor-pointer items-center gap-2 text-xs font-medium">
                  <input
                    type="checkbox"
                    checked={newPinNow}
                    onChange={(e) => setNewPinNow(e.target.checked)}
                    className="h-4 w-4 rounded"
                  />
                  <span>{tx('Pin to sidebar')}</span>
                </label>
              )}

              <ErrorText>{newError}</ErrorText>

              <div className="pt-1">
                <Button type="submit" variant="primary" pending={newSaving}>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {staff && addMode === 'COURSE' ? tx('Recommend tool') : tx('Add shortcut')}
                  </span>
                </Button>
              </div>
            </form>
          </section>
        )}
      </div>
    </dialog>
  );
}
