'use client';

import { useEffect, useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  BarChart3,
  CalendarCheck2,
  Check,
  CheckCircle2,
  Download,
  Eye,
  Lock,
  Moon,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Sun,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  deleteCommunityEvent,
  deleteCommunityPollResponse,
  deleteCommunityRegistration,
  saveCommunityEvent,
  setCommunityCardActive,
  setCommunityPollState,
  setCommunityPublished,
} from '@/app/community/actions';
import {
  DEFAULT_POLL_OPTIONS,
  pickBilingual,
  type CommunityEventAdminInput,
  type CommunityPollOption,
} from '@/lib/community';
import type {
  AdminCommunityDashboardData,
  AdminCommunityEventView,
} from '@/lib/community-server';
import { useTranslation, useTx } from '@/lib/i18n';
import { cn } from '@/lib/utils';

const SURFACE_STORAGE_KEY = 'qf-community-surface';

function emptyDraft(): CommunityEventAdminInput {
  return {
    slug: `gathering-${new Date().getFullYear() + 1}`,
    published: false,
    cardActive: false,
    cardEyebrowEn: 'QUANTA · COMMUNITY',
    cardEyebrowFr: 'QUANTA · COMMUNAUTÉ',
    cardTitleEn: '',
    cardTitleFr: '',
    cardSubtitleEn: '',
    cardSubtitleFr: '',
    cardTaglineEn: 'New ideas. New connections. New possibilities.',
    cardTaglineFr: 'Nouvelles idées. Nouvelles rencontres. Nouvelles perspectives.',
    cardMetaEn: 'Paris',
    cardMetaFr: 'Paris',
    cardCtaEn: 'Discover & Join',
    cardCtaFr: 'Découvrir & rejoindre',
    eventTitleEn: '',
    eventTitleFr: '',
    eventSubtitleEn: '',
    eventSubtitleFr: '',
    eventDescriptionEn: '',
    eventDescriptionFr: '',
    locationEn: 'Paris',
    locationFr: 'Paris',
    participationEn: 'Free',
    participationFr: 'Gratuit',
    confirmedDateEn: '',
    confirmedDateFr: '',
    pollOpen: true,
    pollOptions: DEFAULT_POLL_OPTIONS.map((o) => ({ ...o })),
  };
}

function eventToDraft(ev: AdminCommunityEventView): CommunityEventAdminInput {
  return {
    id: ev.id,
    slug: ev.slug,
    published: ev.published,
    cardActive: ev.cardActive,
    cardEyebrowEn: ev.cardEyebrowEn,
    cardEyebrowFr: ev.cardEyebrowFr,
    cardTitleEn: ev.cardTitleEn,
    cardTitleFr: ev.cardTitleFr,
    cardSubtitleEn: ev.cardSubtitleEn,
    cardSubtitleFr: ev.cardSubtitleFr,
    cardTaglineEn: ev.cardTaglineEn,
    cardTaglineFr: ev.cardTaglineFr,
    cardMetaEn: ev.cardMetaEn,
    cardMetaFr: ev.cardMetaFr,
    cardCtaEn: ev.cardCtaEn,
    cardCtaFr: ev.cardCtaFr,
    eventTitleEn: ev.eventTitleEn,
    eventTitleFr: ev.eventTitleFr,
    eventSubtitleEn: ev.eventSubtitleEn,
    eventSubtitleFr: ev.eventSubtitleFr,
    eventDescriptionEn: ev.eventDescriptionEn,
    eventDescriptionFr: ev.eventDescriptionFr,
    locationEn: ev.locationEn,
    locationFr: ev.locationFr,
    participationEn: ev.participationEn,
    participationFr: ev.participationFr,
    confirmedDateEn: ev.confirmedDateEn,
    confirmedDateFr: ev.confirmedDateFr,
    pollOpen: ev.pollOpen,
    pollOptions: ev.pollOptions.map((o) => ({ ...o })),
  };
}

