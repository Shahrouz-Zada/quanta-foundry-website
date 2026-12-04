'use client';

import { useTx } from '@/lib/i18n';

/** Names of what a student is looking for, and of work modes, in the visitor's language. */
export function usePartnerLabels() {
  const tx = useTx();
  const lookingFor: Record<string, string> = {
    internship: tx('Internship'),
    job: tx('Job'),
    freelance: tx('Freelance'),
    project: tx('Project or collaboration'),
  };
  const workMode: Record<string, string> = { onsite: tx('On site'), remote: tx('Remote'), hybrid: tx('Hybrid') };
  return { lookingFor, workMode };
}
