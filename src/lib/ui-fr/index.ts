// =============================================================================
// French for interface text written in English directly in the components
// (staff screens and learning sessions): tx('Save date') shows "Enregistrer la
// date" on the French site. One file per area; a test checks that every
// tx('…') in the code has an entry here.
// =============================================================================

import { activitiesFr } from './activities';
import { boardFr } from './board';
import { buildersFr } from './builders';
import { partnersFr } from './partners';
import { classFr } from './class';
import { coursesFr } from './courses';
import { sessionsFr } from './sessions';
import { studioFr } from './studio';
import { communityFr } from './community';
import { translateServerMessage } from '@/lib/server-messages';

export const UI_FR: Record<string, string> = {
  ...activitiesFr,
  ...boardFr,
  ...buildersFr,
  ...partnersFr,
  ...classFr,
  ...coursesFr,
  ...sessionsFr,
  ...studioFr,
  ...communityFr,
};

export type TxVars = Record<string, string | number>;

/** English text → the visitor's language, with {placeholders} filled in. */
export function txFor(lang: 'en' | 'fr') {
  return (en: string, vars?: TxVars): string => {
    // Messages shared with the server (checks run in the browser too) come from its table.
    const text = lang === 'fr' ? (UI_FR[en] ?? translateServerMessage(en, 'fr')) : en;
    if (!vars) return text;
    return Object.entries(vars).reduce((out, [k, v]) => out.split(`{${k}}`).join(String(v)), text);
  };
}

/** Marks an English text that is translated later with tx(variable): lets the coverage test find it. */
export function txKey<T extends string>(en: T): T {
  return en;
}