export default function ManageCommunity({
  dashboard,
}: {
  dashboard: AdminCommunityDashboardData;
}) {
  const { lang } = useTranslation();
  const tx = useTx();
  const router = useRouter();

  const [surface, setSurface] = useState<'dark' | 'light'>('dark');
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(SURFACE_STORAGE_KEY);
      if (saved === 'dark' || saved === 'light') setSurface(saved);
    } catch {
      // ignore
    }
  }, []);

  const toggleSurface = (next: 'dark' | 'light') => {
    setSurface(next);
    try {
      window.localStorage.setItem(SURFACE_STORAGE_KEY, next);
    } catch {
      // ignore
    }
  };
  const isDark = surface === 'dark';

  const [selectedEventId, setSelectedEventId] = useState<string>(
    () => dashboard.events[0]?.id ?? '',
  );
  const selectedEvent = useMemo(
    () => dashboard.events.find((e) => e.id === selectedEventId) ?? dashboard.events[0] ?? null,
    [dashboard.events, selectedEventId],
  );

  // Quick confirmed-date & poll controls synced to selectedEvent
  const [quickConfirmedEn, setQuickConfirmedEn] = useState(
    selectedEvent?.confirmedDateEn ?? '',
  );
  const [quickConfirmedFr, setQuickConfirmedFr] = useState(
    selectedEvent?.confirmedDateFr ?? '',
  );

  useEffect(() => {
    setQuickConfirmedEn(selectedEvent?.confirmedDateEn ?? '');
    setQuickConfirmedFr(selectedEvent?.confirmedDateFr ?? '');
  }, [selectedEvent?.id, selectedEvent?.confirmedDateEn, selectedEvent?.confirmedDateFr]);

  // Full editor drawer/panel state
  const [editorOpen, setEditorOpen] = useState(false);
  const [draft, setDraft] = useState<CommunityEventAdminInput>(() =>
    selectedEvent ? eventToDraft(selectedEvent) : emptyDraft(),
  );

  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // Filters for poll responses & registrations
  const [memberQuery, setMemberQuery] = useState('');
  const [consentOnly, setConsentOnly] = useState(false);
  const [confirmDeleteEventId, setConfirmDeleteEventId] = useState<string | null>(null);

  const filteredMembers = useMemo(() => {
    const q = memberQuery.trim().toLowerCase();
    return dashboard.members.filter((m) => {
      if (consentOnly && !m.inviteConsent) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.affiliation.toLowerCase().includes(q) ||
        m.interests.some((i) => i.toLowerCase().includes(q))
      );
    });
  }, [dashboard.members, memberQuery, consentOnly]);

  const optedInCount = useMemo(
    () => dashboard.members.filter((m) => m.inviteConsent).length,
    [dashboard.members],
  );

  const leadingSlotCount = useMemo(() => {
    if (!selectedEvent) return 0;
    return Math.max(
      0,
      ...selectedEvent.tallies.filter((t) => !t.isNone).map((t) => t.count),
    );
  }, [selectedEvent]);

  const openEditSelected = () => {
    if (!selectedEvent) return;
    setDraft(eventToDraft(selectedEvent));
    setEditorOpen(true);
    setErrorBanner(null);
    setStatusBanner(null);
  };

  const openCreateNew = () => {
    setDraft(emptyDraft());
    setEditorOpen(true);
    setErrorBanner(null);
    setStatusBanner(null);
  };

  const runAction = (
    fn: () => Promise<{ ok: boolean; error?: string; eventId?: string }>,
    successMsg: string,
    after?: (res: { ok: boolean; eventId?: string }) => void,
  ) => {
    setErrorBanner(null);
    setStatusBanner(null);
    startTransition(async () => {
      const res = await fn();
      if (!res.ok) {
        setErrorBanner(res.error ?? tx('Something went wrong.'));
        return;
      }
      setStatusBanner(successMsg);
      after?.(res);
      router.refresh();
    });
  };

  const addDraftPollOption = () => {
    const nextIdx = (draft.pollOptions?.length ?? 0) + 1;
    const newOpt: CommunityPollOption = {
      id: `slot-${Date.now().toString(36)}-${nextIdx}`,
      labelEn: '',
      labelFr: '',
      isNone: false,
    };
    setDraft((prev) => ({
      ...prev,
      pollOptions: [...(prev.pollOptions ?? []), newOpt],
    }));
  };

  const updateDraftPollOption = (
    idx: number,
    patch: Partial<CommunityPollOption>,
  ) => {
    setDraft((prev) => ({
      ...prev,
      pollOptions: (prev.pollOptions ?? []).map((o, i) =>
        i === idx ? { ...o, ...patch } : o,
      ),
    }));
  };

  const removeDraftPollOption = (idx: number) => {
    setDraft((prev) => ({
      ...prev,
      pollOptions: (prev.pollOptions ?? []).filter((_, i) => i !== idx),
    }));
  };

  const cardSurface = isDark
    ? 'border-white/10 bg-[#0E1E36]/90 text-slate-100'
    : 'border-slate-200 bg-white text-[#0A1929] shadow-xs';
  const mutedText = isDark ? 'text-slate-300' : 'text-slate-600';
  const subtleText = isDark ? 'text-slate-400' : 'text-slate-500';
  const inputBase = isDark
    ? 'border-white/15 bg-[#071222] text-white placeholder:text-slate-500 focus:border-[#38BDF8] focus:outline-none'
    : 'border-slate-300 bg-white text-[#0A1929] placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none';

  return (
    <div
      className={cn(
        'min-h-screen pb-24 transition-colors',
        isDark ? 'bg-[#071222] text-slate-100' : 'bg-[#F5F7FB] text-[#0A1929]',
      )}
    >
      {/* Top Dark Header Band (keeps fixed transparent Navbar legible) */}
      <header className="border-b border-white/10 bg-[#061121] pt-28 pb-9 text-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="wq-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#7DD3FC]">
              {tx('QUANTA · COMMUNITY · ADMIN')}
            </p>
            <h1 className="wq-serif mt-1 text-3xl font-normal tracking-tight sm:text-4xl">
              {tx('Community & Gathering Management')}
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-slate-300">
              {tx(
                'Configure announcements, toggle the Workspace Q holographic card, review private availability votes, and export GDPR-compliant registrations.',
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div
              role="group"
              aria-label={tx('Page theme')}
              className="inline-flex items-center rounded-full border border-white/15 bg-white/[0.06] p-0.5"
            >
              <button
                type="button"
                onClick={() => toggleSurface('light')}
                aria-pressed={!isDark}
                className={cn(
                  'inline-flex min-h-[30px] items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium',
                  !isDark ? 'bg-white text-[#0A1929]' : 'text-slate-300 hover:text-white',
                )}
              >
                <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{tx('Light')}</span>
              </button>
              <button
                type="button"
                onClick={() => toggleSurface('dark')}
                aria-pressed={isDark}
                className={cn(
                  'inline-flex min-h-[30px] items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium',
                  isDark
                    ? 'bg-[#1E293B] text-white ring-1 ring-white/20'
                    : 'text-slate-300 hover:text-white',
                )}
              >
                <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{tx('Dark')}</span>
              </button>
            </div>

            <Link
              href="/community"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-white/20 bg-white/[0.06] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/[0.14]"
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{tx('View public page')}</span>
            </Link>

            <button
              type="button"
              onClick={openCreateNew}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#38BDF8] to-[#6366F1] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:brightness-110"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{tx('New announcement')}</span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl space-y-8 px-6 pt-8">
        {/* Status / Error feedback */}
        {errorBanner && (
          <div
            role="alert"
            className={cn(
              'flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium',
              isDark
                ? 'border-rose-400/30 bg-rose-500/12 text-rose-200'
                : 'border-rose-200 bg-rose-50 text-rose-800',
            )}
          >
            <span>{errorBanner}</span>
            <button
              type="button"
              onClick={() => setErrorBanner(null)}
              aria-label={tx('Close')}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {statusBanner && (
          <div
            role="status"
            className={cn(
              'flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium',
              isDark
                ? 'border-emerald-400/30 bg-emerald-500/12 text-emerald-100'
                : 'border-emerald-200 bg-emerald-50 text-emerald-900',
            )}
          >
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" aria-hidden="true" />
              {statusBanner}
            </span>
            <button
              type="button"
              onClick={() => setStatusBanner(null)}
              aria-label={tx('Close')}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* ── Summary Metrics Strip ─────────────────────────────────────────── */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className={cn('rounded-2xl border p-5', cardSurface)}>
            <p className={cn('text-xs font-medium', subtleText)}>
              {tx('Workspace Q Holographic Card')}
            </p>
            <p className="mt-1.5 text-lg font-semibold">
              {dashboard.events.some((e) => e.published && e.cardActive)
                ? tx('Active in Workspace Q')
                : tx('Inactive')}
            </p>
            <p className={cn('mt-1 text-xs', mutedText)}>
              {dashboard.events.find((e) => e.published && e.cardActive)?.cardTitleEn ??
                tx('No active announcement card')}
            </p>
          </div>

          <div className={cn('rounded-2xl border p-5', cardSurface)}>
            <p className={cn('text-xs font-medium', subtleText)}>
              {tx('Availability Poll Responses')}
            </p>
            <p className="mt-1.5 text-2xl font-semibold">
              {selectedEvent?.totalResponses ?? 0}
            </p>
            <p className={cn('mt-1 text-xs', mutedText)}>
              {selectedEvent
                ? selectedEvent.pollOpen
                  ? tx('Poll currently open')
                  : tx('Poll closed')
                : tx('No announcement selected')}
            </p>
          </div>

          <div className={cn('rounded-2xl border p-5', cardSurface)}>
            <p className={cn('text-xs font-medium', subtleText)}>
              {tx('Community Registrations')}
            </p>
            <p className="mt-1.5 text-2xl font-semibold">{dashboard.members.length}</p>
            <p className={cn('mt-1 text-xs', mutedText)}>
              {tx('{n} opted in to future email invitations', { n: optedInCount })}
            </p>
          </div>
        </div>

        {/* ── Announcements Selector & Quick Controls ───────────────────────── */}
        <section aria-labelledby="admin-announcements-heading" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="admin-announcements-heading" className="wq-serif text-2xl font-normal">
              {tx('Announcements & Gatherings')}
            </h2>

            {dashboard.events.length > 1 && (
              <div className="flex flex-wrap gap-2">
                {dashboard.events.map((ev) => (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => {
                      setSelectedEventId(ev.id);
                      setEditorOpen(false);
                    }}
                    className={cn(
                      'rounded-xl border px-3 py-1.5 text-xs font-semibold transition',
                      ev.id === selectedEvent?.id
                        ? 'border-[#38BDF8] bg-[#38BDF8]/15 text-[#38BDF8]'
                        : isDark
                          ? 'border-white/15 text-slate-300 hover:border-white/30'
                          : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50',
                    )}
                  >
                    {pickBilingual(ev.eventTitleEn, ev.eventTitleFr, lang)}
                  </button>
                ))}
              </div>
            )}
          </div>

          {selectedEvent ? (
            <div className={cn('rounded-2xl border p-6 space-y-6', cardSurface)}>
              {/* Header + Instant Toggles */}
              <div className="flex flex-col justify-between gap-4 border-b border-current/10 pb-5 lg:flex-row lg:items-start">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={cn(
                        'rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                        selectedEvent.published
                          ? 'bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-400/30'
                          : 'bg-amber-500/15 text-amber-400 ring-1 ring-amber-400/30',
                      )}
                    >
                      {selectedEvent.published ? tx('Published') : tx('Draft')}
                    </span>
                    <span
                      className={cn(
                        'rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                        selectedEvent.cardActive && selectedEvent.published
                          ? 'bg-sky-500/15 text-sky-300 ring-1 ring-sky-400/30'
                          : isDark
                            ? 'bg-white/8 text-slate-400'
                            : 'bg-slate-100 text-slate-600',
                      )}
                    >
                      {selectedEvent.cardActive && selectedEvent.published
                        ? tx('Workspace Q Card ON')
                        : tx('Workspace Q Card OFF')}
                    </span>
                    <span className={cn('wq-mono text-xs', subtleText)}>
                      /{selectedEvent.slug}
                    </span>
                  </div>

                  <h3 className="mt-2 text-xl font-semibold">
                    {pickBilingual(selectedEvent.eventTitleEn, selectedEvent.eventTitleFr, lang)}
                  </h3>
                  <p className={cn('mt-0.5 text-sm', mutedText)}>
                    {pickBilingual(selectedEvent.eventSubtitleEn, selectedEvent.eventSubtitleFr, lang)}{' '}
                    · {pickBilingual(selectedEvent.locationEn, selectedEvent.locationFr, lang)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() =>
                      runAction(
                        () =>
                          setCommunityPublished({
                            eventId: selectedEvent.id,
                            published: !selectedEvent.published,
                          }),
                        selectedEvent.published
                          ? tx('Announcement unpublished.')
                          : tx('Announcement published on /community.'),
                      )
                    }
                    className={cn(
                      'inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition',
                      isDark
                        ? 'border-white/15 bg-white/[0.05] hover:bg-white/[0.12]'
                        : 'border-slate-300 bg-slate-50 hover:bg-slate-100',
                    )}
                  >
                    <span>
                      {selectedEvent.published ? tx('Unpublish') : tx('Publish')}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={pending}
                    onClick={() =>
                      runAction(
                        () =>
                          setCommunityCardActive({
                            eventId: selectedEvent.id,
                            cardActive: !selectedEvent.cardActive,
                          }),
                        selectedEvent.cardActive
                          ? tx('Workspace Q holographic card deactivated.')
                          : tx('Workspace Q holographic card activated.'),
                      )
                    }
                    className={cn(
                      'inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition',
                      selectedEvent.cardActive
                        ? 'border-sky-400/40 bg-sky-500/15 text-sky-300 hover:bg-sky-500/25'
                        : isDark
                          ? 'border-white/15 bg-white/[0.05] hover:bg-white/[0.12]'
                          : 'border-slate-300 bg-slate-50 hover:bg-slate-100',
                    )}
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {selectedEvent.cardActive
                        ? tx('Deactivate Workspace Q card')
                        : tx('Activate Workspace Q card')}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={openEditSelected}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#2563EB] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#1D4ED8]"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{tx('Edit details & poll options')}</span>
                  </button>

                  {confirmDeleteEventId !== selectedEvent.id ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteEventId(selectedEvent.id)}
                      aria-label={tx('Delete announcement')}
                      className={cn(
                        'inline-flex min-h-[38px] items-center justify-center rounded-xl border px-2.5 py-2 text-xs text-rose-400 transition hover:bg-rose-500/10',
                        isDark ? 'border-white/15' : 'border-slate-300',
                      )}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  ) : (
                    <div className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/40 bg-rose-500/10 px-2.5 py-1.5 text-xs">
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() =>
                          runAction(
                            () => deleteCommunityEvent({ eventId: selectedEvent.id }),
                            tx('Announcement deleted.'),
                            () => {
                              setConfirmDeleteEventId(null);
                              setSelectedEventId('');
                            },
                          )
                        }
                        className="font-semibold text-rose-400 hover:underline"
                      >
                        {tx('Confirm delete')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteEventId(null)}
                        className={subtleText}
                      >
                        {tx('Cancel')}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Close Poll & Communicate Confirmed Date Panel */}
              <div
                className={cn(
                  'rounded-xl border p-4 sm:p-5',
                  isDark
                    ? 'border-white/10 bg-white/[0.03]'
                    : 'border-slate-200 bg-slate-50/75',
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CalendarCheck2 className="h-4 w-4 text-[#38BDF8]" aria-hidden="true" />
                    <h4 className="text-sm font-semibold">
                      {tx('Poll Status & Confirmed Event Date')}
                    </h4>
                  </div>
                  <span className={cn('text-xs', subtleText)}>
                    {selectedEvent.pollOpen
                      ? tx('Participants can currently submit and update votes')
                      : tx('Voting is closed')}
                  </span>
                </div>

                <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium">
                      {tx('Confirmed date (English)')}
                    </label>
                    <input
                      type="text"
                      maxLength={160}
                      value={quickConfirmedEn}
                      onChange={(e) => setQuickConfirmedEn(e.target.value)}
                      placeholder="e.g. Thursday, 21 January 2027 — 18:00–20:30"
                      className={cn('w-full rounded-xl border px-3 py-2 text-xs', inputBase)}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">
                      {tx('Confirmed date (French)')}
                    </label>
                    <input
                      type="text"
                      maxLength={160}
                      value={quickConfirmedFr}
                      onChange={(e) => setQuickConfirmedFr(e.target.value)}
                      placeholder="ex. Jeudi 21 janvier 2027 — 18h00–20h30"
                      className={cn('w-full rounded-xl border px-3 py-2 text-xs', inputBase)}
                    />
                  </div>
                </div>

                <div className="mt-3.5 flex flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() =>
                      runAction(
                        () =>
                          setCommunityPollState({
                            eventId: selectedEvent.id,
                            pollOpen: selectedEvent.pollOpen,
                            confirmedDateEn: quickConfirmedEn,
                            confirmedDateFr: quickConfirmedFr,
                          }),
                        tx('Confirmed date updated.'),
                      )
                    }
                    className={cn(
                      'inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition',
                      isDark
                        ? 'border-white/15 bg-white/[0.05] hover:bg-white/[0.12]'
                        : 'border-slate-300 bg-white hover:bg-slate-100',
                    )}
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{tx('Save date')}</span>
                  </button>

                  <button
                    type="button"
                    disabled={pending}
                    onClick={() =>
                      runAction(
                        () =>
                          setCommunityPollState({
                            eventId: selectedEvent.id,
                            pollOpen: !selectedEvent.pollOpen,
                            confirmedDateEn: quickConfirmedEn,
                            confirmedDateFr: quickConfirmedFr,
                          }),
                        selectedEvent.pollOpen
                          ? tx('Availability poll closed and date saved.')
                          : tx('Availability poll reopened.'),
                      )
                    }
                    className={cn(
                      'inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold text-white transition',
                      selectedEvent.pollOpen
                        ? 'bg-amber-600 hover:bg-amber-700'
                        : 'bg-emerald-600 hover:bg-emerald-700',
                    )}
                  >
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {selectedEvent.pollOpen
                        ? tx('Close poll & publish date')
                        : tx('Reopen poll')}
                    </span>
                  </button>
                </div>
              </div>

              {/* Aggregated Poll Results + Individual Responses */}
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <BarChart3 className="h-4 w-4 text-[#38BDF8]" aria-hidden="true" />
                    <h4 className="text-base font-semibold">
                      {tx('Availability Poll Results')} ({selectedEvent.totalResponses})
                    </h4>
                  </div>

                  <a
                    href={`/api/community/export?kind=poll&eventId=${encodeURIComponent(selectedEvent.id)}`}
                    className={cn(
                      'inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition',
                      isDark
                        ? 'border-white/15 bg-white/[0.05] text-white hover:bg-white/[0.12]'
                        : 'border-slate-300 bg-white text-[#0A1929] hover:bg-slate-50',
                    )}
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{tx('Export Poll CSV')}</span>
                  </a>
                </div>

                {/* Aggregated Bars */}
                <div className="space-y-2.5">
                  {selectedEvent.tallies.map((slot) => {
                    const isLeader =
                      !slot.isNone && leadingSlotCount > 0 && slot.count === leadingSlotCount;
                    return (
                      <div
                        key={slot.id}
                        className={cn(
                          'rounded-xl border p-3.5',
                          isLeader
                            ? isDark
                              ? 'border-[#38BDF8]/40 bg-[#38BDF8]/10'
                              : 'border-blue-300 bg-blue-50/60'
                            : isDark
                              ? 'border-white/10 bg-white/[0.02]'
                              : 'border-slate-200 bg-white',
                        )}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
                          <span className="font-medium">
                            {pickBilingual(slot.labelEn, slot.labelFr, lang)}
                            {isLeader && (
                              <span className="ml-2 rounded-full bg-[#38BDF8]/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#38BDF8]">
                                {tx('Top choice')}
                              </span>
                            )}
                          </span>
                          <span className="wq-mono text-xs font-semibold">
                            {slot.count} ({slot.percentage}%)
                          </span>
                        </div>
                        <div
                          className={cn(
                            'mt-2 h-2 w-full overflow-hidden rounded-full',
                            isDark ? 'bg-white/10' : 'bg-slate-100',
                          )}
                        >
                          <div
                            className={cn(
                              'h-full rounded-full transition-all duration-300',
                              slot.isNone
                                ? 'bg-slate-400'
                                : 'bg-gradient-to-r from-[#38BDF8] to-[#8B5CF6]',
                            )}
                            style={{ width: `${slot.percentage}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Expandable Individual Poll Responses */}
                <details
                  className={cn(
                    'rounded-xl border p-4',
                    isDark ? 'border-white/10 bg-white/[0.02]' : 'border-slate-200 bg-slate-50/50',
                  )}
                >
                  <summary className="cursor-pointer text-xs font-semibold">
                    {tx('Individual poll responses ({n})', {
                      n: selectedEvent.responses.length,
                    })}
                  </summary>

                  {selectedEvent.responses.length === 0 ? (
                    <p className={cn('mt-3 text-xs', mutedText)}>
                      {tx('No poll responses yet.')}
                    </p>
                  ) : (
                    <div className="mt-3 overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className={cn('border-b border-current/10', subtleText)}>
                            <th className="py-2 pr-3 font-semibold">{tx('Participant')}</th>
                            <th className="py-2 pr-3 font-semibold">{tx('Email')}</th>
                            <th className="py-2 pr-3 font-semibold">{tx('Selected slots')}</th>
                            <th className="py-2 pr-3 font-semibold">{tx('Updated')}</th>
                            <th className="py-2 text-right font-semibold">{tx('Actions')}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-current/10">
                          {selectedEvent.responses.map((r) => {
                            const optionLabels = r.selectedOptionIds
                              .map((id) => {
                                const found = selectedEvent.pollOptions.find((o) => o.id === id);
                                return found
                                  ? pickBilingual(found.labelEn, found.labelFr, lang)
                                  : id;
                              })
                              .join(' · ');
                            return (
                              <tr key={r.id}>
                                <td className="py-2.5 pr-3 font-medium">{r.name || '—'}</td>
                                <td className="py-2.5 pr-3">{r.email}</td>
                                <td className="py-2.5 pr-3">{optionLabels}</td>
                                <td className={cn('py-2.5 pr-3 wq-mono', subtleText)}>
                                  {r.updatedAt.slice(0, 10)}
                                </td>
                                <td className="py-2.5 text-right">
                                  <button
                                    type="button"
                                    disabled={pending}
                                    onClick={() =>
                                      runAction(
                                        () => deleteCommunityPollResponse({ responseId: r.id }),
                                        tx('Poll response removed.'),
                                      )
                                    }
                                    aria-label={tx('Remove response')}
                                    className="rounded p-1 text-rose-400 hover:bg-rose-500/10"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </details>
              </div>
            </div>
          ) : (
            <div className={cn('rounded-2xl border p-8 text-center', cardSurface)}>
              <p className={mutedText}>{tx('No announcements created yet.')}</p>
              <button
                type="button"
                onClick={openCreateNew}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>{tx('Create first announcement')}</span>
              </button>
            </div>
          )}
        </section>

        {/* ── Full Announcement & Poll Editor Panel ─────────────────────────── */}
        {editorOpen && (
          <section
            aria-labelledby="editor-heading"
            className={cn('rounded-2xl border p-6 sm:p-8 space-y-6', cardSurface)}
          >
            <div className="flex items-center justify-between gap-3 border-b border-current/10 pb-4">
              <h2 id="editor-heading" className="wq-serif text-2xl font-normal">
                {draft.id ? tx('Edit Announcement & Poll') : tx('Create New Announcement')}
              </h2>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className={cn('rounded-lg p-1.5', subtleText)}
                aria-label={tx('Close')}
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                runAction(
                  () => saveCommunityEvent(draft),
                  tx('Announcement saved.'),
                  (res) => {
                    if (res.eventId) setSelectedEventId(res.eventId);
                    setEditorOpen(false);
                  },
                );
              }}
              className="space-y-6"
            >
              {/* Slug & Flags */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    {tx('URL Slug')} <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={draft.slug}
                    onChange={(e) => setDraft({ ...draft, slug: e.target.value })}
                    className={cn('w-full rounded-xl border px-3 py-2 text-xs wq-mono', inputBase)}
                  />
                </div>
                <label className="flex items-center gap-2.5 pt-5 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={draft.published}
                    onChange={(e) => setDraft({ ...draft, published: e.target.checked })}
                    className="h-4 w-4 rounded"
                  />
                  <span>{tx('Published on /community')}</span>
                </label>
                <label className="flex items-center gap-2.5 pt-5 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={draft.cardActive}
                    disabled={!draft.published}
                    onChange={(e) => setDraft({ ...draft, cardActive: e.target.checked })}
                    className="h-4 w-4 rounded"
                  />
                  <span>{tx('Show holographic card in Workspace Q')}</span>
                </label>
              </div>

              {/* Workspace Q Holographic Card Fields */}
              <div className="space-y-3 border-t border-current/10 pt-5">
                <h3 className="text-sm font-semibold text-[#38BDF8]">
                  {tx('Workspace Q Holographic Card Copy (EN / FR)')}
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium">{tx('Eyebrow (EN)')}</label>
                    <input
                      type="text"
                      required
                      value={draft.cardEyebrowEn}
                      onChange={(e) => setDraft({ ...draft, cardEyebrowEn: e.target.value })}
                      className={cn('w-full rounded-xl border px-3 py-2 text-xs', inputBase)}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">{tx('Eyebrow (FR)')}</label>
                    <input
                      type="text"
                      value={draft.cardEyebrowFr}
                      onChange={(e) => setDraft({ ...draft, cardEyebrowFr: e.target.value })}
                      className={cn('w-full rounded-xl border px-3 py-2 text-xs', inputBase)}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">{tx('Card title (EN)')}</label>
                    <input
                      type="text"
                      required
                      value={draft.cardTitleEn}
                      onChange={(e) => setDraft({ ...draft, cardTitleEn: e.target.value })}
                      className={cn('w-full rounded-xl border px-3 py-2 text-xs', inputBase)}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">{tx('Card title (FR)')}</label>
                    <input
                      type="text"
                      value={draft.cardTitleFr}
                      onChange={(e) => setDraft({ ...draft, cardTitleFr: e.target.value })}
                      className={cn('w-full rounded-xl border px-3 py-2 text-xs', inputBase)}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">{tx('Card subtitle (EN)')}</label>
                    <input
                      type="text"
                      value={draft.cardSubtitleEn}
                      onChange={(e) => setDraft({ ...draft, cardSubtitleEn: e.target.value })}
                      className={cn('w-full rounded-xl border px-3 py-2 text-xs', inputBase)}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">{tx('Card subtitle (FR)')}</label>
                    <input
                      type="text"
                      value={draft.cardSubtitleFr}
                      onChange={(e) => setDraft({ ...draft, cardSubtitleFr: e.target.value })}
                      className={cn('w-full rounded-xl border px-3 py-2 text-xs', inputBase)}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">{tx('Italic tagline (EN)')}</label>
                    <input
                      type="text"
                      value={draft.cardTaglineEn}
                      onChange={(e) => setDraft({ ...draft, cardTaglineEn: e.target.value })}
                      className={cn('w-full rounded-xl border px-3 py-2 text-xs', inputBase)}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">{tx('Italic tagline (FR)')}</label>
                    <input
                      type="text"
                      value={draft.cardTaglineFr}
                      onChange={(e) => setDraft({ ...draft, cardTaglineFr: e.target.value })}
                      className={cn('w-full rounded-xl border px-3 py-2 text-xs', inputBase)}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">{tx('Date & city meta (EN)')}</label>
                    <input
                      type="text"
                      value={draft.cardMetaEn}
                      onChange={(e) => setDraft({ ...draft, cardMetaEn: e.target.value })}
                      className={cn('w-full rounded-xl border px-3 py-2 text-xs', inputBase)}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">{tx('Date & city meta (FR)')}</label>
                    <input
                      type="text"
                      value={draft.cardMetaFr}
                      onChange={(e) => setDraft({ ...draft, cardMetaFr: e.target.value })}
                      className={cn('w-full rounded-xl border px-3 py-2 text-xs', inputBase)}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">{tx('CTA label (EN)')}</label>
                    <input
                      type="text"
                      required
                      value={draft.cardCtaEn}
                      onChange={(e) => setDraft({ ...draft, cardCtaEn: e.target.value })}
                      className={cn('w-full rounded-xl border px-3 py-2 text-xs', inputBase)}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">{tx('CTA label (FR)')}</label>
                    <input
                      type="text"
                      value={draft.cardCtaFr}
                      onChange={(e) => setDraft({ ...draft, cardCtaFr: e.target.value })}
                      className={cn('w-full rounded-xl border px-3 py-2 text-xs', inputBase)}
                    />
                  </div>
                </div>
              </div>

              {/* Featured Event Fields */}
              <div className="space-y-3 border-t border-current/10 pt-5">
                <h3 className="text-sm font-semibold text-[#38BDF8]">
                  {tx('Featured Gathering Details (EN / FR)')}
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium">{tx('Event title (EN)')}</label>
                    <input
                      type="text"
                      required
                      value={draft.eventTitleEn}
                      onChange={(e) => setDraft({ ...draft, eventTitleEn: e.target.value })}
                      className={cn('w-full rounded-xl border px-3 py-2 text-xs', inputBase)}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">{tx('Event title (FR)')}</label>
                    <input
                      type="text"
                      value={draft.eventTitleFr}
                      onChange={(e) => setDraft({ ...draft, eventTitleFr: e.target.value })}
                      className={cn('w-full rounded-xl border px-3 py-2 text-xs', inputBase)}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">{tx('Event subtitle (EN)')}</label>
                    <input
                      type="text"
                      value={draft.eventSubtitleEn}
                      onChange={(e) => setDraft({ ...draft, eventSubtitleEn: e.target.value })}
                      className={cn('w-full rounded-xl border px-3 py-2 text-xs', inputBase)}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">{tx('Event subtitle (FR)')}</label>
                    <input
                      type="text"
                      value={draft.eventSubtitleFr}
                      onChange={(e) => setDraft({ ...draft, eventSubtitleFr: e.target.value })}
                      className={cn('w-full rounded-xl border px-3 py-2 text-xs', inputBase)}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">{tx('Description (EN)')}</label>
                    <textarea
                      rows={3}
                      value={draft.eventDescriptionEn}
                      onChange={(e) => setDraft({ ...draft, eventDescriptionEn: e.target.value })}
                      className={cn('w-full rounded-xl border px-3 py-2 text-xs', inputBase)}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">{tx('Description (FR)')}</label>
                    <textarea
                      rows={3}
                      value={draft.eventDescriptionFr}
                      onChange={(e) => setDraft({ ...draft, eventDescriptionFr: e.target.value })}
                      className={cn('w-full rounded-xl border px-3 py-2 text-xs', inputBase)}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">{tx('Location (EN)')}</label>
                    <input
                      type="text"
                      required
                      value={draft.locationEn}
                      onChange={(e) => setDraft({ ...draft, locationEn: e.target.value })}
                      className={cn('w-full rounded-xl border px-3 py-2 text-xs', inputBase)}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">{tx('Location (FR)')}</label>
                    <input
                      type="text"
                      value={draft.locationFr}
                      onChange={(e) => setDraft({ ...draft, locationFr: e.target.value })}
                      className={cn('w-full rounded-xl border px-3 py-2 text-xs', inputBase)}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">{tx('Participation (EN)')}</label>
                    <input
                      type="text"
                      required
                      value={draft.participationEn}
                      onChange={(e) => setDraft({ ...draft, participationEn: e.target.value })}
                      className={cn('w-full rounded-xl border px-3 py-2 text-xs', inputBase)}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">{tx('Participation (FR)')}</label>
                    <input
                      type="text"
                      value={draft.participationFr}
                      onChange={(e) => setDraft({ ...draft, participationFr: e.target.value })}
                      className={cn('w-full rounded-xl border px-3 py-2 text-xs', inputBase)}
                    />
                  </div>
                </div>
              </div>

              {/* Poll Options Configuration */}
              <div className="space-y-3 border-t border-current/10 pt-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-4">
                    <h3 className="text-sm font-semibold text-[#38BDF8]">
                      {tx('Availability Poll Options')}
                    </h3>
                    <label className="inline-flex items-center gap-2 text-xs font-medium">
                      <input
                        type="checkbox"
                        checked={draft.pollOpen}
                        onChange={(e) => setDraft({ ...draft, pollOpen: e.target.checked })}
                        className="h-4 w-4 rounded"
                      />
                      <span>{tx('Poll open')}</span>
                    </label>
                  </div>

                  <button
                    type="button"
                    onClick={addDraftPollOption}
                    className={cn(
                      'inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold',
                      isDark
                        ? 'border-white/15 bg-white/[0.05] hover:bg-white/[0.12]'
                        : 'border-slate-300 bg-slate-50 hover:bg-slate-100',
                    )}
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{tx('Add option')}</span>
                  </button>
                </div>

                <div className="space-y-2.5">
                  {(draft.pollOptions ?? []).map((opt, idx) => (
                    <div
                      key={opt.id}
                      className={cn(
                        'grid grid-cols-1 items-center gap-2.5 rounded-xl border p-3 sm:grid-cols-12',
                        isDark
                          ? 'border-white/10 bg-white/[0.02]'
                          : 'border-slate-200 bg-slate-50/60',
                      )}
                    >
                      <div className="sm:col-span-5">
                        <input
                          type="text"
                          required
                          placeholder={tx('Option label (EN)')}
                          value={opt.labelEn}
                          onChange={(e) =>
                            updateDraftPollOption(idx, { labelEn: e.target.value })
                          }
                          className={cn('w-full rounded-lg border px-2.5 py-1.5 text-xs', inputBase)}
                        />
                      </div>
                      <div className="sm:col-span-5">
                        <input
                          type="text"
                          placeholder={tx('Option label (FR)')}
                          value={opt.labelFr}
                          onChange={(e) =>
                            updateDraftPollOption(idx, { labelFr: e.target.value })
                          }
                          className={cn('w-full rounded-lg border px-2.5 py-1.5 text-xs', inputBase)}
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2 sm:col-span-2">
                        <label className="inline-flex items-center gap-1.5 text-[11px]">
                          <input
                            type="checkbox"
                            checked={Boolean(opt.isNone)}
                            onChange={(e) =>
                              updateDraftPollOption(idx, { isNone: e.target.checked })
                            }
                            className="h-3.5 w-3.5 rounded"
                          />
                          <span>{tx('None option')}</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => removeDraftPollOption(idx)}
                          aria-label={tx('Remove option')}
                          className="rounded p-1 text-rose-400 hover:bg-rose-500/10"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-current/10 pt-5">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className={cn(
                    'rounded-xl border px-4 py-2 text-xs font-semibold',
                    isDark ? 'border-white/15 text-slate-300' : 'border-slate-300 text-slate-700',
                  )}
                >
                  {tx('Cancel')}
                </button>
                <button
                  type="submit"
                  disabled={pending}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#2563EB] to-[#6366F1] px-5 py-2.5 text-xs font-semibold text-white shadow-sm hover:brightness-110 disabled:opacity-60"
                >
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>{pending ? tx('Saving…') : tx('Save announcement')}</span>
                </button>
              </div>
            </form>
          </section>
        )}

        {/* ── Community Registrations & CSV Export ─────────────────────────── */}
        <section
          aria-labelledby="admin-registrations-heading"
          className={cn('rounded-2xl border p-6 space-y-5', cardSurface)}
        >
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2.5">
              <Users className="h-5 w-5 text-[#38BDF8]" aria-hidden="true" />
              <div>
                <h2 id="admin-registrations-heading" className="wq-serif text-2xl font-normal">
                  {tx('Community Registrations')} ({filteredMembers.length})
                </h2>
                <p className={cn('text-xs', mutedText)}>
                  {tx('Personal information is private and restricted to authorized administrators.')}
                </p>
              </div>
            </div>

            <a
              href="/api/community/export?kind=members"
              className="inline-flex min-h-[38px] items-center gap-1.5 self-start rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#1D4ED8] sm:self-auto"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{tx('Export Participants CSV')}</span>
            </a>
          </div>

          {/* Search & GDPR Opt-In Filter */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 sm:max-w-sm">
              <Search
                className={cn('pointer-events-none absolute left-3 top-2.5 h-4 w-4', subtleText)}
                aria-hidden="true"
              />
              <input
                type="search"
                value={memberQuery}
                onChange={(e) => setMemberQuery(e.target.value)}
                placeholder={tx('Search by name, email, affiliation, interest…')}
                className={cn('w-full rounded-xl border py-2 pr-3 pl-9 text-xs', inputBase)}
              />
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium">
              <input
                type="checkbox"
                checked={consentOnly}
                onChange={(e) => setConsentOnly(e.target.checked)}
                className="h-4 w-4 rounded"
              />
              <span>{tx('Only show members opted in to invitations')}</span>
            </label>
          </div>

          {filteredMembers.length === 0 ? (
            <p className={cn('py-6 text-center text-sm', mutedText)}>
              {tx('No registrations match this filter.')}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className={cn('border-b border-current/10', subtleText)}>
                    <th className="py-2.5 pr-3 font-semibold">{tx('Name')}</th>
                    <th className="py-2.5 pr-3 font-semibold">{tx('Email')}</th>
                    <th className="py-2.5 pr-3 font-semibold">{tx('Affiliation')}</th>
                    <th className="py-2.5 pr-3 font-semibold">{tx('Areas of interest')}</th>
                    <th className="py-2.5 pr-3 font-semibold">{tx('Invitation consent')}</th>
                    <th className="py-2.5 pr-3 font-semibold">{tx('Registered')}</th>
                    <th className="py-2.5 text-right font-semibold">{tx('Actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-current/10">
                  {filteredMembers.map((m) => (
                    <tr key={m.id}>
                      <td className="py-3 pr-3 font-semibold">
                        {m.name}
                        {m.linkedAccount && (
                          <span
                            title={tx('Linked Workspace Q account')}
                            className="ml-1.5 rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-medium text-sky-400"
                          >
                            WQ
                          </span>
                        )}
                      </td>
                      <td className="py-3 pr-3">{m.email}</td>
                      <td className="py-3 pr-3">{m.affiliation || '—'}</td>
                      <td className="py-3 pr-3">
                        {m.interests.length > 0 ? m.interests.join(', ') : '—'}
                      </td>
                      <td className="py-3 pr-3">
                        <span
                          className={cn(
                            'inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold',
                            m.inviteConsent
                              ? 'bg-emerald-500/15 text-emerald-400'
                              : isDark
                                ? 'bg-white/8 text-slate-400'
                                : 'bg-slate-100 text-slate-600',
                          )}
                        >
                          {m.inviteConsent ? tx('Opted in') : tx('No')}
                        </span>
                      </td>
                      <td className={cn('py-3 pr-3 wq-mono', subtleText)}>
                        {m.createdAt.slice(0, 10)}
                      </td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          disabled={pending}
                          onClick={() =>
                            runAction(
                              () => deleteCommunityRegistration({ memberId: m.id }),
                              tx('Registration removed.'),
                            )
                          }
                          aria-label={tx('Delete registration')}
                          className="rounded p-1 text-rose-400 hover:bg-rose-500/10"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
