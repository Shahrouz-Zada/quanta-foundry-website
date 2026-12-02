import 'server-only';

// Turns a server message (written in English) into the visitor's language.
// Used by every server action's fail() and by the upload routes.

import { cookies, headers } from 'next/headers';
import { LANG_COOKIE, pickLang } from '@/lib/lang';
import { translateServerMessage } from '@/lib/server-messages';

export async function localizeError(message: string): Promise<string> {
  try {
    const [c, h] = await Promise.all([cookies(), headers()]);
    return translateServerMessage(message, pickLang(c.get(LANG_COOKIE)?.value, h.get('accept-language')));
  } catch {
    return message; // outside a request (scripts, tests): English
  }
}
