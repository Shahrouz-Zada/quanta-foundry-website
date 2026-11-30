// =============================================================================
// Site language (English / French): shared rules, no server or client code.
// The visitor's choice is kept in a cookie; without one, the browser's
// preferred languages decide (French if French comes before English).
// =============================================================================

export const LANGS = ['en', 'fr'] as const;
export type SiteLang = (typeof LANGS)[number];

export const LANG_COOKIE = 'qf-lang';
export const LANG_COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // one year
/** Where Workspace Q kept the choice before the cookie existed. */
export const LEGACY_LS_KEY = 'wq-lang';

export function isLang(v: unknown): v is SiteLang {
  return v === 'en' || v === 'fr';
}

/**
 * The language from an Accept-Language header: the first of English or
 * French in the browser's list, by quality. Anything else → English.
 */
export function langFromAcceptLanguage(header: string | null | undefined): SiteLang {
  if (!header) return 'en';
  const ranked = header
    .split(',')
    .map((part, i) => {
      const [tag, ...params] = part.trim().toLowerCase().split(';');
      const q = params.map((p) => p.trim()).find((p) => p.startsWith('q='));
      const quality = q ? Number(q.slice(2)) : 1;
      return { base: tag.split('-')[0], quality: Number.isFinite(quality) ? quality : 0, i };
    })
    .filter((x) => x.quality > 0)
    .sort((a, b) => b.quality - a.quality || a.i - b.i);
  const hit = ranked.find((x) => x.base === 'en' || x.base === 'fr');
  return hit ? (hit.base as SiteLang) : 'en';
}

/** The language to use: the cookie when it is valid, else the browser's. */
export function pickLang(cookie: string | null | undefined, acceptLanguage: string | null | undefined): SiteLang {
  return isLang(cookie) ? cookie : langFromAcceptLanguage(acceptLanguage);
}

/** Copy for one language from an { en, fr } pair. */
export function pick<T>(copy: { en: T; fr: T }, lang: SiteLang): T {
  return copy[lang];
}
