// =============================================================================
// Q Builders Phase 3: the partner view. Pure rules, no I/O.
// =============================================================================

import { z } from 'zod';
import { cleanLinkedIn, parseTags } from '@/lib/builders';

export const LOOKING_FOR = ['internship', 'job', 'freelance', 'project'] as const;
export type LookingFor = (typeof LOOKING_FOR)[number];
export const WORK_MODES = ['onsite', 'remote', 'hybrid'] as const;
export type WorkMode = (typeof WORK_MODES)[number];

export const MAX_HEADLINE = 140;
export const MAX_SKILLS = 12;
export const MAX_MESSAGE = 1000;

/** The student's optional profile for partners. */
export const profileSchema = z.object({
  headline: z.string().trim().max(MAX_HEADLINE, `The headline can be up to ${MAX_HEADLINE} characters.`),
  lookingFor: z.array(z.enum(LOOKING_FOR)).max(LOOKING_FOR.length),
  availability: z.string().trim().max(80, 'Availability can be up to 80 characters.'),
  location: z.string().trim().max(80, 'The location can be up to 80 characters.'),
  workMode: z.enum(['', ...WORK_MODES]),
  skills: z.array(z.string().trim().min(1).max(30)).max(MAX_SKILLS, `Up to ${MAX_SKILLS} skills.`),
  linkedinUrl: z
    .string()
    .trim()
    .max(300)
    .refine((v) => v === '' || cleanLinkedIn(v) !== null, 'Enter the address of your LinkedIn profile (linkedin.com/in/…).'),
});
export type ProfileInput = z.input<typeof profileSchema>;

export const parseSkills = (text: string) => parseTags(text).slice(0, MAX_SKILLS);

export const cleanEmail = (email: string) => email.trim().toLowerCase();
export const isEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254;

// -----------------------------------------------------------------------------
// Meeting requests
// -----------------------------------------------------------------------------

export const REQUEST_STATUSES = ['new', 'asked', 'accepted', 'declined', 'closed', 'introduced'] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];
/** Requests that still count: a partner can't send another one to the same student. */
export const OPEN_STATUSES: RequestStatus[] = ['new', 'asked', 'accepted'];

/**
 * What the partner is told. They never learn whether the student or Quanta
 * Foundry said no.
 */
export function partnerStatus(status: string): 'sent' | 'accepted' | 'introduced' | 'notNow' {
  if (status === 'accepted') return 'accepted';
  if (status === 'introduced') return 'introduced';
  if (status === 'declined' || status === 'closed') return 'notNow';
  return 'sent';
}

/** Which step staff can take next. */
export const STAFF_MOVES: Record<string, RequestStatus[]> = {
  new: ['asked', 'closed'],
  asked: ['closed'],
  accepted: ['introduced', 'closed'],
  declined: [],
  closed: [],
  introduced: [],
};
