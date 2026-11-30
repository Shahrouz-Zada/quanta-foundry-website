import { Languages } from 'lucide-react';

/** On the French site: a small note that this content exists in English only. */
export default function EnglishOnly({ lang, className = '' }: { lang: 'en' | 'fr'; className?: string }) {
  if (lang !== 'fr') return null;
  return (
    <span
      lang="fr"
      className={`inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900 ${className}`}
      data-testid="english-only"
    >
      <Languages size={12} aria-hidden="true" />
      Article en anglais
    </span>
  );
}
