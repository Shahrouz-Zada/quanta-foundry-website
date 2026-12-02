import 'server-only';

// The visitor's language for server components and route handlers.

import { cookies, headers } from 'next/headers';
import { LANG_COOKIE, pickLang, type SiteLang } from '@/lib/lang';
import { translate, type MessageKey, type TVars } from '@/lib/messages';
import { txFor } from '@/lib/ui-fr';

export async function getLang(): Promise<SiteLang> {
  const [c, h] = await Promise.all([cookies(), headers()]);
  return pickLang(c.get(LANG_COOKIE)?.value, h.get('accept-language'));
}

/** Whether the visitor has chosen a language (a cookie is set). */
export async function hasLangCookie(): Promise<boolean> {
  return (await cookies()).has(LANG_COOKIE);
}

/** tx('English text') for server components: `const tx = await getTx();` */
export async function getTx() {
  return txFor(await getLang());
}

/** A t() for server components: `const { lang, t } = await getT();` */
export async function getT() {
  const lang = await getLang();
  return { lang, t: (key: MessageKey, vars?: TVars) => translate(lang, key, vars) };
}
