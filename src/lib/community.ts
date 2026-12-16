// =============================================================================
// Quanta Community: pure types, bilingual helpers, availability-poll rules,
// GDPR registration validation, and CSV export formatting. No I/O.
// =============================================================================

import { z } from 'zod';
import type { SiteLang } from '@/lib/lang';

export const COMMUNITY_COOKIE = 'qf-community-token';
export const COMMUNITY_CARD_DISMISS_PREFIX = 'wq-community-card-dismissed:';

export const MAX_NAME_PART = 80;
export const MAX_AFFILIATION = 160;
export const MAX_INTERESTS = 12;
export const MAX_INTEREST_LEN = 60;
export const MAX_POLL_OPTIONS = 12;

export interface CommunityPollOption {
  id: string;
  labelEn: string;
  labelFr: string;
  isNone: boolean;
}

export interface PublicPollOptionShare {
  optionId: string;
  /** Percentage (0–100) of poll respondents available for this option */
  percentage: number;
  /** True for the most-selected date option(s) once at least 2 participants have voted */
  isLeading: boolean;
}

export interface PublicPollSummary {
  shares: PublicPollOptionShare[];
}

export interface CommunityCardData {
  id: string;
  slug: string;
  eyebrowEn: string;
  eyebrowFr: string;
  titleEn: string;
  titleFr: string;
  subtitleEn: string;
  subtitleFr: string;
  taglineEn: string;
  taglineFr: string;
  metaEn: string;
  metaFr: string;
  ctaEn: string;
  ctaFr: string;
  confirmedDateEn: string;
  confirmedDateFr: string;
}

export interface CommunityEventData {
  id: string;
  slug: string;
  published: boolean;
  cardActive: boolean;
  cardEyebrowEn: string;
  cardEyebrowFr: string;
  cardTitleEn: string;
  cardTitleFr: string;
  cardSubtitleEn: string;
  cardSubtitleFr: string;
  cardTaglineEn: string;
  cardTaglineFr: string;
  cardMetaEn: string;
  cardMetaFr: string;
  cardCtaEn: string;
  cardCtaFr: string;
  eventTitleEn: string;
  eventTitleFr: string;
  eventSubtitleEn: string;
  eventSubtitleFr: string;
  eventDescriptionEn: string;
  eventDescriptionFr: string;
  locationEn: string;
  locationFr: string;
  participationEn: string;
  participationFr: string;
  confirmedDateEn: string;
  confirmedDateFr: string;
  pollOpen: boolean;
  pollOptions: CommunityPollOption[];
  updatedAt: string;
}

export const COMMUNITY_INTEREST_AREAS = [
  { id: 'ai-ml', labelEn: 'AI & Machine Learning', labelFr: 'IA & apprentissage automatique' },
  { id: 'quant-finance', labelEn: 'Quantitative Finance', labelFr: 'Finance quantitative' },
  { id: 'science-research', labelEn: 'Science & Research', labelFr: 'Sciences & recherche' },
  { id: 'business-strategy', labelEn: 'Business & Strategy', labelFr: 'Business & stratégie' },
  { id: 'innovation-deeptech', labelEn: 'Innovation & Deep Tech', labelFr: 'Innovation & Deep Tech' },
  { id: 'careers-future', labelEn: 'Careers & Future of Work', labelFr: 'Carrières & futur du travail' },
] as const;

export const DEFAULT_POLL_OPTIONS: CommunityPollOption[] = [
  {
    id: '2027-01-20-wed',
    labelEn: 'Wednesday, 20 January 2027 — 18:00–20:30',
    labelFr: 'Mercredi 20 janvier 2027 — 18h00–20h30',
    isNone: false,
  },
  {
    id: '2027-01-21-thu',
    labelEn: 'Thursday, 21 January 2027 — 18:00–20:30',
    labelFr: 'Jeudi 21 janvier 2027 — 18h00–20h30',
    isNone: false,
  },
  {
    id: '2027-01-23-sat',
    labelEn: 'Saturday, 23 January 2027 — 15:00–18:00',
    labelFr: 'Samedi 23 janvier 2027 — 15h00–18h00',
    isNone: false,
  },
  {
    id: 'none',
    labelEn: 'None of these dates',
    labelFr: 'Aucune de ces dates',
    isNone: true,
  },
];

