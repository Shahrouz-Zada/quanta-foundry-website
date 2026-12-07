// =============================================================================
// Workspace Q · Today's Session & Smart Ongoing-Session Detection (V3.1+)
// Pure rules, no I/O. Resolves which session is active on the "Today" tab:
//   1. Instructor pin (Offering.todaySessionId), if set and valid.
//   2. Smart automatic detection:
//      a) Session scheduled on today's calendar date (Europe/Paris) or within
//         its live window (-3h to +6h around startsAt);
//      b) Session with an ongoing open published activity (or latest board /
//         material / activity action among started or undated sessions);
//      c) Nearest upcoming scheduled session, else latest session with released
//         student content, else the first session.
// =============================================================================

import type { ActivitySummary } from '@/lib/workspace-activities-server';
import type { SessionView } from '@/lib/workspace-materials-server';

const LIVE_LEAD_MS = 3 * 60 * 60 * 1000;
const LIVE_TRAIL_MS = 6 * 60 * 60 * 1000;

function parisDayKey(date: Date): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Europe/Paris',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

export interface TodaySessionResolution {
  sessionId: string | null;
  mode: 'pinned' | 'auto';
}

export function resolveTodaySession(
  sessions: SessionView[],
  activities: ActivitySummary[],
  pinnedSessionId: string | null,
  now = new Date(),
  latestBoardSessionId: string | null = null,
): TodaySessionResolution {
  if (sessions.length === 0) return { sessionId: null, mode: 'auto' };

  // 1. Explicit instructor choice in Edit mode
  if (pinnedSessionId && sessions.some((s) => s.id === pinnedSessionId)) {
    return { sessionId: pinnedSessionId, mode: 'pinned' };
  }

  const nowMs = now.getTime();
  const todayKey = parisDayKey(now);

  // 2a. Live window or scheduled on today's calendar day in Europe/Paris
  const liveOrToday = sessions.find((s) => {
    if (!s.startsAt) return false;
    const startMs = new Date(s.startsAt).getTime();
    if (!Number.isFinite(startMs)) return false;
    if (nowMs >= startMs - LIVE_LEAD_MS && nowMs <= startMs + LIVE_TRAIL_MS) return true;
    return parisDayKey(new Date(startMs)) === todayKey;
  });
  if (liveOrToday) return { sessionId: liveOrToday.id, mode: 'auto' };

  // 2b. Active live board linked to a session's exit quiz
  if (latestBoardSessionId && sessions.some((s) => s.id === latestBoardSessionId)) {
    return { sessionId: latestBoardSessionId, mode: 'auto' };
  }

  // 2c. Session with currently open published activities (prefer most recently updated / highest session)
  const openBySession = new Map<string, number>();
  for (const a of activities) {
    if (!a.sessionId || !a.visible || a.window !== 'open') continue;
    const ts = a.updatedAt ? new Date(a.updatedAt).getTime() : 0;
    const prev = openBySession.get(a.sessionId) ?? -1;
    if (ts > prev) openBySession.set(a.sessionId, ts);
  }
  if (openBySession.size > 0) {
    const openSessions = sessions.filter((s) => openBySession.has(s.id));
    openSessions.sort((a, b) => {
      const diff = (openBySession.get(b.id) ?? 0) - (openBySession.get(a.id) ?? 0);
      return diff !== 0 ? diff : b.number - a.number;
    });
    return { sessionId: openSessions[0].id, mode: 'auto' };
  }

  // 2d. Latest action (material upload or published activity update) among sessions that aren't still in the future
  let bestActionSessionId: string | null = null;
  let bestActionTs = -1;
  for (const s of sessions) {
    const startMs = s.startsAt ? new Date(s.startsAt).getTime() : null;
    if (startMs !== null && startMs > nowMs) continue; // future scheduled session
    if (s.releasePending) continue;

    let latestTs = -1;
    for (const m of s.materials) {
      if (!m.released) continue;
      const mTs = m.current?.uploadedAt ? new Date(m.current.uploadedAt).getTime() : 0;
      if (mTs > latestTs) latestTs = mTs;
    }
    for (const a of activities) {
      if (a.sessionId !== s.id || !a.visible) continue;
      const aTs = a.updatedAt ? new Date(a.updatedAt).getTime() : 0;
      if (aTs > latestTs) latestTs = aTs;
    }
    if (latestTs >= bestActionTs && (s.materials.some((m) => m.released) || activities.some((a) => a.sessionId === s.id && a.visible))) {
      bestActionTs = latestTs;
      bestActionSessionId = s.id;
    }
  }
  if (bestActionSessionId) return { sessionId: bestActionSessionId, mode: 'auto' };

  // 2e. Nearest upcoming scheduled session
  const upcoming = sessions.find((s) => s.startsAt && new Date(s.startsAt).getTime() > nowMs);
  if (upcoming) return { sessionId: upcoming.id, mode: 'auto' };

  // 2f. Latest session with any visible content, else first session
  const withContent = [...sessions]
    .reverse()
    .find(
      (s) =>
        s.materials.length > 0 || activities.some((a) => a.sessionId === s.id && a.visible),
    );
  return { sessionId: (withContent ?? sessions[0]).id, mode: 'auto' };
}
