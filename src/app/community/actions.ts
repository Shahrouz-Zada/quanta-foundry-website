'use server';

// =============================================================================
// Quanta Community: public & administrator server actions.
// Every error returned to the browser passes through localizeError().
// =============================================================================

import { randomBytes } from 'crypto';
import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { localizeError } from '@/lib/server-messages-server';
import {
  communityDb as db,
  communityViewer,
  loadPublicPollSummary,
  type CommunityViewer,
} from '@/lib/community-server';
import {
  COMMUNITY_COOKIE,
  MAX_NAME_PART,
  cleanCommunityEmail,
  communityEventAdminSchema,
  communityRegistrationSchema,
  isValidCommunityEmail,
  readPollOptions,
  validatePollSelection,
  type CommunityEventAdminInput,
  type CommunityRegistrationInput,
  type PublicPollSummary,
} from '@/lib/community';

export type CommunityActionResult<T = void> = T extends void
  ? { ok: true } | { ok: false; error: string }
  : ({ ok: true } & T) | { ok: false; error: string };

const COOKIE_MAX_AGE = 60 * 60 * 24 * 180; // 180 days

async function fail<T = void>(message: string): Promise<CommunityActionResult<T>> {
  return { ok: false, error: await localizeError(message) } as CommunityActionResult<T>;
}

async function readEditCookie(): Promise<string | null> {
  try {
    const raw = (await cookies()).get(COMMUNITY_COOKIE)?.value ?? '';
    return /^[a-f0-9]{64}$/.test(raw) ? raw : null;
  } catch {
    return null;
  }
}

async function writeEditCookie(token: string): Promise<void> {
  try {
    const jar = await cookies();
    jar.set(COMMUNITY_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: COOKIE_MAX_AGE,
    });
  } catch {
    // non-fatal outside standard request lifecycle
  }
}

async function clearEditCookie(): Promise<void> {
  try {
    const jar = await cookies();
    jar.delete(COMMUNITY_COOKIE);
  } catch {
    // ignore
  }
}

async function requireAdmin(): Promise<CommunityViewer | null> {
  const viewer = await communityViewer();
  return viewer?.admin ? viewer : null;
}

function revalidateCommunitySurfaces() {
  revalidatePath('/community');
  revalidatePath('/community/manage');
  revalidatePath('/workspace-q', 'layout');
}

// -----------------------------------------------------------------------------
// Public actions: Availability Poll & Voluntary Community Registration
// -----------------------------------------------------------------------------

export async function submitAvailabilityPoll(input: {
  eventId: string;
  name?: string;
  email?: string;
  selectedOptionIds: string[];
}): Promise<
  CommunityActionResult<{
    selectedOptionIds: string[];
    updatedAt: string;
    pollSummary: PublicPollSummary;
  }>
> {
  try {
    if (!input || typeof input.eventId !== 'string' || !Array.isArray(input.selectedOptionIds)) {
      return fail('Invalid input.');
    }

    const [viewer, cookieToken, event] = await Promise.all([
      communityViewer(),
      readEditCookie(),
      db.communityEvent.findUnique({ where: { id: input.eventId.trim() } }),
    ]);

    if (!event || (!event.published && !viewer?.admin)) {
      return fail('This announcement is no longer available. Refresh the page.');
    }
    if (!event.pollOpen) {
      return fail('This availability poll is now closed.');
    }

    const options = readPollOptions(event.pollOptions);
    const selection = validatePollSelection(input.selectedOptionIds, options);
    if (!selection.ok) {
      return fail(selection.error);
    }

    // Resolve participant identity
    let email = '';
    let name = (input.name ?? '').trim().replace(/\s+/g, ' ');

    if (viewer) {
      email = cleanCommunityEmail(viewer.email);
      if (!name) name = (viewer.name ?? '').trim();
    } else {
      const typedEmail = cleanCommunityEmail(input.email ?? '');
      if (typedEmail) {
        if (!isValidCommunityEmail(typedEmail)) {
          return fail('Please enter a valid email address.');
        }
        email = typedEmail;
      } else if (cookieToken) {
        const previous = await db.communityPollResponse.findFirst({
          where: { eventId: event.id, editToken: cookieToken },
          select: { email: true, name: true },
        });
        if (previous) {
          email = previous.email;
          if (!name) name = previous.name;
        }
      }
      if (!email) {
        return fail('Please enter a valid email address.');
      }
    }

    if (!name) {
      return fail('Please enter your name.');
    }
    if (name.length > MAX_NAME_PART * 2 + 1) {
      return fail('That name is too long.');
    }

    // Reuse existing cookie token if it already belongs to this email (keeps poll + registration unified)
    const [existingVote, existingMember, matchingUser] = await Promise.all([
      db.communityPollResponse.findUnique({
        where: { eventId_email: { eventId: event.id, email } },
      }),
      db.communityMember.findUnique({ where: { email } }),
      !viewer
        ? db.user.findFirst({
            where: { email, deletedAt: null },
            select: { id: true },
          })
        : Promise.resolve(null),
    ]);

    // Protect Workspace Q account holders' votes from unauthenticated overwrites
    if (
      !viewer &&
      (existingVote?.userId || existingMember?.userId || matchingUser) &&
      (!cookieToken || existingVote?.editToken !== cookieToken)
    ) {
      return fail(
        'This email is linked to a Workspace Q account. Please sign in to submit or update your vote.',
      );
    }

    let tokenToUse = randomBytes(32).toString('hex');
    if (cookieToken && (existingVote?.editToken === cookieToken || existingMember?.editToken === cookieToken)) {
      tokenToUse = cookieToken;
    } else if (existingVote && !viewer) {
      tokenToUse = existingVote.editToken;
    } else if (existingMember && viewer && existingMember.email === email) {
      tokenToUse = existingMember.editToken;
    }

    const saved = await db.communityPollResponse.upsert({
      where: { eventId_email: { eventId: event.id, email } },
      create: {
        eventId: event.id,
        userId: viewer?.id ?? existingMember?.userId ?? null,
        email,
        name,
        selectedOptionIds: selection.ids,
        editToken: tokenToUse,
      },
      update: {
        userId: viewer?.id ?? existingVote?.userId ?? existingMember?.userId ?? null,
        name,
        selectedOptionIds: selection.ids,
        editToken: tokenToUse,
      },
    });

    const pollSummary = await loadPublicPollSummary(event.id, options);

    await writeEditCookie(tokenToUse);
    revalidatePath('/community');
    revalidatePath('/community/manage');

    return {
      ok: true,
      selectedOptionIds: saved.selectedOptionIds,
      updatedAt: saved.updatedAt.toISOString(),
      pollSummary,
    };
  } catch (error) {
    console.error('submitAvailabilityPoll failed', error);
    return fail('Something went wrong while saving. Please try again.');
  }
}

