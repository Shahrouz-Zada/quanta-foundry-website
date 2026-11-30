'use client';

import { useTranslation } from '@/lib/i18n';
import { cn } from '@/lib/utils';

/** EN | FR switch for the public site (dark header). The choice is remembered for every page. */
export default function LanguageSwitch({ className }: { className?: string }) {
  const { lang, setLang } = useTranslation();
  return (
    <div
      role="group"
      aria-label={lang === 'fr' ? 'Langue du site' : 'Site language'}
      className={cn('flex items-center rounded-lg border border-white/15 p-0.5 text-xs font-semibold', className)}
      data-testid="lang-switch"
    >
      {(['en', 'fr'] as const).map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          onClick={() => l !== lang && setLang(l)}
          aria-pressed={lang === l}
          title={l === 'en' ? 'English' : 'Français'}
          className={cn(
            'rounded-md px-2.5 py-1 uppercase transition-colors',
            lang === l ? 'bg-white/15 text-white' : 'text-gray-400 hover:text-white',
          )}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
