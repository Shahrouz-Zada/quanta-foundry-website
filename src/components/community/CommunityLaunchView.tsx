'use client';

import { useEffect, useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  Briefcase,
  Calendar,
  Check,
  CheckCircle2,
  Compass,
  FlaskConical,
  Globe2,
  Layers,
  Lock,
  MapPin,
  MessageSquare,
  Moon,
  Pencil,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  Users,
} from 'lucide-react';
import {
  registerCommunityMember,
  submitAvailabilityPoll,
  withdrawMyCommunityData,
} from '@/app/community/actions';
import {
  COMMUNITY_INTEREST_AREAS,
  normalizeInterests,
  pickBilingual,
  splitFullName,
  togglePollOption,
  type PublicPollSummary,
} from '@/lib/community';
import type { PublicCommunityPageData } from '@/lib/community-server';
import { useTranslation, useTx } from '@/lib/i18n';
import { useTheme } from '@/lib/theme';
import { cn } from '@/lib/utils';

const SURFACE_STORAGE_KEY = 'qf-community-surface';

export default function CommunityLaunchView({ data }: { data: PublicCommunityPageData }) {
  const { lang } = useTranslation();
  const tx = useTx();
  const { theme: studioTheme } = useTheme();

  // Light / Dark theme support for the /community content canvas
  const [surface, setSurface] = useState<'dark' | 'light'>('light');

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(SURFACE_STORAGE_KEY);
      if (saved === 'dark' || saved === 'light') {
        setSurface(saved);
      } else if (studioTheme === 'quanta-dark' || studioTheme === 'dusk') {
        setSurface('dark');
      }
    } catch {
      // ignore storage failure
    }
  }, [studioTheme]);

  const toggleSurface = (next: 'dark' | 'light') => {
    setSurface(next);
    try {
      window.localStorage.setItem(SURFACE_STORAGE_KEY, next);
    } catch {
      // ignore
    }
  };

  const isDark = surface === 'dark';

  // ── Prefill identity from existing registration, poll, or Workspace Q session ──
  const initialFullName =
    data.myRegistration?.name || data.myPoll?.name || data.viewer?.name || '';
  const initialSplit = useMemo(() => splitFullName(initialFullName), [initialFullName]);
  const initialEmail =
    data.viewer?.email || data.myRegistration?.email || data.myPoll?.email || '';

  // ── Availability Poll State ────────────────────────────────────────────────
  const event = data.event;
  const [savedSlots, setSavedSlots] = useState<string[]>(
    () => data.myPoll?.selectedOptionIds ?? [],
  );
  const [selectedSlots, setSelectedSlots] = useState<string[]>(
    () => data.myPoll?.selectedOptionIds ?? [],
  );
  const [pollSummary, setPollSummary] = useState<PublicPollSummary | null>(
    () => data.pollSummary ?? null,
  );
  const [isEditingPoll, setIsEditingPoll] = useState<boolean>(
    () => !Boolean(data.myPoll),
  );
  const [pollName, setPollName] = useState<string>(initialFullName);
  const [pollEmail, setPollEmail] = useState<string>(initialEmail);
  const [pollSavedAt, setPollSavedAt] = useState<string | null>(data.myPoll?.updatedAt ?? null);
  const [pollJustSaved, setPollJustSaved] = useState(false);
  const [pollError, setPollError] = useState<string | null>(null);
  const [pollPending, startPollTransition] = useTransition();

  // ── Community Registration State ───────────────────────────────────────────
  const presetLabelsEn = useMemo(
    () => new Set<string>(COMMUNITY_INTEREST_AREAS.map((a) => a.labelEn)),
    [],
  );

  const initialChosenPresets = useMemo(() => {
    const existing = data.myRegistration?.interests ?? [];
    return existing.filter((item) => presetLabelsEn.has(item));
  }, [data.myRegistration?.interests, presetLabelsEn]);

  const initialCustomInterests = useMemo(() => {
    const existing = data.myRegistration?.interests ?? [];
    return existing.filter((item) => !presetLabelsEn.has(item)).join(', ');
  }, [data.myRegistration?.interests, presetLabelsEn]);

  const [firstName, setFirstName] = useState(initialSplit.firstName);
  const [lastName, setLastName] = useState(initialSplit.lastName);
  const [regEmail, setRegEmail] = useState(initialEmail);
  const [affiliation, setAffiliation] = useState(data.myRegistration?.affiliation ?? '');
  const [selectedInterests, setSelectedInterests] = useState<string[]>(initialChosenPresets);
  const [customInterests, setCustomInterests] = useState<string>(initialCustomInterests);
  const [inviteConsent, setInviteConsent] = useState<boolean>(
    data.myRegistration?.inviteConsent ?? false,
  );
  const [regSavedAt, setRegSavedAt] = useState<string | null>(
    data.myRegistration?.updatedAt ?? null,
  );
  const [regJustSaved, setRegJustSaved] = useState(false);
  const [regError, setRegError] = useState<string | null>(null);
  const [regPending, startRegTransition] = useTransition();

  // Self-service GDPR withdrawal
  const [confirmWithdraw, setConfirmWithdraw] = useState(false);
  const [withdrawDone, setWithdrawDone] = useState(false);
  const [withdrawPending, startWithdrawTransition] = useTransition();

  // Keep guest poll name/email conveniently in sync if they fill registration first
  const effectivePollName =
    pollName.trim() || `${firstName} ${lastName}`.trim();
  const effectivePollEmail =
    data.viewer?.email || pollEmail.trim() || regEmail.trim();

  const handlePollSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!event) return;
    setPollError(null);
    setPollJustSaved(false);
    startPollTransition(async () => {
      const res = await submitAvailabilityPoll({
        eventId: event.id,
        name: effectivePollName,
        email: effectivePollEmail,
        selectedOptionIds: selectedSlots,
      });
      if (!res.ok) {
        setPollError(res.error);
        return;
      }
      setSavedSlots(res.selectedOptionIds);
      setSelectedSlots(res.selectedOptionIds);
      setPollSummary(res.pollSummary);
      setPollSavedAt(res.updatedAt);
      setPollJustSaved(true);
      setIsEditingPoll(false);
      // Mirror guest identity into registration form if still blank
      if (!firstName && !lastName && effectivePollName) {
        const sp = splitFullName(effectivePollName);
        setFirstName(sp.firstName);
        setLastName(sp.lastName);
      }
      if (!regEmail && effectivePollEmail) {
        setRegEmail(effectivePollEmail);
      }
    });
  };

  const toggleInterestChip = (labelEn: string) => {
    setSelectedInterests((prev) =>
      prev.includes(labelEn) ? prev.filter((i) => i !== labelEn) : [...prev, labelEn],
    );
  };

  const handleRegistrationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRegError(null);
    setRegJustSaved(false);
    setWithdrawDone(false);
    const mergedInterests = normalizeInterests(selectedInterests, customInterests);
    startRegTransition(async () => {
      const res = await registerCommunityMember({
        firstName,
        lastName,
        email: data.viewer?.email ?? regEmail,
        affiliation,
        interests: mergedInterests,
        inviteConsent,
      });
      if (!res.ok) {
        setRegError(res.error);
        return;
      }
      setRegSavedAt(res.updatedAt);
      setRegJustSaved(true);
      if (!pollName.trim()) {
        setPollName(`${firstName} ${lastName}`.trim());
      }
      if (!pollEmail.trim() && regEmail.trim()) {
        setPollEmail(regEmail.trim());
      }
    });
  };

  const handleWithdraw = () => {
    setRegError(null);
    startWithdrawTransition(async () => {
      const res = await withdrawMyCommunityData();
      if (!res.ok) {
        setRegError(res.error);
        return;
      }
      setConfirmWithdraw(false);
      setWithdrawDone(true);
      setRegSavedAt(null);
      setRegJustSaved(false);
      setPollSavedAt(null);
      setPollJustSaved(false);
      setSavedSlots([]);
      setSelectedSlots([]);
      setPollSummary(null);
      setIsEditingPoll(true);
      setAffiliation('');
      setSelectedInterests([]);
      setCustomInterests('');
      setInviteConsent(false);
      if (!data.viewer) {
        setFirstName('');
        setLastName('');
        setRegEmail('');
        setPollName('');
        setPollEmail('');
      }
    });
  };

  const visionPillars = [
    {
      icon: Globe2,
      title: tx('Intellectual & professional networking'),
      body: tx(
        'Build lasting relationships across cohorts, engineering schools, universities, laboratories and industry teams.',
      ),
    },
    {
      icon: MessageSquare,
      title: tx('Interdisciplinary discussions'),
      body: tx(
        'Bridge perspectives across science, artificial intelligence, quantitative finance, business strategy and society.',
      ),
    },
    {
      icon: Layers,
      title: tx('Collaborative projects'),
      body: tx(
        'Turn shared curiosity into cross-disciplinary prototypes, benchmarks and open technical explorations.',
      ),
    },
    {
      icon: FlaskConical,
      title: tx('Research & innovation'),
      body: tx(
        'Engage with frontier methods, scientific breakthroughs and applied research challenges.',
      ),
    },
    {
      icon: Briefcase,
      title: tx('Career development'),
      body: tx(
        'Exchange candidly on career paths, emerging roles, entrepreneurship and the evolving future of work.',
      ),
    },
    {
      icon: Users,
      title: tx('Informal social gatherings'),
      body: tx(
        'Connect in person during relaxed gatherings in Paris where conversations and collaborations spark naturally.',
      ),
    },
  ];

  const confirmedDate = event
    ? pickBilingual(event.confirmedDateEn, event.confirmedDateFr, lang)
    : '';

  const cardSurface = isDark
    ? 'border-white/10 bg-[#0E1E36]/85 text-slate-100 shadow-xl shadow-black/25'
    : 'border-slate-200/90 bg-white text-[#0A1929] shadow-sm';
  const mutedText = isDark ? 'text-slate-300' : 'text-slate-600';
  const subtleText = isDark ? 'text-slate-400' : 'text-slate-500';
  const inputBase = isDark
    ? 'border-white/15 bg-[#081324]/90 text-white placeholder:text-slate-500 focus:border-[#38BDF8] focus:ring-2 focus:ring-[#38BDF8]/25'
    : 'border-slate-300 bg-white text-[#0A1929] placeholder:text-slate-400 focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20';

  return (
    <div
      className={cn(
        'min-h-screen transition-colors duration-300',
        isDark ? 'bg-[#071222] text-slate-100' : 'bg-[#F6F8FC] text-[#0A1929]',
      )}
    >
      {/* =====================================================================
          A. HERO SECTION (Deep holographic sky keeps fixed Navbar legible)
         ===================================================================== */}
      <section className="relative isolate overflow-hidden bg-[#061121] pt-28 pb-20 text-white sm:pt-32 sm:pb-24">
        {/* Iridescent ambient light fields */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/4 h-[420px] w-[420px] -translate-x-1/2 rounded-full bg-[#38BDF8]/18 blur-[130px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-12 right-1/5 h-[380px] w-[380px] rounded-full bg-[#8B5CF6]/18 blur-[130px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-1/2 h-[340px] w-[480px] -translate-x-1/2 rounded-full bg-[#D4AF37]/12 blur-[130px]"
        />

        {/* Subtle geometric wave lattice */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1200 420"
          fill="none"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-20"
        >
          <path
            d="M-60 320 C 240 220, 460 390, 760 250 C 980 150, 1100 240, 1280 140"
            stroke="url(#communityHeroWave1)"
            strokeWidth="1.5"
          />
          <path
            d="M-60 360 C 260 290, 520 410, 820 290 C 1020 210, 1130 270, 1280 195"
            stroke="url(#communityHeroWave2)"
            strokeWidth="1"
            strokeDasharray="4 6"
          />
          <defs>
            <linearGradient id="communityHeroWave1" x1="0" y1="200" x2="1200" y2="200" gradientUnits="userSpaceOnUse">
              <stop stopColor="#38BDF8" stopOpacity="0.2" />
              <stop offset="0.45" stopColor="#A855F7" stopOpacity="0.85" />
              <stop offset="0.8" stopColor="#22D3EE" stopOpacity="0.75" />
              <stop offset="1" stopColor="#E5C878" stopOpacity="0.4" />
            </linearGradient>
            <linearGradient id="communityHeroWave2" x1="0" y1="260" x2="1200" y2="260" gradientUnits="userSpaceOnUse">
              <stop stopColor="#22D3EE" stopOpacity="0.1" />
              <stop offset="0.5" stopColor="#E5C878" stopOpacity="0.65" />
              <stop offset="1" stopColor="#818CF8" stopOpacity="0.2" />
            </linearGradient>
          </defs>
        </svg>

        <div className="relative z-10 mx-auto max-w-6xl px-6">
          {/* Top utility bar: Admin shortcut + Surface theme toggle */}
          <div className="mb-10 flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1.5 backdrop-blur-md">
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-full bg-gradient-to-r from-[#38BDF8] via-[#A855F7] to-[#E5C878]"
              />
              <span className="wq-mono bg-gradient-to-r from-[#7DD3FC] via-[#C4B5FD] to-[#F0D78C] bg-clip-text text-xs font-semibold uppercase tracking-[0.18em] text-transparent">
                {tx('QUANTA · COMMUNITY')}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {data.viewer?.admin && (
                <Link
                  href="/community/manage"
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#E5C878]/40 bg-[#E5C878]/12 px-3.5 py-1.5 text-xs font-semibold text-[#F5DFA0] transition hover:bg-[#E5C878]/22"
                >
                  <Settings className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{tx('Manage community')}</span>
                </Link>
              )}

              <div
                role="group"
                aria-label={tx('Page theme')}
                className="inline-flex items-center rounded-full border border-white/15 bg-white/[0.06] p-0.5 backdrop-blur-md"
              >
                <button
                  type="button"
                  onClick={() => toggleSurface('light')}
                  aria-pressed={!isDark}
                  className={cn(
                    'inline-flex min-h-[30px] items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition',
                    !isDark
                      ? 'bg-white text-[#0A1929] shadow-xs'
                      : 'text-slate-300 hover:text-white',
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
                    'inline-flex min-h-[30px] items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition',
                    isDark
                      ? 'bg-[#1E293B] text-white shadow-xs ring-1 ring-white/20'
                      : 'text-slate-300 hover:text-white',
                  )}
                >
                  <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{tx('Dark')}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Centerpiece Hero Copy */}
          <div className="mx-auto max-w-3xl text-center">
            <h1 className="wq-serif text-4xl font-normal leading-[1.12] tracking-tight text-white sm:text-5xl lg:text-[3.5rem]">
              {tx('Beyond the Classroom.')}{' '}
              <span className="bg-gradient-to-r from-[#7DD3FC] via-[#C4B5FD] to-[#F0D78C] bg-clip-text text-transparent">
                {tx('Beyond Graduation.')}
              </span>
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-slate-300 sm:text-xl">
              {tx('Connecting curious minds to explore, collaborate and shape the future.')}
            </p>

            {/* Interdisciplinary domain pills */}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
              {[
                tx('Science'),
                tx('Artificial Intelligence'),
                tx('Finance'),
                tx('Business'),
                tx('Research & Innovation'),
              ].map((pill) => (
                <span
                  key={pill}
                  className="rounded-full border border-white/12 bg-white/[0.04] px-3 py-1 text-xs font-medium text-slate-200/90 backdrop-blur-xs"
                >
                  {pill}
                </span>
              ))}
            </div>

            {/* Hero Actions */}
            <div className="mt-10 flex flex-col items-center justify-center gap-3.5 sm:flex-row">
              <a
                href="#join-community"
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#38BDF8] via-[#6366F1] to-[#8B5CF6] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7DD3FC]"
              >
                <span>{tx('Join the Community')}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
              {event && (
                <a
                  href="#featured-gathering"
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/[0.06] px-6 py-3 text-sm font-semibold text-white backdrop-blur-md transition hover:border-white/35 hover:bg-white/[0.12] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7DD3FC]"
                >
                  <Calendar className="h-4 w-4 text-[#7DD3FC]" aria-hidden="true" />
                  <span>{pickBilingual(event.cardTitleEn, event.cardTitleFr, lang)}</span>
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          B. COMMUNITY VISION + READING CLUB BRIDGE
         ===================================================================== */}
      <section className="mx-auto max-w-6xl px-6 py-16 sm:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <p
            className={cn(
              'wq-mono text-xs font-semibold uppercase tracking-[0.18em]',
              isDark ? 'text-[#7DD3FC]' : 'text-[#2563EB]',
            )}
          >
            {tx('Community Vision')}
          </p>
          <h2 className="wq-serif mt-2 text-3xl font-normal tracking-tight sm:text-4xl">
            {tx('An emerging intellectual & professional ecosystem')}
          </h2>
          <p className={cn('mt-3 text-sm leading-relaxed sm:text-base', mutedText)}>
            {tx(
              'Designed for curious students, graduates and builders who want conversations and collaborations to continue well beyond a single course.',
            )}
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visionPillars.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className={cn(
                  'rounded-2xl border p-6 transition-all duration-200',
                  cardSurface,
                  isDark
                    ? 'hover:border-[#38BDF8]/35'
                    : 'hover:border-[#4A90E2]/45 hover:shadow-md',
                )}
              >
                <div
                  className={cn(
                    'mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl',
                    isDark
                      ? 'bg-gradient-to-br from-[#38BDF8]/18 via-[#8B5CF6]/18 to-[#E5C878]/15 text-[#7DD3FC]'
                      : 'bg-gradient-to-br from-sky-50 via-indigo-50 to-amber-50 text-[#2563EB] ring-1 ring-indigo-100',
                  )}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="text-base font-semibold">{pillar.title}</h3>
                <p className={cn('mt-2 text-sm leading-relaxed', mutedText)}>{pillar.body}</p>
              </div>
            );
          })}
        </div>

        {/* Bridge to Quanta Reading Club */}
        <div
          className={cn(
            'mt-8 flex flex-col justify-between gap-4 rounded-2xl border p-5 sm:flex-row sm:items-center sm:px-7',
            cardSurface,
          )}
        >
          <div className="flex items-start gap-3.5">
            <div
              className={cn(
                'mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
                isDark ? 'bg-white/8 text-[#E5C878]' : 'bg-amber-50 text-[#B78917]',
              )}
            >
              <BookOpen className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-sm font-semibold">
                {tx('Looking for our biweekly paper reading sessions?')}
              </h3>
              <p className={cn('mt-0.5 text-xs sm:text-sm', mutedText)}>
                {tx(
                  'Explore Quanta Reading Club tracks in Applied AI, Quantitative Finance, Neuroscience & Markets, and Quantum Software.',
                )}
              </p>
            </div>
          </div>
          <Link
            href="/reading-club"
            className={cn(
              'inline-flex min-h-[40px] shrink-0 items-center gap-1.5 self-start rounded-xl border px-4 py-2 text-xs font-semibold transition sm:self-auto',
              isDark
                ? 'border-white/20 bg-white/6 text-white hover:bg-white/12'
                : 'border-slate-300 bg-slate-50 text-[#0A1929] hover:bg-slate-100',
            )}
          >
            <span>{tx('Explore Reading Club')}</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* =====================================================================
          C. FEATURED GATHERING & D. INTERACTIVE AVAILABILITY POLL
         ===================================================================== */}
      {event && (
        <section
          id="featured-gathering"
          className={cn(
            'scroll-mt-24 border-y py-16 sm:py-20',
            isDark
              ? 'border-white/10 bg-[#09172B]/80'
              : 'border-slate-200/80 bg-gradient-to-b from-white via-[#F8FAFF] to-[#F3F6FC]',
          )}
        >
          <div className="mx-auto max-w-6xl px-6">
            <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
              {/* C. Featured Gathering Card (5 cols) */}
              <div className="lg:col-span-5">
                <div className={cn('wq-holo-card', !isDark && 'wq-holo-card-light')}>
                  <div className="wq-holo-surface p-6 text-white sm:p-8">
                    <div className="wq-holo-aurora" aria-hidden="true" />
                    <div className="wq-holo-sheen" aria-hidden="true" />

                    <div className="relative z-10">
                      <div className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.07] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#7DD3FC]">
                        <Sparkles className="h-3 w-3" aria-hidden="true" />
                        <span>{tx('Featured Gathering')}</span>
                      </div>

                      <h2 className="wq-serif mt-4 text-2xl font-normal leading-snug text-white sm:text-3xl">
                        {pickBilingual(event.eventTitleEn, event.eventTitleFr, lang)}
                      </h2>

                      {pickBilingual(event.eventSubtitleEn, event.eventSubtitleFr, lang) && (
                        <p className="mt-1.5 text-base font-medium text-sky-200">
                          {pickBilingual(event.eventSubtitleEn, event.eventSubtitleFr, lang)}
                        </p>
                      )}

                      {pickBilingual(event.eventDescriptionEn, event.eventDescriptionFr, lang) && (
                        <p className="mt-4 text-sm leading-relaxed text-slate-200/90">
                          {pickBilingual(event.eventDescriptionEn, event.eventDescriptionFr, lang)}
                        </p>
                      )}

                      <dl className="mt-6 space-y-3 border-t border-white/12 pt-5 text-sm">
                        <div className="flex items-start justify-between gap-3">
                          <dt className="flex items-center gap-2 text-slate-300">
                            <MapPin className="h-4 w-4 text-[#7DD3FC]" aria-hidden="true" />
                            <span>{tx('Location')}</span>
                          </dt>
                          <dd className="font-semibold text-white">
                            {pickBilingual(event.locationEn, event.locationFr, lang)}
                          </dd>
                        </div>

                        <div className="flex items-start justify-between gap-3">
                          <dt className="flex items-center gap-2 text-slate-300">
                            <Compass className="h-4 w-4 text-[#C4B5FD]" aria-hidden="true" />
                            <span>{tx('Participation')}</span>
                          </dt>
                          <dd className="font-semibold text-white">
                            {pickBilingual(event.participationEn, event.participationFr, lang)}
                          </dd>
                        </div>

                        <div className="flex items-start justify-between gap-3">
                          <dt className="flex items-center gap-2 text-slate-300">
                            <Calendar className="h-4 w-4 text-[#E5C878]" aria-hidden="true" />
                            <span>{tx('Date')}</span>
                          </dt>
                          <dd className="text-right font-semibold">
                            {confirmedDate ? (
                              <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-400/20 px-2 py-0.5 text-emerald-200 ring-1 ring-emerald-300/30">
                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                {confirmedDate}
                              </span>
                            ) : (
                              <span className="text-[#F0D78C]">
                                {tx('To be determined collectively')}
                              </span>
                            )}
                          </dd>
                        </div>
                      </dl>
                    </div>
                  </div>
                </div>
              </div>

              {/* D. Interactive Availability Poll (7 cols) */}
              <div className="lg:col-span-7">
                <div className={cn('rounded-2xl border p-6 sm:p-8', cardSurface)}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p
                        className={cn(
                          'wq-mono text-xs font-semibold uppercase tracking-[0.16em]',
                          isDark ? 'text-[#7DD3FC]' : 'text-[#2563EB]',
                        )}
                      >
                        {tx('Availability Poll')}
                      </p>
                      <h3 className="wq-serif mt-1 text-2xl font-normal">
                        {tx('Help choose the gathering date')}
                      </h3>
                    </div>

                    <span
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold',
                        event.pollOpen
                          ? isDark
                            ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/30'
                            : 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200'
                          : isDark
                            ? 'bg-slate-700/60 text-slate-300'
                            : 'bg-slate-100 text-slate-700',
                      )}
                    >
                      {event.pollOpen ? tx('Poll open') : tx('Poll closed')}
                    </span>
                  </div>

                  {confirmedDate && (
                    <div
                      className={cn(
                        'mt-4 flex items-start gap-3 rounded-xl border p-4 text-sm',
                        isDark
                          ? 'border-emerald-400/30 bg-emerald-500/10 text-emerald-100'
                          : 'border-emerald-200 bg-emerald-50 text-emerald-950',
                      )}
                    >
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500" aria-hidden="true" />
                      <div>
                        <p className="font-semibold">{tx('Confirmed gathering date')}</p>
                        <p className="mt-0.5">{confirmedDate}</p>
                      </div>
                    </div>
                  )}

                  {event.pollOpen ? (
                    pollSavedAt && pollSummary && !isEditingPoll ? (
                      /* ── Post-Vote Results View: Percentage Bars + "Change my vote" ── */
                      <div className="mt-5 space-y-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className={cn('inline-flex items-center gap-1.5 text-xs font-medium', mutedText)}>
                            <BarChart3 className="h-3.5 w-3.5 text-[#38BDF8]" aria-hidden="true" />
                            <span>{tx('Share of participants available for each slot')}</span>
                          </p>
                        </div>

                        <div className="space-y-2.5" role="list" aria-label={tx('Availability Poll Results')}>
                          {event.pollOptions.map((opt) => {
                            const label = pickBilingual(opt.labelEn, opt.labelFr, lang);
                            const isMine = savedSlots.includes(opt.id);
                            const share = pollSummary.shares.find((s) => s.optionId === opt.id);
                            const pct = share?.percentage ?? 0;
                            const isLeading = Boolean(share?.isLeading);

                            return (
                              <div
                                key={opt.id}
                                role="listitem"
                                className={cn(
                                  'rounded-xl border px-4 py-3.5 transition',
                                  isMine
                                    ? isDark
                                      ? 'border-[#38BDF8]/60 bg-[#38BDF8]/10'
                                      : 'border-[#2563EB]/50 bg-blue-50/55'
                                    : isDark
                                      ? 'border-white/10 bg-white/[0.03]'
                                      : 'border-slate-200 bg-slate-50/50',
                                )}
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                                  <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                                    {isMine ? (
                                      <span
                                        aria-hidden="true"
                                        className={cn(
                                          'inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-white',
                                          isDark ? 'bg-[#38BDF8] text-[#061121]' : 'bg-[#2563EB]',
                                        )}
                                      >
                                        <Check className="h-3 w-3 stroke-[2.75]" />
                                      </span>
                                    ) : (
                                      <span
                                        aria-hidden="true"
                                        className={cn(
                                          'inline-block h-2 w-2 shrink-0 rounded-full',
                                          isDark ? 'bg-white/25' : 'bg-slate-300',
                                        )}
                                      />
                                    )}
                                    <span className={cn('font-medium', isMine && 'font-semibold')}>
                                      {label}
                                    </span>
                                    {isMine && (
                                      <span
                                        className={cn(
                                          'rounded-full px-2 py-0.5 text-[10.5px] font-semibold',
                                          isDark
                                            ? 'bg-[#38BDF8]/20 text-[#7DD3FC]'
                                            : 'bg-blue-100 text-[#1D4ED8]',
                                        )}
                                      >
                                        {tx('Your choice')}
                                      </span>
                                    )}
                                    {isLeading && (
                                      <span
                                        className={cn(
                                          'rounded-full px-2 py-0.5 text-[10.5px] font-semibold',
                                          isDark
                                            ? 'bg-violet-400/20 text-violet-200'
                                            : 'bg-indigo-100 text-indigo-800',
                                        )}
                                      >
                                        {tx('Most popular')}
                                      </span>
                                    )}
                                  </div>

                                  <span className="wq-mono shrink-0 text-xs font-semibold sm:text-sm">
                                    {pct}%
                                  </span>
                                </div>

                                <div
                                  role="progressbar"
                                  aria-label={label}
                                  aria-valuenow={pct}
                                  aria-valuemin={0}
                                  aria-valuemax={100}
                                  className={cn(
                                    'mt-2.5 h-2 w-full overflow-hidden rounded-full',
                                    isDark ? 'bg-white/10' : 'bg-slate-200/80',
                                  )}
                                >
                                  <div
                                    className={cn(
                                      'h-full rounded-full transition-all duration-500 ease-out motion-reduce:transition-none',
                                      opt.isNone
                                        ? isDark
                                          ? 'bg-slate-400/80'
                                          : 'bg-slate-400'
                                        : isMine
                                          ? 'bg-gradient-to-r from-[#38BDF8] via-[#6366F1] to-[#8B5CF6]'
                                          : isDark
                                            ? 'bg-gradient-to-r from-[#38BDF8]/65 to-[#8B5CF6]/65'
                                            : 'bg-gradient-to-r from-[#60A5FA] to-[#818CF8]',
                                    )}
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        <div
                          role="status"
                          className={cn(
                            'flex items-start gap-2.5 rounded-xl border px-4 py-3 text-xs leading-relaxed',
                            isDark
                              ? 'border-emerald-400/30 bg-emerald-500/10 text-emerald-100'
                              : 'border-emerald-200 bg-emerald-50 text-emerald-900',
                          )}
                        >
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" aria-hidden="true" />
                          <div>
                            <p className="font-semibold">
                              {pollJustSaved
                                ? tx('Availability saved — thank you!')
                                : tx('Your availability is recorded.')}
                            </p>
                            <p className="mt-0.5 opacity-90">
                              {tx(
                                'Plans changed? Click “Change my vote” below at any time to modify your selection.',
                              )}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                          <span className={cn('inline-flex items-center gap-1.5 text-xs', subtleText)}>
                            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                            {tx('Private response · never shown publicly')}
                          </span>

                          <button
                            type="button"
                            onClick={() => {
                              setSelectedSlots(savedSlots);
                              setPollError(null);
                              setPollJustSaved(false);
                              setIsEditingPoll(true);
                            }}
                            className={cn(
                              'inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition sm:text-sm',
                              isDark
                                ? 'border-[#38BDF8]/45 bg-[#38BDF8]/12 text-[#7DD3FC] hover:bg-[#38BDF8]/22'
                                : 'border-[#2563EB]/35 bg-blue-50/80 text-[#1D4ED8] hover:bg-blue-100/80',
                            )}
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{tx('Change my vote')}</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      /* ── Voting / Editing Mode ───────────────────────────────────── */
                      <form onSubmit={handlePollSubmit} className="mt-5 space-y-5">
                        <p className={cn('text-sm', mutedText)}>
                          {pollSavedAt
                            ? tx('Adjust the time slots that work for you, then save your updated vote.')
                            : tx(
                                'Select all time slots that work for you. Individual responses remain private and are only seen by Quanta Foundry organisers.',
                              )}
                        </p>

                        {/* Multi-select slot options */}
                        <fieldset className="space-y-2.5">
                          <legend className="sr-only">{tx('Available time slots')}</legend>
                          {event.pollOptions.map((opt) => {
                            const checked = selectedSlots.includes(opt.id);
                            const label = pickBilingual(opt.labelEn, opt.labelFr, lang);
                            const knownPct = pollSavedAt
                              ? pollSummary?.shares.find((s) => s.optionId === opt.id)?.percentage
                              : undefined;
                            return (
                              <label
                                key={opt.id}
                                className={cn(
                                  'flex min-h-[50px] cursor-pointer items-center gap-3.5 rounded-xl border px-4 py-3 text-sm font-medium transition',
                                  checked
                                    ? isDark
                                      ? 'border-[#38BDF8] bg-[#38BDF8]/12 text-white shadow-xs'
                                      : 'border-[#2563EB] bg-blue-50/70 text-[#0A1929] shadow-xs'
                                    : isDark
                                      ? 'border-white/12 bg-white/[0.03] text-slate-200 hover:border-white/25 hover:bg-white/[0.06]'
                                      : 'border-slate-200 bg-slate-50/60 text-slate-800 hover:border-slate-300 hover:bg-white',
                                )}
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() =>
                                    setSelectedSlots((prev) =>
                                      togglePollOption(opt.id, prev, event.pollOptions),
                                    )
                                  }
                                  className="h-4 w-4 rounded border-slate-400 text-[#2563EB] focus:ring-[#2563EB]"
                                />
                                <span className="flex-1">{label}</span>
                                {opt.isNone && (
                                  <span className={cn('text-xs font-normal', subtleText)}>
                                    {tx('Exclusive option')}
                                  </span>
                                )}
                                {typeof knownPct === 'number' && (
                                  <span className={cn('wq-mono text-xs font-semibold', subtleText)}>
                                    {knownPct}%
                                  </span>
                                )}
                              </label>
                            );
                          })}
                        </fieldset>

                        {/* Identity: automatic for Workspace Q users, compact inputs for guests */}
                        {data.viewer ? (
                          <div
                            className={cn(
                              'flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs',
                              isDark
                                ? 'border-white/10 bg-white/[0.03] text-slate-300'
                                : 'border-slate-200 bg-slate-50 text-slate-600',
                            )}
                          >
                            <ShieldCheck className="h-4 w-4 shrink-0 text-[#38BDF8]" aria-hidden="true" />
                            <span>
                              {tx('Signed in as {name} ({email})', {
                                name: data.viewer.name || data.viewer.email.split('@')[0],
                                email: data.viewer.email,
                              })}
                            </span>
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div>
                              <label
                                htmlFor="poll-name"
                                className="mb-1 block text-xs font-semibold"
                              >
                                {tx('Your name')} <span className="text-rose-500">*</span>
                              </label>
                              <input
                                id="poll-name"
                                type="text"
                                required
                                maxLength={160}
                                value={pollName}
                                onChange={(e) => setPollName(e.target.value)}
                                placeholder={tx('First and last name')}
                                className={cn(
                                  'w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none transition',
                                  inputBase,
                                )}
                              />
                            </div>
                            <div>
                              <label
                                htmlFor="poll-email"
                                className="mb-1 block text-xs font-semibold"
                              >
                                {tx('Email address')} <span className="text-rose-500">*</span>
                              </label>
                              <input
                                id="poll-email"
                                type="email"
                                required
                                maxLength={254}
                                value={pollEmail}
                                onChange={(e) => setPollEmail(e.target.value)}
                                placeholder="you@university.edu"
                                className={cn(
                                  'w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none transition',
                                  inputBase,
                                )}
                              />
                            </div>
                          </div>
                        )}

                        {pollError && (
                          <p
                            role="alert"
                            className={cn(
                              'rounded-xl border px-3.5 py-2.5 text-xs font-medium',
                              isDark
                                ? 'border-rose-400/30 bg-rose-500/12 text-rose-200'
                                : 'border-rose-200 bg-rose-50 text-rose-800',
                            )}
                          >
                            {pollError}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                          <span className={cn('inline-flex items-center gap-1.5 text-xs', subtleText)}>
                            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                            {tx('Private response · never shown publicly')}
                          </span>

                          <div className="flex flex-wrap items-center gap-2">
                            {pollSavedAt && pollSummary && (
                              <button
                                type="button"
                                disabled={pollPending}
                                onClick={() => {
                                  setSelectedSlots(savedSlots);
                                  setPollError(null);
                                  setIsEditingPoll(false);
                                }}
                                className={cn(
                                  'inline-flex min-h-[44px] items-center justify-center rounded-xl border px-4 py-2 text-xs font-semibold transition sm:text-sm',
                                  isDark
                                    ? 'border-white/15 text-slate-300 hover:bg-white/[0.06]'
                                    : 'border-slate-300 text-slate-700 hover:bg-slate-100',
                                )}
                              >
                                {tx('Cancel')}
                              </button>
                            )}

                            <button
                              type="submit"
                              disabled={pollPending}
                              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#2563EB] to-[#6366F1] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:brightness-110 disabled:opacity-60"
                            >
                              <Check className="h-4 w-4" aria-hidden="true" />
                              <span>
                                {pollPending
                                  ? tx('Saving…')
                                  : pollSavedAt
                                    ? tx('Save updated vote')
                                    : tx('Submit availability')}
                              </span>
                            </button>
                          </div>
                        </div>
                      </form>
                    )
                  ) : (
                    <div className="mt-5 space-y-4">
                      <p className={cn('text-sm leading-relaxed', mutedText)}>
                        {tx(
                          'Thank you to everyone who shared their availability. Voting for this gathering has closed.',
                        )}
                      </p>
                      {pollSummary ? (
                        <div className="space-y-2.5" role="list" aria-label={tx('Availability Poll Results')}>
                          {event.pollOptions.map((opt) => {
                            const label = pickBilingual(opt.labelEn, opt.labelFr, lang);
                            const isMine = savedSlots.includes(opt.id);
                            const share = pollSummary.shares.find((s) => s.optionId === opt.id);
                            const pct = share?.percentage ?? 0;
                            return (
                              <div
                                key={opt.id}
                                role="listitem"
                                className={cn(
                                  'rounded-xl border px-4 py-3',
                                  isMine
                                    ? isDark
                                      ? 'border-[#38BDF8]/50 bg-[#38BDF8]/10'
                                      : 'border-[#2563EB]/40 bg-blue-50/50'
                                    : isDark
                                      ? 'border-white/10 bg-white/[0.03]'
                                      : 'border-slate-200 bg-slate-50/60',
                                )}
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
                                  <span className="flex flex-wrap items-center gap-2 font-medium">
                                    <span>{label}</span>
                                    {isMine && (
                                      <span
                                        className={cn(
                                          'rounded-full px-2 py-0.5 text-[10.5px] font-semibold',
                                          isDark
                                            ? 'bg-[#38BDF8]/20 text-[#7DD3FC]'
                                            : 'bg-blue-100 text-[#1D4ED8]',
                                        )}
                                      >
                                        {tx('Your choice')}
                                      </span>
                                    )}
                                  </span>
                                  <span className="wq-mono font-semibold">{pct}%</span>
                                </div>
                                <div
                                  className={cn(
                                    'mt-2 h-2 w-full overflow-hidden rounded-full',
                                    isDark ? 'bg-white/10' : 'bg-slate-200/80',
                                  )}
                                >
                                  <div
                                    className={cn(
                                      'h-full rounded-full',
                                      opt.isNone
                                        ? 'bg-slate-400'
                                        : 'bg-gradient-to-r from-[#38BDF8] to-[#8B5CF6]',
                                    )}
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        savedSlots.length > 0 && (
                          <div
                            className={cn(
                              'rounded-xl border p-3.5 text-xs',
                              isDark
                                ? 'border-white/10 bg-white/[0.04]'
                                : 'border-slate-200 bg-slate-50',
                            )}
                          >
                            <p className="font-semibold">{tx('Your recorded selection:')}</p>
                            <ul className="mt-1.5 list-inside list-disc space-y-0.5">
                              {event.pollOptions
                                .filter((o) => savedSlots.includes(o.id))
                                .map((o) => (
                                  <li key={o.id}>{pickBilingual(o.labelEn, o.labelFr, lang)}</li>
                                ))}
                            </ul>
                          </div>
                        )
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* =====================================================================
          E. JOIN THE COMMUNITY (GDPR-Compliant Voluntary Registration)
         ===================================================================== */}
      <section id="join-community" className="mx-auto max-w-3xl scroll-mt-24 px-6 py-16 sm:py-24">
        <div className="text-center">
          <p
            className={cn(
              'wq-mono text-xs font-semibold uppercase tracking-[0.18em]',
              isDark ? 'text-[#7DD3FC]' : 'text-[#2563EB]',
            )}
          >
            {tx('Join the Community')}
          </p>
          <h2 className="wq-serif mt-2 text-3xl font-normal tracking-tight sm:text-4xl">
            {tx('Stay connected beyond graduation')}
          </h2>
          <p className={cn('mx-auto mt-3 max-w-xl text-sm leading-relaxed sm:text-base', mutedText)}>
            {tx(
              'Register to join the Quanta Community network. Participation is completely voluntary and independent of academic coursework or assessment.',
            )}
          </p>
        </div>

        <div className={cn('mt-10 rounded-2xl border p-6 sm:p-9', cardSurface)}>
          {data.viewer && (
            <div
              className={cn(
                'mb-6 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-3 text-xs',
                isDark
                  ? 'border-[#38BDF8]/25 bg-[#38BDF8]/10 text-sky-100'
                  : 'border-blue-200 bg-blue-50/75 text-blue-950',
              )}
            >
              <span className="inline-flex items-center gap-2 font-medium">
                <Sparkles className="h-4 w-4 text-[#38BDF8]" aria-hidden="true" />
                {tx('Prefilled from your Workspace Q account ({email}).', {
                  email: data.viewer.email,
                })}
              </span>
            </div>
          )}

          {withdrawDone && (
            <div
              role="status"
              className={cn(
                'mb-6 rounded-xl border px-4 py-3 text-xs font-medium',
                isDark
                  ? 'border-amber-400/30 bg-amber-500/10 text-amber-100'
                  : 'border-amber-200 bg-amber-50 text-amber-900',
              )}
            >
              {tx('Your Quanta Community registration and poll responses have been deleted.')}
            </div>
          )}

          <form onSubmit={handleRegistrationSubmit} className="space-y-5">
            {/* First & Last Name */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="cm-first-name" className="mb-1.5 block text-xs font-semibold">
                  {tx('First name')} <span className="text-rose-500">*</span>
                </label>
                <input
                  id="cm-first-name"
                  type="text"
                  required
                  maxLength={80}
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder={tx('e.g. Marie')}
                  className={cn(
                    'w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none transition',
                    inputBase,
                  )}
                />
              </div>

              <div>
                <label htmlFor="cm-last-name" className="mb-1.5 block text-xs font-semibold">
                  {tx('Last name')} <span className="text-rose-500">*</span>
                </label>
                <input
                  id="cm-last-name"
                  type="text"
                  required
                  maxLength={80}
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder={tx('e.g. Curie')}
                  className={cn(
                    'w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none transition',
                    inputBase,
                  )}
                />
              </div>
            </div>

            {/* Email Address */}
            <div>
              <label htmlFor="cm-email" className="mb-1.5 block text-xs font-semibold">
                {tx('Email address')} <span className="text-rose-500">*</span>
              </label>
              <input
                id="cm-email"
                type="email"
                required
                maxLength={254}
                readOnly={Boolean(data.viewer)}
                value={data.viewer ? data.viewer.email : regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                placeholder="you@example.com"
                className={cn(
                  'w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none transition',
                  inputBase,
                  data.viewer && 'cursor-not-allowed opacity-80',
                )}
              />
            </div>

            {/* Academic Institution or Professional Affiliation */}
            <div>
              <label htmlFor="cm-affiliation" className="mb-1.5 block text-xs font-semibold">
                {tx('Academic institution or professional affiliation')}{' '}
                <span className="text-rose-500">*</span>
              </label>
              <input
                id="cm-affiliation"
                type="text"
                required
                maxLength={160}
                value={affiliation}
                onChange={(e) => setAffiliation(e.target.value)}
                placeholder={tx('University, grande école, research lab, or company')}
                className={cn(
                  'w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none transition',
                  inputBase,
                )}
              />
            </div>

            {/* Areas of Interest (Optional) */}
            <div>
              <span className="mb-2 block text-xs font-semibold">
                {tx('Areas of interest')}{' '}
                <span className={cn('font-normal', subtleText)}>({tx('optional')})</span>
              </span>
              <div className="flex flex-wrap gap-2">
                {COMMUNITY_INTEREST_AREAS.map((area) => {
                  const active = selectedInterests.includes(area.labelEn);
                  const display = lang === 'fr' ? area.labelFr : area.labelEn;
                  return (
                    <button
                      key={area.id}
                      type="button"
                      onClick={() => toggleInterestChip(area.labelEn)}
                      aria-pressed={active}
                      className={cn(
                        'inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition',
                        active
                          ? isDark
                            ? 'border-[#38BDF8] bg-[#38BDF8]/18 text-white'
                            : 'border-[#2563EB] bg-[#2563EB] text-white'
                          : isDark
                            ? 'border-white/15 bg-white/[0.03] text-slate-300 hover:border-white/30'
                            : 'border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100',
                      )}
                    >
                      {active && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                      <span>{display}</span>
                    </button>
                  );
                })}
              </div>

              <input
                type="text"
                maxLength={160}
                value={customInterests}
                onChange={(e) => setCustomInterests(e.target.value)}
                aria-label={tx('Other areas of interest')}
                placeholder={tx('Other topics (optional, comma-separated)')}
                className={cn(
                  'mt-3 w-full rounded-xl border px-3.5 py-2 text-xs outline-none transition',
                  inputBase,
                )}
              />
            </div>

            {/* GDPR Explicit Consent Checkbox (never pre-ticked) */}
            <div
              className={cn(
                'rounded-xl border p-4',
                isDark
                  ? 'border-white/12 bg-white/[0.03]'
                  : 'border-slate-200 bg-slate-50/80',
              )}
            >
              <label className="flex cursor-pointer items-start gap-3 text-xs leading-relaxed">
                <input
                  type="checkbox"
                  checked={inviteConsent}
                  onChange={(e) => setInviteConsent(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-400 text-[#2563EB] focus:ring-[#2563EB]"
                />
                <span className={mutedText}>
                  <strong className={isDark ? 'text-white' : 'text-[#0A1929]'}>
                    {tx('Consent to receive future community invitations.')}
                  </strong>{' '}
                  {tx(
                    'I agree to receive email invitations and updates about Quanta Community gatherings and initiatives. You may update or withdraw this consent at any time.',
                  )}
                </span>
              </label>
              <p className={cn('mt-2.5 pl-7 text-[11px]', subtleText)}>
                {tx('Your personal details are never displayed publicly. Read our')}{' '}
                <Link
                  href="/privacy"
                  className={cn(
                    'font-medium underline underline-offset-2',
                    isDark ? 'text-[#7DD3FC]' : 'text-[#2563EB]',
                  )}
                >
                  {tx('Privacy Policy')}
                </Link>
                .
              </p>
            </div>

            {regError && (
              <p
                role="alert"
                className={cn(
                  'rounded-xl border px-4 py-3 text-xs font-medium',
                  isDark
                    ? 'border-rose-400/30 bg-rose-500/12 text-rose-200'
                    : 'border-rose-200 bg-rose-50 text-rose-800',
                )}
              >
                {regError}
              </p>
            )}

            {regSavedAt && (
              <div
                role="status"
                className={cn(
                  'flex items-start gap-3 rounded-xl border px-4 py-3.5 text-xs leading-relaxed',
                  isDark
                    ? 'border-emerald-400/30 bg-emerald-500/10 text-emerald-100'
                    : 'border-emerald-200 bg-emerald-50 text-emerald-950',
                )}
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" aria-hidden="true" />
                <div>
                  <p className="font-semibold">
                    {regJustSaved
                      ? tx('Welcome to Quanta Community — your registration is saved.')
                      : tx('You are registered with Quanta Community.')}
                  </p>
                  <p className="mt-0.5 opacity-90">
                    {inviteConsent
                      ? tx('Email invitation consent: active.')
                      : tx('Email invitation consent: not opted in (you can tick the box above anytime to receive invitations).')}
                  </p>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              {regSavedAt || pollSavedAt ? (
                !confirmWithdraw ? (
                  <button
                    type="button"
                    onClick={() => setConfirmWithdraw(true)}
                    className={cn(
                      'inline-flex items-center gap-1.5 text-xs font-medium underline-offset-2 hover:underline',
                      subtleText,
                    )}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{tx('Withdraw & erase my community data')}</span>
                  </button>
                ) : (
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold text-rose-500">
                      {tx('Erase your registration and poll votes?')}
                    </span>
                    <button
                      type="button"
                      disabled={withdrawPending}
                      onClick={handleWithdraw}
                      className="rounded-lg bg-rose-600 px-2.5 py-1 font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                    >
                      {withdrawPending ? tx('Deleting…') : tx('Confirm')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmWithdraw(false)}
                      className={cn('rounded-lg px-2 py-1 font-medium', mutedText)}
                    >
                      {tx('Cancel')}
                    </button>
                  </div>
                )
              ) : (
                <span />
              )}

              <button
                type="submit"
                disabled={regPending}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#2563EB] via-[#4F46E5] to-[#7C3AED] px-6 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 transition hover:brightness-110 disabled:opacity-60"
              >
                <span>
                  {regPending
                    ? tx('Saving…')
                    : regSavedAt
                      ? tx('Update registration')
                      : tx('Join Quanta Community')}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </form>
        </div>
      </section>
    </div>
  );
}