export async function registerCommunityMember(
  input: CommunityRegistrationInput,
): Promise<CommunityActionResult<{ updatedAt: string }>> {
  try {
    const [viewer, cookieToken] = await Promise.all([communityViewer(), readEditCookie()]);

    const parsed = communityRegistrationSchema.safeParse({
      ...input,
      email: viewer ? viewer.email : input?.email,
    });
    if (!parsed.success) {
      return fail(parsed.error.issues[0]?.message ?? 'Invalid input.');
    }

    const data = parsed.data;
    const fullName = `${data.firstName} ${data.lastName}`.trim().replace(/\s+/g, ' ');
    const now = new Date();

    const existing = await db.communityMember.findUnique({
      where: { email: data.email },
    });

    let tokenToUse = randomBytes(32).toString('hex');
    if (existing && viewer && existing.email === cleanCommunityEmail(viewer.email)) {
      tokenToUse = existing.editToken;
    } else if (existing && cookieToken && existing.editToken === cookieToken) {
      tokenToUse = cookieToken;
    } else if (!existing && cookieToken) {
      const tokenCollision = await db.communityMember.findUnique({ where: { editToken: cookieToken } });
      if (!tokenCollision) tokenToUse = cookieToken;
    }

    const consentChanged = !existing || existing.inviteConsent !== data.inviteConsent;

    const saved = await db.communityMember.upsert({
      where: { email: data.email },
      create: {
        userId: viewer?.id ?? null,
        email: data.email,
        name: fullName,
        affiliation: data.affiliation,
        interests: data.interests,
        inviteConsent: data.inviteConsent,
        consentUpdatedAt: now,
        editToken: tokenToUse,
      },
      update: {
        userId: viewer?.id ?? existing?.userId ?? null,
        name: fullName,
        affiliation: data.affiliation,
        interests: data.interests,
        inviteConsent: data.inviteConsent,
        ...(consentChanged ? { consentUpdatedAt: now } : {}),
        editToken: tokenToUse,
      },
    });

    // Keep any poll response from the same email synced to the same cookie token
    await db.communityPollResponse.updateMany({
      where: { email: data.email },
      data: {
        editToken: tokenToUse,
        ...(viewer?.id ? { userId: viewer.id } : {}),
      },
    });

    await writeEditCookie(tokenToUse);
    revalidatePath('/community');
    revalidatePath('/community/manage');

    return { ok: true, updatedAt: saved.updatedAt.toISOString() };
  } catch (error) {
    console.error('registerCommunityMember failed', error);
    return fail('Something went wrong while saving. Please try again.');
  }
}

