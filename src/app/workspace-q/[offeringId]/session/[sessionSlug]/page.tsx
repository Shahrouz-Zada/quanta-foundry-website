// =============================================================================
// Learning Session 01 — Prototype Page
// Route: /workspace-q/learning-sessions/session-01
//
// SAFEGUARDS:
//   • robots: { index: false, follow: false }  — excluded from search engines
//   • Returns 404 unless LEARNING_SESSIONS_PROTOTYPE=true in environment
//   • No links from production navigation point here
//   • Do NOT merge to main until reviewed and approved via Vercel Preview
// =============================================================================

import { notFound, redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { getLearnerSessionState, requireOfferingRole } from '@/lib/dal';
import { prisma } from '@/lib/prisma';
import SessionLayout from '@/components/session/SessionLayout';
import { EnrollmentRole } from '@prisma/client';
import { auth } from '@/auth';
import { toLearningSession } from '@/lib/session-content-adapter';
import type { BriefContent } from '@/types/learning-session';
import { getTx } from '@/lib/lang-server';

export async function generateMetadata(): Promise<Metadata> {
  const tx = await getTx();
  return {
    title: `Workspace Q — ${tx('Learning Session')}`,
    description: `Quanta Foundry ${tx('Learning Session')}`,
    robots: { index: false, follow: false },
  };
}

export default async function LearningSessionPage(
  props: { params: Promise<{ offeringId: string; sessionSlug: string }> }
) {
  const { offeringId, sessionSlug } = await props.params;

  // 1. Resolve the Offering from the URL slug
  const offering = await prisma.offering.findUnique({
    where: { slug: offeringId }
  });

  if (!offering) {
    notFound();
  }

  // The URL the user actually asked for — must survive the sign-in round trip.
  const requestedPath = `/workspace-q/${offeringId}/session/${sessionSlug}`;

  // 2. Check if user is logged in; redirect to sign-in if not, preserving
  //    the destination via callbackUrl so Google OAuth returns here instead
  //    of dropping the user on the dashboard.
  const session = await auth();
  if (!session?.user?.id) {
    redirect(`/workspace-q/signin?callbackUrl=${encodeURIComponent(requestedPath)}`);
  }

  // 3. Authorize — redirect to workspace dashboard if not enrolled.
  //    (Logged in but not enrolled is a different failure mode than "not
  //    logged in", so this intentionally does NOT go through sign-in again —
  //    but it does tell the dashboard why, instead of silently bouncing.)
  try {
    await requireOfferingRole(offering.id, [EnrollmentRole.LEARNER, EnrollmentRole.INSTRUCTOR]);
  } catch {
    redirect('/workspace-q?error=not-enrolled');
  }

  // 4. Resolve the OfferingSession
  // `findFirst` with no explicit order is only safe as long as exactly one
  // OfferingSession row ever matches. seed.ts's own upsert logic guarantees
  // that going forward, but this is cheap defense-in-depth against any other
  // way a duplicate could land here (a manual DB fix, a future migration
  // that isn't as careful) — always resolve to the most recently created
  // row rather than whatever order Postgres happens to return.
  const offeringSession = await prisma.offeringSession.findFirst({
    where: {
      offeringId: offering.id,
      sessionVersion: {
        session: { slug: sessionSlug }
      }
    },
    orderBy: { createdAt: 'desc' },
    select: { id: true, order: true }
  });

  if (!offeringSession) {
    notFound();
  }

  // 5. Fetch the full state (content + user progress + user responses)
  const state = await getLearnerSessionState(offeringSession.id);

  // The stored `content` Json uses the authored SessionContent schema
  // (block-based stages, `summary`, `estimatedMinutes`), while this UI renders
  // the LearningSession shape (flattened prompts/resources, `outputBadges`,
  // `estimatedTime`). Casting between them compiled but crashed at runtime on
  // `session.outputBadges.map(...)`, since that field does not exist in the
  // stored content. Convert explicitly instead.
  const sessionContent = toLearningSession(state.sessionVersion.content, {
    sessionNumber: offeringSession.order,
  });

  // The Prediction Problem Brief (Build stage) is a Project/Artifact, not
  // session content — state.artifacts is already scoped to this learner's
  // own 'prediction-brief' artifact for this session (see dal.ts). Nothing
  // exists yet for a learner who has never typed into it, hence the
  // optional chain; SessionLayout falls back to an empty brief itself.
  const initialBrief = state.artifacts[0]?.versions[0]?.content as BriefContent | undefined;

  return (
    <SessionLayout
      session={sessionContent}
      offeringSessionId={offeringSession.id}
      initialProgress={state.progress}
      initialResponses={state.responses}
      initialBrief={initialBrief}
    />
  );
}
