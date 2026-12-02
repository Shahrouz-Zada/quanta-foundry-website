'use client';
// =============================================================================
// i18n: the EN/FR context for client components (no external library).
// The language is chosen on the server (cookie, else the browser's language;
// see lib/lang.ts) and handed to <I18nProvider initialLang>, so the first
// render is already in the right language: no English flash, no mismatch.
// Switching writes the cookie and refreshes, so server-built parts follow.
// Strings live in lib/messages.ts; page copy in src/content/i18n/.
// =============================================================================

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { translate, type Lang, type MessageKey, type TVars } from '@/lib/messages';
import { LANG_COOKIE, LANG_COOKIE_MAX_AGE, LEGACY_LS_KEY, isLang } from '@/lib/lang';
import { txFor } from '@/lib/ui-fr';

export type { Lang, MessageKey } from '@/lib/messages';

// ── Context ───────────────────────────────────────────────────────────────────

interface I18nContextValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: MessageKey, vars?: TVars) => string;
}

const I18nContext = createContext<I18nContextValue>({
  lang: 'en',
  setLang: () => {},
  t: (key, vars) => translate('en', key, vars),
});

function writeCookie(l: Lang) {
  document.cookie = `${LANG_COOKIE}=${l}; path=/; max-age=${LANG_COOKIE_MAX_AGE}; samesite=lax`;
}

export function I18nProvider({ children, initialLang = 'en', fromCookie = false }: { children: ReactNode; initialLang?: Lang; fromCookie?: boolean }) {
  const router = useRouter();
  const [lang, setLangState] = useState<Lang>(initialLang);

  // Follow the server's choice when it changes (after a refresh).
  useEffect(() => setLangState(initialLang), [initialLang]);

  // A choice made before the language cookie existed (stored in this browser) is carried over once.
  useEffect(() => {
    if (fromCookie) return;
    try {
      const stored = localStorage.getItem(LEGACY_LS_KEY);
      if (isLang(stored) && stored !== initialLang) {
        writeCookie(stored);
        setLangState(stored);
        router.refresh();
      }
    } catch {}
  }, [fromCookie, initialLang, router]);

  const setLang = useCallback(
    (l: Lang) => {
      setLangState(l);
      writeCookie(l);
      try {
        localStorage.setItem(LEGACY_LS_KEY, l);
      } catch {}
      document.documentElement.lang = l;
      router.refresh(); // server-built parts of the page follow
    },
    [router],
  );

  const t = useCallback((key: MessageKey, vars?: TVars) => translate(lang, key, vars), [lang]);

  return <I18nContext.Provider value={{ lang, setLang, t }}>{children}</I18nContext.Provider>;
}

export function useTranslation() {
  return useContext(I18nContext);
}

/** tx('English text') → that text in the visitor's language (see lib/ui-fr). */
export function useTx() {
  const { lang } = useContext(I18nContext);
  return useMemo(() => txFor(lang), [lang]);
}

/** Picks the copy for the current language from an { en, fr } pair. */
export function useCopy<T>(copy: { en: T; fr: T }): T {
  return copy[useContext(I18nContext).lang];
}
