// =============================================================================
// Workspace Q · Pinned Lab Tools (Scientific Studio V3.1): pure rules, no I/O.
// Address checks, limits, and which tools end up pinned for one person.
// =============================================================================

export const LAB_TOOL_NAME_MAX = 40;
export const LAB_TOOL_NOTE_MAX = 120;
export const LAB_TOOL_URL_MAX = 2000;
export const MAX_PINS = 6;
export const MAX_PERSONAL_TOOLS = 30;
export const MAX_COURSE_TOOLS = 30;

export const LAB_TOOL_KINDS = ['TOOL', 'NOTEBOOK', 'REPOSITORY', 'DATASET', 'LINK'] as const;
export type LabToolKind = (typeof LAB_TOOL_KINDS)[number];
export type LabToolScope = 'COURSE' | 'PROJECT' | 'PERSONAL';

/**
 * On unless WQ_LAB_TOOLS is "false" or "0". The switch hides personal
 * shortcuts, pins and hiding; course recommendations (the former class Tools
 * panel) are always shown.
 */
export function labToolsEnabled(env: Record<string, string | undefined> = process.env): boolean {
  const v = env.WQ_LAB_TOOLS?.trim().toLowerCase();
  return v !== 'false' && v !== '0';
}

export type UrlCheck = { ok: true; url: string } | { ok: false; error: string };

/**
 * A tool address as typed → the normalised https address, or a refusal.
 * "colab.research.google.com" becomes "https://colab.research.google.com/".
 * Refused: other schemes (javascript:, data:, http:…), a user name or a
 * password in the address, a host without a dot, overly long addresses.
 */
export function normalizeLabToolUrl(input: string): UrlCheck {
  const value = input.trim();
  if (!value) return { ok: false, error: 'Please enter the tool’s web address.' };
  if (value.length > LAB_TOOL_URL_MAX) return { ok: false, error: 'That address is too long.' };
  const hasScheme = /^[a-z][a-z0-9+.-]*:/i.test(value);
  // "localhost:8888" or "host:port/path" parse as a scheme; treat a bare host:port as a host.
  const looksHostPort = /^[a-z0-9.-]+:\d+(\/|$)/i.test(value);
  const candidate = hasScheme && !looksHostPort ? value : `https://${value.replace(/^\/+/, '')}`;
  let url: URL;
  try {
    url = new URL(candidate);
  } catch {
    return { ok: false, error: 'That doesn’t look like a web address.' };
  }
  if (url.protocol !== 'https:') return { ok: false, error: 'Only secure addresses starting with https:// are accepted.' };
  if (url.username || url.password) return { ok: false, error: 'Remove the user name or password from the address.' };
  if (!url.hostname.includes('.') || url.hostname.startsWith('.') || url.hostname.endsWith('.')) {
    return { ok: false, error: 'That doesn’t look like a web address.' };
  }
  return { ok: true, url: url.toString() };
}

export type NameCheck = { ok: true; name: string } | { ok: false; error: string };

export function cleanLabToolName(input: string): NameCheck {
  const name = input.replace(/\s+/g, ' ').trim();
  if (!name) return { ok: false, error: 'Please enter a name.' };
  if (name.length > LAB_TOOL_NAME_MAX) return { ok: false, error: `Names can be up to ${LAB_TOOL_NAME_MAX} characters.` };
  return { ok: true, name };
}

export function cleanLabToolNote(input: string | null | undefined): { ok: true; note: string | null } | { ok: false; error: string } {
  const note = (input ?? '').replace(/\s+/g, ' ').trim();
  if (note.length > LAB_TOOL_NOTE_MAX) return { ok: false, error: `Notes can be up to ${LAB_TOOL_NOTE_MAX} characters.` };
  return { ok: true, note: note || null };
}

export interface PinCandidate {
  id: string;
  scope: LabToolScope;
  suggestPin: boolean;
  position: number;
}

export interface PinRow {
  toolId: string;
  position: number;
  pinned: boolean;
}

/**
 * The tools pinned for one person, in order: what they pinned themselves,
 * then suggested course recommendations they never pinned, unpinned or
 * hid, while there is room (nothing is removed to make room).
 */
export function effectivePins(tools: PinCandidate[], pins: PinRow[], hidden: Set<string>, max = MAX_PINS): string[] {
  const visible = new Map(tools.map((t) => [t.id, t]));
  const explicit = pins
    .filter((p) => p.pinned && visible.has(p.toolId) && !hidden.has(p.toolId))
    .sort((a, b) => a.position - b.position)
    .map((p) => p.toolId);
  const decided = new Set(pins.map((p) => p.toolId));
  const result = explicit.slice(0, max);
  const suggested = tools
    .filter((t) => t.scope === 'COURSE' && t.suggestPin && !decided.has(t.id) && !hidden.has(t.id))
    .sort((a, b) => a.position - b.position);
  for (const t of suggested) {
    if (result.length >= max) break;
    result.push(t.id);
  }
  return result;
}

/** Moves one id up (-1) or down (+1) in a list; returns a new list (unchanged at the ends). */
export function moveInList(ids: string[], id: string, delta: -1 | 1): string[] {
  const i = ids.indexOf(id);
  const j = i + delta;
  if (i < 0 || j < 0 || j >= ids.length) return ids;
  const next = [...ids];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}