export const DEFAULT_COMMUNITY_EVENT: CommunityEventData = {
  id: 'cm_event_beyond_grad_2027',
  slug: 'beyond-graduation-2027',
  published: true,
  cardActive: true,
  cardEyebrowEn: 'QUANTA · COMMUNITY',
  cardEyebrowFr: 'QUANTA · COMMUNAUTÉ',
  cardTitleEn: 'Beyond Graduation',
  cardTitleFr: 'Beyond Graduation',
  cardSubtitleEn: 'AI, Careers & the Future of Work',
  cardSubtitleFr: 'IA, carrières & futur du travail',
  cardTaglineEn: 'New ideas. New connections. New possibilities.',
  cardTaglineFr: 'Nouvelles idées. Nouvelles rencontres. Nouvelles perspectives.',
  cardMetaEn: 'January 2027 · Paris',
  cardMetaFr: 'Janvier 2027 · Paris',
  cardCtaEn: 'Discover & Join',
  cardCtaFr: 'Découvrir & rejoindre',
  eventTitleEn: 'Beyond Graduation — 2027 Edition',
  eventTitleFr: 'Beyond Graduation — Édition 2027',
  eventSubtitleEn: 'AI, Careers & the Future of Work',
  eventSubtitleFr: 'IA, carrières & futur du travail',
  eventDescriptionEn:
    'An informal gathering combining a short presentation, open discussions, interactive challenges and networking.',
  eventDescriptionFr:
    'Une rencontre conviviale mêlant courte présentation, échanges ouverts, défis interactifs et networking.',
  locationEn: 'Paris',
  locationFr: 'Paris',
  participationEn: 'Free',
  participationFr: 'Gratuit',
  confirmedDateEn: '',
  confirmedDateFr: '',
  pollOpen: true,
  pollOptions: DEFAULT_POLL_OPTIONS,
  updatedAt: '2026-12-15T10:00:00.000Z',
};

/** Returns French text when lang === 'fr' and non-empty, otherwise falls back to English. */
export function pickBilingual(en: string, fr: string, lang: SiteLang): string {
  if (lang === 'fr' && fr.trim().length > 0) return fr.trim();
  return en.trim();
}

export const cleanCommunityEmail = (email: string): string => email.trim().toLowerCase();

export const isValidCommunityEmail = (email: string): boolean =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254;

/** Splits a full name into { firstName, lastName } for form prefill. */
export function splitFullName(fullName: string | null | undefined): { firstName: string; lastName: string } {
  const cleaned = (fullName ?? '').trim().replace(/\s+/g, ' ');
  if (!cleaned) return { firstName: '', lastName: '' };
  const idx = cleaned.indexOf(' ');
  if (idx === -1) return { firstName: cleaned, lastName: '' };
  return {
    firstName: cleaned.slice(0, idx).trim(),
    lastName: cleaned.slice(idx + 1).trim(),
  };
}

const pollOptionSchema = z.object({
  id: z.string().trim().min(1).max(64),
  labelEn: z.string().trim().min(1, 'Every poll option needs an English label.').max(160, 'A poll option label is too long.'),
  labelFr: z.string().trim().max(160, 'A poll option label is too long.').default(''),
  isNone: z.boolean().optional().default(false),
});

/** Parses stored JSON poll options safely. */
export function readPollOptions(raw: unknown): CommunityPollOption[] {
  if (!Array.isArray(raw)) return [];
  const out: CommunityPollOption[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    const parsed = pollOptionSchema.safeParse(item);
    if (!parsed.success) continue;
    if (seen.has(parsed.data.id)) continue;
    seen.add(parsed.data.id);
    out.push({
      id: parsed.data.id,
      labelEn: parsed.data.labelEn,
      labelFr: parsed.data.labelFr || parsed.data.labelEn,
      isNone: Boolean(parsed.data.isNone),
    });
  }
  return out;
}

