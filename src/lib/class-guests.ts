// =============================================================================
// Workspace Q · students added by name only (ClassGuest). Staff type names
// (and, if they have them, emails) so students can be in teams and on the live
// board before they join, or without joining at all. When a student joins,
// staff link the name to the account; see lib/class-guests-server.ts.
// Pure helpers, no I/O.
// =============================================================================

export const GUEST_NAME_MAX = 80;
/** Students added by name in one class */
export const MAX_GUESTS = 300;
/** Lines in one paste */
export const MAX_GUEST_LINES = 100;

const EMAIL = /^[^\s@<>(),;]+@[^\s@<>(),;]+\.[^\s@<>(),;]+$/;

/** Name compared without accents, case or extra spaces: "Élise  Martin" ≈ "elise martin". */
export function normalizeName(name: string): string {
  return name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[.\s]+/g, ' ').trim();
}

/** A name as stored: single spaces, no control characters. */
export function cleanName(name: string): string {
  return name.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
}

export interface GuestLine {
  name: string;
  email: string | null;
}

/**
 * One student per line: "Sara Martin", or with an email after a comma,
 * semicolon or tab ("Sara Martin, sara@school.fr"), as pasted from a
 * spreadsheet. Empty lines are skipped.
 */
export function parseGuestLines(text: string): { lines: GuestLine[]; problems: string[] } {
  const lines: GuestLine[] = [];
  const problems: string[] = [];
  const rows = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (rows.length > MAX_GUEST_LINES) problems.push('Add at most 100 names at a time.');
  for (const row of rows.slice(0, MAX_GUEST_LINES)) {
    const parts = row.split(/[\t,;]/).map((p) => p.trim()).filter(Boolean);
    const emailAt = parts.findIndex((p) => p.includes('@'));
    const email = emailAt >= 0 ? parts[emailAt].replace(/^<|>$/g, '').toLowerCase() : null;
    const name = cleanName(parts.filter((_, i) => i !== emailAt).join(' '));
    if (!name) {
      problems.push('Each line needs a name.');
      continue;
    }
    if (name.length > GUEST_NAME_MAX) {
      problems.push('That name is too long.');
      continue;
    }
    if (email && !EMAIL.test(email)) {
      problems.push('Check the email addresses: one of them is not valid.');
      continue;
    }
    lines.push({ name, email });
  }
  return { lines, problems: [...new Set(problems)] };
}

export interface LinkCandidate {
  userId: string;
  name: string;
  email: string;
}

/**
 * The account that most likely belongs to a name: the same email first, then
 * the same name, then a shortened form ("Sara M." for "Sara Martin"). Only a
 * single clear match is suggested; staff always confirm.
 */
export function suggestAccount(guest: { name: string; email: string | null }, students: LinkCandidate[]): string | null {
  if (guest.email) {
    const byEmail = students.filter((s) => s.email.toLowerCase() === guest.email);
    if (byEmail.length === 1) return byEmail[0].userId;
  }
  const n = normalizeName(guest.name);
  const same = students.filter((s) => normalizeName(s.name) === n);
  if (same.length === 1) return same[0].userId;
  if (same.length > 1) return null;
  const words = n.split(' ').filter(Boolean);
  if (words.length === 0) return null;
  const short = students.filter((s) => {
    const theirs = normalizeName(s.name).split(' ');
    return words.length <= theirs.length && words.every((w, i) => theirs[i].startsWith(w));
  });
  return short.length === 1 ? short[0].userId : null;
}