/** GDPR self-service withdrawal: deletes the caller's community registration and poll votes. */
export async function withdrawMyCommunityData(): Promise<CommunityActionResult> {
  try {
    const [viewer, cookieToken] = await Promise.all([communityViewer(), readEditCookie()]);
    if (!viewer && !cookieToken) {
      return fail('Please sign in first.');
    }

    if (viewer) {
      const lowerEmail = cleanCommunityEmail(viewer.email);
      await db.$transaction([
        db.communityPollResponse.deleteMany({
          where: { OR: [{ userId: viewer.id }, { email: lowerEmail }] },
        }),
        db.communityMember.deleteMany({
          where: { OR: [{ userId: viewer.id }, { email: lowerEmail }] },
        }),
      ]);
    } else if (cookieToken) {
      await db.$transaction([
        db.communityPollResponse.deleteMany({ where: { editToken: cookieToken } }),
        db.communityMember.deleteMany({ where: { editToken: cookieToken } }),
      ]);
    }

    await clearEditCookie();
    revalidatePath('/community');
    revalidatePath('/community/manage');
    return { ok: true };
  } catch (error) {
    console.error('withdrawMyCommunityData failed', error);
    return fail('Something went wrong. Please try again.');
  }
}

// -----------------------------------------------------------------------------
// Administrator actions (/community/manage)
// -----------------------------------------------------------------------------

export async function saveCommunityEvent(
  input: CommunityEventAdminInput,
): Promise<CommunityActionResult<{ eventId: string }>> {
  try {
    const admin = await requireAdmin();
    if (!admin) return fail('You don’t have permission to do this.');

    const parsed = communityEventAdminSchema.safeParse(input);
    if (!parsed.success) {
      return fail(parsed.error.issues[0]?.message ?? 'Invalid input.');
    }
    const data = parsed.data;

    const duplicateSlug = await db.communityEvent.findUnique({
      where: { slug: data.slug },
      select: { id: true },
    });
    if (duplicateSlug && duplicateSlug.id !== data.id) {
      return fail('Another announcement already uses this URL slug.');
    }

    const effectiveCardActive = data.published ? data.cardActive : false;

    const payload = {
      slug: data.slug,
      published: data.published,
      cardActive: effectiveCardActive,
      cardEyebrowEn: data.cardEyebrowEn,
      cardEyebrowFr: data.cardEyebrowFr || data.cardEyebrowEn,
      cardTitleEn: data.cardTitleEn,
      cardTitleFr: data.cardTitleFr || data.cardTitleEn,
      cardSubtitleEn: data.cardSubtitleEn,
      cardSubtitleFr: data.cardSubtitleFr || data.cardSubtitleEn,
      cardTaglineEn: data.cardTaglineEn,
      cardTaglineFr: data.cardTaglineFr || data.cardTaglineEn,
      cardMetaEn: data.cardMetaEn,
      cardMetaFr: data.cardMetaFr || data.cardMetaEn,
      cardCtaEn: data.cardCtaEn,
      cardCtaFr: data.cardCtaFr || data.cardCtaEn,
      eventTitleEn: data.eventTitleEn,
      eventTitleFr: data.eventTitleFr || data.eventTitleEn,
      eventSubtitleEn: data.eventSubtitleEn,
      eventSubtitleFr: data.eventSubtitleFr || data.eventSubtitleEn,
      eventDescriptionEn: data.eventDescriptionEn,
      eventDescriptionFr: data.eventDescriptionFr || data.eventDescriptionEn,
      locationEn: data.locationEn,
      locationFr: data.locationFr || data.locationEn,
      participationEn: data.participationEn,
      participationFr: data.participationFr || data.participationEn,
      confirmedDateEn: data.confirmedDateEn,
      confirmedDateFr: data.confirmedDateFr || data.confirmedDateEn,
      pollOpen: data.pollOpen,
      pollOptions: data.pollOptions,
    };

    const saved = await db.$transaction(async (tx) => {
      if (effectiveCardActive) {
        await tx.communityEvent.updateMany({
          where: data.id ? { id: { not: data.id } } : {},
          data: { cardActive: false },
        });
      }
      if (data.id) {
        const exists = await tx.communityEvent.findUnique({ where: { id: data.id }, select: { id: true } });
        if (!exists) throw new Error('NOT_FOUND');
        return tx.communityEvent.update({
          where: { id: data.id },
          data: payload,
        });
      }
      return tx.communityEvent.create({ data: payload });
    });

    revalidateCommunitySurfaces();
    return { ok: true, eventId: saved.id };
  } catch (error) {
    if (error instanceof Error && error.message === 'NOT_FOUND') {
      return fail('This item no longer exists. Refresh the page.');
    }
    console.error('saveCommunityEvent failed', error);
    return fail('Something went wrong while saving. Please try again.');
  }
}

