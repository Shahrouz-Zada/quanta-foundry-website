// =============================================================================
// Q Builders Phase 2: cohort awards and certificates. Pure rules, no I/O.
// =============================================================================

import { BUILDERS_NAME } from '@/lib/builders';

type Lang = 'en' | 'fr';

// -----------------------------------------------------------------------------
// Awards: a fixed list, each given at most once per class
// -----------------------------------------------------------------------------

export const AWARD_KINDS = ['best', 'technical', 'impact', 'presentation'] as const;
export type AwardKind = (typeof AWARD_KINDS)[number];
export const isAwardKind = (k: string): k is AwardKind => (AWARD_KINDS as readonly string[]).includes(k);

const AWARD_LABELS: Record<AwardKind, Record<Lang, string>> = {
  best: { en: 'Best project', fr: 'Meilleur projet' },
  technical: { en: 'Technical excellence', fr: 'Excellence technique' },
  impact: { en: 'Real-world impact', fr: 'Impact concret' },
  presentation: { en: 'Best presentation', fr: 'Meilleure présentation' },
};

export function awardLabel(kind: string, lang: Lang = 'en'): string {
  return isAwardKind(kind) ? AWARD_LABELS[kind][lang] : kind;
}

/** Awards in the list's order (best first). */
export const sortAwards = (kinds: string[]) => AWARD_KINDS.filter((k) => kinds.includes(k));

// -----------------------------------------------------------------------------
// Certificates
// -----------------------------------------------------------------------------

export type CertificateKind = 'course' | 'project';

export const certificateKey = (kind: CertificateKind, scopeId: string, userId: string) => `${kind}:${scopeId}:${userId}`;

// No 0/O, 1/I/L or U: easy to read out and type.
const CODE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTVWXYZ';

/** A verification code such as "QF-7K3M-9XPA". */
export function certificateCode(random: () => number = Math.random): string {
  let s = '';
  for (let i = 0; i < 8; i++) s += CODE_ALPHABET[Math.floor(random() * CODE_ALPHABET.length)];
  return `QF-${s.slice(0, 4)}-${s.slice(4)}`;
}

/** Reads a code typed or pasted by someone: case and spaces don't matter. */
export function normalizeCode(input: string): string | null {
  const s = input.toUpperCase().replace(/[^0-9A-Z]/g, '');
  const body = s.startsWith('QF') ? s.slice(2) : s;
  if (body.length !== 8 || [...body].some((c) => !CODE_ALPHABET.includes(c))) return null;
  return `QF-${body.slice(0, 4)}-${body.slice(4)}`;
}

export interface CertificateText {
  kind: CertificateKind;
  name: string;
  courseName: string;
  projectTitle: string;
  awards: string[];
  issuerName: string;
  issuedAt: Date;
  code: string;
}

export const formatIssued = (d: Date, lang: Lang) =>
  d.toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' });

/** The words of a certificate, in English or French (PDF and verification page). */
export function certificateWords(c: CertificateText, lang: Lang) {
  const fr = lang === 'fr';
  const awards = sortAwards(c.awards).map((k) => awardLabel(k, lang));
  return {
    title: c.kind === 'course' ? (fr ? 'Certificat de réussite' : 'Certificate of completion') : fr ? 'Certificat de projet' : 'Project certificate',
    subtitle: c.kind === 'project' ? BUILDERS_NAME : '',
    intro: fr ? 'Nous certifions que' : 'This certifies that',
    body:
      c.kind === 'course'
        ? fr
          ? `a suivi avec succès le cours « ${c.courseName} ».`
          : `has successfully completed the course “${c.courseName}”.`
        : fr
          ? `a construit le projet « ${c.projectTitle} » avec son équipe, dans le cours « ${c.courseName} ».`
          : `built the project “${c.projectTitle}” with their team, in the course “${c.courseName}”.`,
    awards: awards.length
      ? fr
        ? `${awards.length > 1 ? 'Distinctions' : 'Distinction'} : ${awards.join(', ')}`
        : `${awards.length > 1 ? 'Awards' : 'Award'}: ${awards.join(', ')}`
      : '',
    issued: fr ? `Délivré le ${formatIssued(c.issuedAt, lang)}` : `Issued on ${formatIssued(c.issuedAt, lang)}`,
    issuer: c.issuerName ? (fr ? `${c.issuerName}, enseignant` : `${c.issuerName}, instructor`) : '',
    verify: fr ? 'Vérifier ce certificat :' : 'Verify this certificate:',
    org: 'Quanta Foundry',
  };
}

/** The name LinkedIn shows in "Licenses & certifications". */
export function linkedInCertName(c: Pick<CertificateText, 'kind' | 'courseName' | 'projectTitle'>): string {
  return c.kind === 'course' ? c.courseName : `${BUILDERS_NAME} project: ${c.projectTitle}`;
}

/** LinkedIn's "Add to profile" form, filled in with this certificate. */
export function addToLinkedInUrl(c: Pick<CertificateText, 'kind' | 'courseName' | 'projectTitle' | 'issuedAt' | 'code'>, verifyUrl: string): string {
  const parts = new URLSearchParams({
    startTask: 'CERTIFICATION_NAME',
    name: linkedInCertName(c),
    organizationName: 'Quanta Foundry',
    issueYear: String(c.issuedAt.getUTCFullYear()),
    issueMonth: String(c.issuedAt.getUTCMonth() + 1),
    certUrl: verifyUrl,
    certId: c.code,
  });
  return `https://www.linkedin.com/profile/add?${parts.toString()}`;
}

/** A safe file name: "Quanta Foundry certificate - Amira Haddad - DSML Group A.pdf". */
export function certificateFileName(c: Pick<CertificateText, 'kind' | 'name' | 'courseName' | 'projectTitle'>): string {
  const what = c.kind === 'course' ? c.courseName : c.projectTitle;
  return `Quanta Foundry certificate - ${c.name} - ${what}`.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 150) + '.pdf';
}
