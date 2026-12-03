// =============================================================================
// Q Builders: staying in touch after the course, and final projects shown in
// public. Pure rules, no I/O.
// =============================================================================

import { z } from 'zod';
import { cleanHttpUrl } from '@/lib/workspace-materials';

/** The community's name, in one place. */
export const BUILDERS_NAME = 'Q Builders';

// -----------------------------------------------------------------------------
// Choices (each one opt-in, never pre-ticked, changeable at any time)
// -----------------------------------------------------------------------------

export const CONSENT_KINDS = ['news', 'keepAccount', 'opportunities'] as const;
export type ConsentKind = (typeof CONSENT_KINDS)[number];
export interface BuilderChoices {
  news: boolean;
  keepAccount: boolean;
  opportunities: boolean;
}

// -----------------------------------------------------------------------------
// Project page
// -----------------------------------------------------------------------------

export const MAX_TITLE = 120;
export const MAX_PITCH = 200;
export const MAX_PROBLEM = 3000;
export const MAX_TAGS = 8;
export const MAX_IMAGES = 3;
export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

const url = z
  .string()
  .trim()
  .max(2000)
  .refine((v) => v === '' || cleanHttpUrl(v) !== null, 'Please enter a web address starting with https://');

export const draftSchema = z.object({
  title: z.string().trim().max(MAX_TITLE, `The title can be up to ${MAX_TITLE} characters.`),
  pitch: z.string().trim().max(MAX_PITCH, `The one-line pitch can be up to ${MAX_PITCH} characters.`),
  problem: z.string().trim().max(MAX_PROBLEM, `The description can be up to ${MAX_PROBLEM} characters.`),
  demoUrl: url,
  liveUrl: url,
  repoUrl: url,
  tags: z.array(z.string().trim().min(1).max(30)).max(MAX_TAGS, `Up to ${MAX_TAGS} tools or topics.`),
  imageFileIds: z.array(z.string().min(1).max(64)).max(MAX_IMAGES, `Up to ${MAX_IMAGES} images.`),
});
export type DraftInput = z.input<typeof draftSchema>;

/** Splits "Python, Streamlit; scikit-learn" into tags, without duplicates. */
export function parseTags(text: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of text.split(/[,;\n]/)) {
    const tag = raw.trim().slice(0, 30);
    if (tag && !seen.has(tag.toLowerCase())) {
      seen.add(tag.toLowerCase());
      out.push(tag);
    }
  }
  return out;
}

export const isImageName = (name: string) => /\.(png|jpe?g|gif|webp)$/i.test(name);
export const imageType = (name: string) =>
  ({ png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp' })[name.split('.').pop()!.toLowerCase()] ??
  'application/octet-stream';

export interface DraftImage {
  fileId: string;
  versionId: string;
  fileName: string;
}
export function readDraftImages(raw: unknown): DraftImage[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((i): i is DraftImage => !!i && typeof i.fileId === 'string' && typeof i.versionId === 'string' && typeof i.fileName === 'string');
}

/** What the public sees: a copy made when staff publish. */
export interface PublishedProject {
  title: string;
  pitch: string;
  problem: string;
  demoUrl: string;
  liveUrl: string;
  repoUrl: string;
  tags: string[];
  images: { fileName: string; pathname: string; contentType: string }[];
  course: string;
  year: number;
  /** How many people were in the team when published (named or not) */
  teamSize: number;
}
export function readPublished(raw: unknown): PublishedProject | null {
  if (!raw || typeof raw !== 'object') return null;
  const p = raw as Partial<PublishedProject>;
  const str = (v: unknown) => (typeof v === 'string' ? v : '');
  return {
    title: str(p.title),
    pitch: str(p.pitch),
    problem: str(p.problem),
    demoUrl: str(p.demoUrl),
    liveUrl: str(p.liveUrl),
    repoUrl: str(p.repoUrl),
    tags: Array.isArray(p.tags) ? p.tags.filter((t): t is string => typeof t === 'string') : [],
    images: Array.isArray(p.images) ? p.images.filter((i) => i && typeof i.pathname === 'string') : [],
    course: str(p.course),
    year: typeof p.year === 'number' ? p.year : new Date().getFullYear(),
    teamSize: typeof p.teamSize === 'number' ? p.teamSize : 1,
  };
}

/** What still blocks sending the page to staff for review. */
export function problemsBeforeSubmit(
  d: { title: string; pitch: string; problem: string; demoUrl: string; liveUrl: string; repoUrl: string; imageCount: number },
  namedCount: number,
): string[] {
  const problems: string[] = [];
  if (!d.title.trim()) problems.push('Give the project a title.');
  if (!d.pitch.trim()) problems.push('Write the one-line pitch.');
  if (!d.problem.trim()) problems.push('Describe the problem and what you built.');
  if (!d.demoUrl && !d.liveUrl && !d.repoUrl && d.imageCount === 0) problems.push('Add at least one link (demo, live app or code) or an image.');
  if (namedCount === 0) problems.push('At least one member must choose to be named on the page.');
  return problems;
}

/** "Amira Haddad" or "Amira", as the member chose. */
export function creditName(name: string | null, style: string): string {
  const full = (name ?? '').trim();
  if (!full) return '';
  return style === 'first' ? full.split(/\s+/)[0] : full;
}

/** A readable, unique-enough public address: "churn-radar-k3f9". */
export function slugFor(title: string, random: () => number = Math.random): string {
  const base = title
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/g, '');
  const suffix = Math.floor(random() * 36 ** 4).toString(36).padStart(4, '0');
  return `${base || 'project'}-${suffix}`;
}

/** Only LinkedIn profile addresses are kept for a member's link. */
export function cleanLinkedIn(input: string): string | null {
  const u = cleanHttpUrl(input.trim());
  if (!u) return null;
  const host = new URL(u).hostname.toLowerCase();
  return host === 'linkedin.com' || host.endsWith('.linkedin.com') ? u : null;
}

/** The "Share on LinkedIn" address for a public page. */
export const linkedInShareUrl = (pageUrl: string) => `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(pageUrl)}`;
