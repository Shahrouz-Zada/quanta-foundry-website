'use client';

// =============================================================================
// Workspace Q · "Resume work" local continuity helper.
// Remembers the last resource or activity opened in each class (only resource
// identifiers and titles — never personal data or student answers) so the
// "Resume work" button can complement server-saved activity drafts with the
// exact slide deck, notebook, or activity the user was last viewing.
// =============================================================================

export interface LastWorkEntry {
  kind: 'activity' | 'material' | 'notebook';
  id: string;
  titleEn: string;
  titleFr: string | null;
  href: string;
  sessionNumber: number | null;
  savedAt: number;
}

const KEY_PREFIX = 'wq-last-work-v1:';

export function recordLastWork(offeringId: string, entry: Omit<LastWorkEntry, 'savedAt'>): void {
  if (typeof window === 'undefined' || !offeringId) return;
  try {
    const payload: LastWorkEntry = { ...entry, savedAt: Date.now() };
    localStorage.setItem(`${KEY_PREFIX}${offeringId}`, JSON.stringify(payload));
  } catch {
    /* storage blocked */
  }
}

export function readLastWork(offeringId: string): LastWorkEntry | null {
  if (typeof window === 'undefined' || !offeringId) return null;
  try {
    const raw = localStorage.getItem(`${KEY_PREFIX}${offeringId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LastWorkEntry>;
    if (
      (parsed.kind !== 'activity' && parsed.kind !== 'material' && parsed.kind !== 'notebook') ||
      typeof parsed.id !== 'string' ||
      typeof parsed.titleEn !== 'string' ||
      typeof parsed.href !== 'string' ||
      !parsed.href.startsWith(`/workspace-q/${offeringId}/`)
    ) {
      return null;
    }
    return {
      kind: parsed.kind,
      id: parsed.id,
      titleEn: parsed.titleEn,
      titleFr: typeof parsed.titleFr === 'string' ? parsed.titleFr : null,
      href: parsed.href,
      sessionNumber: typeof parsed.sessionNumber === 'number' ? parsed.sessionNumber : null,
      savedAt: typeof parsed.savedAt === 'number' ? parsed.savedAt : 0,
    };
  } catch {
    return null;
  }
}