/**
 * Interactive toggle helper for multi-select availability options where
 * "None of these dates" (`isNone: true`) is mutually exclusive with date slots.
 */
export function togglePollOption(
  clickedId: string,
  currentIds: string[],
  options: CommunityPollOption[],
): string[] {
  const target = options.find((o) => o.id === clickedId);
  if (!target) return currentIds;
  const active = new Set(currentIds.filter((id) => options.some((o) => o.id === id)));
  if (target.isNone) {
    return active.has(clickedId) ? [] : [clickedId];
  }
  for (const opt of options) {
    if (opt.isNone) active.delete(opt.id);
  }
  if (active.has(clickedId)) {
    active.delete(clickedId);
  } else {
    active.add(clickedId);
  }
  return options.filter((o) => active.has(o.id)).map((o) => o.id);
}

/** Server-side check for availability poll responses. */
export function validatePollSelection(
  selectedIds: string[],
  options: CommunityPollOption[],
): { ok: true; ids: string[] } | { ok: false; error: string } {
  if (!options.length) {
    return { ok: false, error: 'This availability poll has no options configured.' };
  }
  const byId = new Map(options.map((o) => [o.id, o]));
  const unique: string[] = [];
  for (const rawId of selectedIds) {
    const id = rawId.trim();
    if (!id || unique.includes(id)) continue;
    if (!byId.has(id)) {
      return { ok: false, error: 'One of the selected time slots is no longer valid. Refresh the page.' };
    }
    unique.push(id);
  }
  if (unique.length === 0) {
    return { ok: false, error: 'Select at least one availability option.' };
  }
  const hasNone = unique.some((id) => byId.get(id)?.isNone);
  if (hasNone && unique.length > 1) {
    return { ok: false, error: '“None of these dates” cannot be combined with specific time slots.' };
  }
  // Keep canonical option order
  const ordered = options.filter((o) => unique.includes(o.id)).map((o) => o.id);
  return { ok: true, ids: ordered };
}

/**
 * Computes privacy-safe aggregated percentage shares per poll option.
 * Never exposes respondent identities, emails, or individual combinations.
 */
export function computePollSummary(
  options: CommunityPollOption[],
  responseOptionSets: readonly (readonly string[])[],
): PublicPollSummary {
  const total = responseOptionSets.length;
  const counts = options.map((opt) => ({
    opt,
    count: responseOptionSets.filter((ids) => ids.includes(opt.id)).length,
  }));
  const maxDateCount = Math.max(
    0,
    ...counts.filter((c) => !c.opt.isNone).map((c) => c.count),
  );
  return {
    shares: counts.map(({ opt, count }) => ({
      optionId: opt.id,
      percentage: total > 0 ? Math.round((count / total) * 100) : 0,
      isLeading: !opt.isNone && total >= 2 && maxDateCount > 0 && count === maxDateCount,
    })),
  };
}

/** Parses optional comma-separated custom interests merged with selected chips. */
export function normalizeInterests(selected: string[], customText = ''): string[] {
  const raw = [
    ...selected,
    ...customText
      .split(/[,;\n]+/)
      .map((s) => s.trim())
      .filter(Boolean),
  ];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    const cleaned = item.trim().replace(/\s+/g, ' ').slice(0, MAX_INTEREST_LEN);
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(cleaned);
    if (out.length >= MAX_INTERESTS) break;
  }
  return out;
}

export const communityRegistrationSchema = z.object({
  firstName: z
    .string()
    .trim()
    .min(1, 'Please enter your first name.')
    .max(MAX_NAME_PART, 'That name is too long.'),
  lastName: z
    .string()
    .trim()
    .min(1, 'Please enter your last name.')
    .max(MAX_NAME_PART, 'That name is too long.'),
  email: z
    .string()
    .trim()
    .transform(cleanCommunityEmail)
    .refine(isValidCommunityEmail, 'Please enter a valid email address.'),
  affiliation: z
    .string()
    .trim()
    .min(1, 'Please enter your academic institution or professional affiliation.')
    .max(MAX_AFFILIATION, 'Affiliation can be up to 160 characters.'),
  interests: z
    .array(z.string().trim().min(1).max(MAX_INTEREST_LEN))
    .max(MAX_INTERESTS, 'Select up to 12 areas of interest.')
    .default([]),
  inviteConsent: z.boolean().default(false),
});