export async function setCommunityCardActive(input: {
  eventId: string;
  cardActive: boolean;
}): Promise<CommunityActionResult> {
  try {
    const admin = await requireAdmin();
    if (!admin) return fail('You don’t have permission to do this.');
    if (!input?.eventId) return fail('Invalid item id.');

    const event = await db.communityEvent.findUnique({
      where: { id: input.eventId },
      select: { id: true, published: true },
    });
    if (!event) return fail('This item no longer exists. Refresh the page.');
    if (input.cardActive && !event.published) {
      return fail('Publish this announcement before activating its Workspace Q card.');
    }

    await db.$transaction(async (tx) => {
      if (input.cardActive) {
        await tx.communityEvent.updateMany({
          where: { id: { not: event.id } },
          data: { cardActive: false },
        });
      }
      await tx.communityEvent.update({
        where: { id: event.id },
        data: { cardActive: Boolean(input.cardActive) },
      });
    });

    revalidateCommunitySurfaces();
    return { ok: true };
  } catch (error) {
    console.error('setCommunityCardActive failed', error);
    return fail('Something went wrong while saving. Please try again.');
  }
}

export async function setCommunityPublished(input: {
  eventId: string;
  published: boolean;
}): Promise<CommunityActionResult> {
  try {
    const admin = await requireAdmin();
    if (!admin) return fail('You don’t have permission to do this.');
    if (!input?.eventId) return fail('Invalid item id.');

    const event = await db.communityEvent.findUnique({
      where: { id: input.eventId },
      select: { id: true, cardActive: true },
    });
    if (!event) return fail('This item no longer exists. Refresh the page.');

    await db.communityEvent.update({
      where: { id: event.id },
      data: {
        published: Boolean(input.published),
        ...(!input.published ? { cardActive: false } : {}),
      },
    });

    revalidateCommunitySurfaces();
    return { ok: true };
  } catch (error) {
    console.error('setCommunityPublished failed', error);
    return fail('Something went wrong while saving. Please try again.');
  }
}

export async function setCommunityPollState(input: {
  eventId: string;
  pollOpen: boolean;
  confirmedDateEn?: string;
  confirmedDateFr?: string;
}): Promise<CommunityActionResult> {
  try {
    const admin = await requireAdmin();
    if (!admin) return fail('You don’t have permission to do this.');
    if (!input?.eventId) return fail('Invalid item id.');

    const confirmedEn = (input.confirmedDateEn ?? '').trim();
    const confirmedFr = (input.confirmedDateFr ?? '').trim();
    if (confirmedEn.length > 160 || confirmedFr.length > 160) {
      return fail('That text is too long.');
    }

    const event = await db.communityEvent.findUnique({
      where: { id: input.eventId },
      select: { id: true },
    });
    if (!event) return fail('This item no longer exists. Refresh the page.');

    await db.communityEvent.update({
      where: { id: event.id },
      data: {
        pollOpen: Boolean(input.pollOpen),
        ...(input.confirmedDateEn !== undefined
          ? {
              confirmedDateEn: confirmedEn,
              confirmedDateFr: confirmedFr || confirmedEn,
            }
          : {}),
      },
    });

    revalidateCommunitySurfaces();
    return { ok: true };
  } catch (error) {
    console.error('setCommunityPollState failed', error);
    return fail('Something went wrong while saving. Please try again.');
  }
}

export async function deleteCommunityRegistration(input: {
  memberId: string;
}): Promise<CommunityActionResult> {
  try {
    const admin = await requireAdmin();
    if (!admin) return fail('You don’t have permission to do this.');
    if (!input?.memberId) return fail('Invalid item id.');

    await db.communityMember.deleteMany({
      where: { id: input.memberId },
    });

    revalidatePath('/community/manage');
    return { ok: true };
  } catch (error) {
    console.error('deleteCommunityRegistration failed', error);
    return fail('Something went wrong. Please try again.');
  }
}

export async function deleteCommunityPollResponse(input: {
  responseId: string;
}): Promise<CommunityActionResult> {
  try {
    const admin = await requireAdmin();
    if (!admin) return fail('You don’t have permission to do this.');
    if (!input?.responseId) return fail('Invalid item id.');

    await db.communityPollResponse.deleteMany({
      where: { id: input.responseId },
    });

    revalidatePath('/community/manage');
    return { ok: true };
  } catch (error) {
    console.error('deleteCommunityPollResponse failed', error);
    return fail('Something went wrong. Please try again.');
  }
}

export async function deleteCommunityEvent(input: {
  eventId: string;
}): Promise<CommunityActionResult> {
  try {
    const admin = await requireAdmin();
    if (!admin) return fail('You don’t have permission to do this.');
    if (!input?.eventId) return fail('Invalid item id.');

    await db.communityEvent.deleteMany({
      where: { id: input.eventId },
    });

    revalidateCommunitySurfaces();
    return { ok: true };
  } catch (error) {
    console.error('deleteCommunityEvent failed', error);
    return fail('Something went wrong. Please try again.');
  }
}
