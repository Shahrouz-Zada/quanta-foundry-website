'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Sparkles, X } from 'lucide-react';
import {
  COMMUNITY_CARD_DISMISS_PREFIX,
  pickBilingual,
  type CommunityCardData,
} from '@/lib/community';
import { useTranslation, useTx } from '@/lib/i18n';
import { useTheme } from '@/lib/theme';
import { cn } from '@/lib/utils';

const DISMISS_SYNC_EVENT = 'wq:community-card-sync';

export default function CommunityHoloCard({
  card,
  className,
  showRestoreChip = false,
}: {
  card: CommunityCardData | null | undefined;
  className?: string;
  /** Shows a subtle pill to reopen the card after dismissal (used on My Studio dashboard) */
  showRestoreChip?: boolean;
}) {
  const { lang } = useTranslation();
  const tx = useTx();
  const { deepFocus } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  const storageKey = card ? `${COMMUNITY_CARD_DISMISS_PREFIX}${card.id}` : '';

  useEffect(() => {
    setMounted(true);
    if (!storageKey) return;
    const sync = () => {
      try {
        setDismissed(window.localStorage.getItem(storageKey) === '1');
      } catch {
        setDismissed(false);
      }
    };
    sync();
    window.addEventListener(DISMISS_SYNC_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(DISMISS_SYNC_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, [storageKey]);

  // Never render inside Deep Focus mode or when inactive
  if (!card || deepFocus) return null;

  const handleDismiss = () => {
    setDismissed(true);
    try {
      window.localStorage.setItem(storageKey, '1');
      window.dispatchEvent(new Event(DISMISS_SYNC_EVENT));
    } catch {
      // ignore storage errors
    }
  };

  const handleRestore = () => {
    setDismissed(false);
    try {
      window.localStorage.removeItem(storageKey);
      window.dispatchEvent(new Event(DISMISS_SYNC_EVENT));
    } catch {
      // ignore
    }
  };

  const eyebrow = pickBilingual(card.eyebrowEn, card.eyebrowFr, lang);
  const title = pickBilingual(card.titleEn, card.titleFr, lang);
  const subtitle = pickBilingual(card.subtitleEn, card.subtitleFr, lang);
  const tagline = pickBilingual(card.taglineEn, card.taglineFr, lang);
  const confirmedDate = pickBilingual(card.confirmedDateEn, card.confirmedDateFr, lang);
  const meta = confirmedDate || pickBilingual(card.metaEn, card.metaFr, lang);
  const cta = pickBilingual(card.ctaEn, card.ctaFr, lang);

  if (mounted && dismissed) {
    if (!showRestoreChip) return null;
    return (
      <div className="flex justify-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-3.5 py-1.5 text-xs text-slate-300 backdrop-blur-sm">
          <Sparkles className="h-3.5 w-3.5 text-[#7DD3FC]" aria-hidden="true" />
          <Link href="/community" className="font-semibold text-white hover:text-[#7DD3FC] transition-colors">
            {eyebrow}
          </Link>
          <span className="text-white/25" aria-hidden="true">·</span>
          <button
            type="button"
            onClick={handleRestore}
            className="text-slate-300 underline-offset-2 hover:text-white hover:underline"
          >
            {tx('Show card')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <aside
      aria-label={eyebrow}
      data-testid="community-holo-card"
      className={cn(
        'wq-holo-card group w-full sm:max-w-[310px] lg:w-[286px] shrink-0 text-left',
        className,
      )}
    >
      <div className="wq-holo-surface flex h-full min-h-[252px] flex-col justify-between p-5">
        {/* Holographic ambient layers */}
        <div className="wq-holo-aurora" aria-hidden="true" />
        <div className="wq-holo-sheen" aria-hidden="true" />

        {/* Subtle optical diffraction wave motif */}
        <svg
          aria-hidden="true"
          viewBox="0 0 220 220"
          fill="none"
          className="pointer-events-none absolute -right-8 -top-8 h-44 w-44 opacity-20"
        >
          <circle cx="130" cy="90" r="56" stroke="url(#wqHoloArc1)" strokeWidth="1" />
          <circle cx="130" cy="90" r="82" stroke="url(#wqHoloArc2)" strokeWidth="0.8" strokeDasharray="3 4" />
          <defs>
            <linearGradient id="wqHoloArc1" x1="60" y1="30" x2="190" y2="160" gradientUnits="userSpaceOnUse">
              <stop stopColor="#38BDF8" />
              <stop offset="0.5" stopColor="#A855F7" />
              <stop offset="1" stopColor="#E5C878" />
            </linearGradient>
            <linearGradient id="wqHoloArc2" x1="50" y1="20" x2="200" y2="170" gradientUnits="userSpaceOnUse">
              <stop stopColor="#22D3EE" />
              <stop offset="1" stopColor="#818CF8" />
            </linearGradient>
          </defs>
        </svg>

        {/* Dismiss button (z-20, separate from full-card link) */}
        <button
          type="button"
          onClick={handleDismiss}
          aria-label={tx('Dismiss community announcement')}
          title={tx('Dismiss')}
          className="absolute right-3 top-3 z-20 inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-white/[0.07] text-slate-300 backdrop-blur-md transition hover:border-white/30 hover:bg-white/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7DD3FC]"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>

        {/* Full-card clickable link */}
        <Link
          href="/community"
          className="relative z-10 flex h-full flex-1 flex-col justify-between rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7DD3FC]"
        >
          <div>
            <div className="inline-flex items-center gap-2 pr-8">
              <span
                aria-hidden="true"
                className="relative inline-flex h-2 w-2 shrink-0 items-center justify-center"
              >
                <span className="wq-holo-dot-halo absolute -inset-1 rounded-full bg-gradient-to-r from-[#38BDF8] via-[#A855F7] to-[#E5C878]" />
                <span className="relative h-1.5 w-1.5 rounded-full bg-gradient-to-r from-[#7DD3FC] via-[#C4B5FD] to-[#F0D78C] shadow-[0_0_8px_rgba(56,189,248,0.9)]" />
              </span>
              <span className="wq-mono wq-holo-eyebrow-text text-[10.5px] font-semibold uppercase tracking-[0.16em]">
                {eyebrow}
              </span>
            </div>

            <h3 className="wq-serif mt-3 text-[1.35rem] font-normal leading-snug tracking-tight text-white">
              {title}
            </h3>

            {subtitle && (
              <p className="mt-1 text-[13px] font-medium leading-snug text-sky-100/95">
                {subtitle}
              </p>
            )}

            {tagline && (
              <p className="mt-2.5 text-xs italic leading-relaxed text-slate-300/90">
                {tagline}
              </p>
            )}
          </div>

          <div className="mt-5 border-t border-white/10 pt-3.5">
            {meta && (
              <p className="wq-mono text-[11px] font-medium tracking-wide text-[#E8CFA0]">
                {meta}
              </p>
            )}
            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-white transition-colors group-hover:text-[#7DD3FC]">
                <span>{cta}</span>
                <ArrowUpRight
                  className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transform-none"
                  aria-hidden="true"
                />
              </span>
              <Sparkles className="h-3.5 w-3.5 text-[#C4B5FD]/80" aria-hidden="true" />
            </div>
          </div>
        </Link>
      </div>
    </aside>
  );
}