export type CommunityRegistrationInput = z.input<typeof communityRegistrationSchema>;

export const communityEventAdminSchema = z.object({
  id: z.string().trim().optional(),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, 'Slug must be at least 3 characters.')
    .max(80, 'Slug can be up to 80 characters.')
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug can only contain lowercase letters, numbers, and hyphens.'),
  published: z.boolean(),
  cardActive: z.boolean(),
  cardEyebrowEn: z.string().trim().min(1, 'Please enter the card eyebrow.').max(60, 'That text is too long.'),
  cardEyebrowFr: z.string().trim().max(60, 'That text is too long.'),
  cardTitleEn: z.string().trim().min(1, 'Please enter a card title.').max(100, 'That title is too long.'),
  cardTitleFr: z.string().trim().max(100, 'That title is too long.'),
  cardSubtitleEn: z.string().trim().max(140, 'That text is too long.'),
  cardSubtitleFr: z.string().trim().max(140, 'That text is too long.'),
  cardTaglineEn: z.string().trim().max(160, 'That text is too long.'),
  cardTaglineFr: z.string().trim().max(160, 'That text is too long.'),
  cardMetaEn: z.string().trim().max(100, 'That text is too long.'),
  cardMetaFr: z.string().trim().max(100, 'That text is too long.'),
  cardCtaEn: z.string().trim().min(1, 'Please enter the card button label.').max(60, 'That text is too long.'),
  cardCtaFr: z.string().trim().max(60, 'That text is too long.'),
  eventTitleEn: z.string().trim().min(1, 'Please enter an event title.').max(140, 'That title is too long.'),
  eventTitleFr: z.string().trim().max(140, 'That title is too long.'),
  eventSubtitleEn: z.string().trim().max(160, 'That text is too long.'),
  eventSubtitleFr: z.string().trim().max(160, 'That text is too long.'),
  eventDescriptionEn: z.string().trim().max(1200, 'That description is too long.'),
  eventDescriptionFr: z.string().trim().max(1200, 'That description is too long.'),
  locationEn: z.string().trim().min(1, 'Please enter a location.').max(120, 'That text is too long.'),
  locationFr: z.string().trim().max(120, 'That text is too long.'),
  participationEn: z.string().trim().min(1, 'Please enter participation details.').max(120, 'That text is too long.'),
  participationFr: z.string().trim().max(120, 'That text is too long.'),
  confirmedDateEn: z.string().trim().max(160, 'That text is too long.'),
  confirmedDateFr: z.string().trim().max(160, 'That text is too long.'),
  pollOpen: z.boolean(),
  pollOptions: z
    .array(pollOptionSchema)
    .max(MAX_POLL_OPTIONS, 'An availability poll can have up to 12 options.')
    .refine(
      (opts) => new Set(opts.map((o) => o.id)).size === opts.length,
      'Two poll options have the same id.',
    ),
});

export type CommunityEventAdminInput = z.input<typeof communityEventAdminSchema>;

/** Escapes a single CSV cell and guards against spreadsheet formula injection. */
export function csvCell(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) return '';
  let text = String(value).replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  if (/^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }
  if (/[",\n;]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

/** Builds a UTF-8 (with BOM) CSV string ready for Excel and LibreOffice. */
export function buildCsv(
  headers: string[],
  rows: (string | number | boolean | null | undefined)[][],
): string {
  const lines = [headers.map(csvCell).join(','), ...rows.map((r) => r.map(csvCell).join(','))];
  return `\uFEFF${lines.join('\r\n')}\r\n`;
}
