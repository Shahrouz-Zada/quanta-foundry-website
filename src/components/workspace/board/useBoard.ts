'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { getBoard, type BoardResult } from '@/app/workspace-q/classes/board-actions';
import type { BoardView } from '@/lib/live-board-server';

/**
 * The board of one day, kept fresh: polls the server (skipping unchanged
 * states and hidden tabs) and applies the result of every action at once.
 */
export function useBoard(offeringId: string, initial: BoardView, pollMs: number) {
  const [view, setView] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const offset = useRef(initial.serverNow - Date.now());
  const latest = useRef(view);
  latest.current = view;

  const apply = useCallback((next: BoardView) => {
    offset.current = next.serverNow - Date.now();
    setView(next);
  }, []);

  const refresh = useCallback(
    async (force = false) => {
      const cur = latest.current;
      const r = await getBoard({ offeringId, day: cur.day, since: force ? undefined : cur.version });
      if (r.ok && r.view) apply(r.view);
    },
    [offeringId, apply],
  );

  useEffect(() => {
    const timer = setInterval(() => {
      if (!document.hidden) void refresh();
    }, pollMs);
    return () => clearInterval(timer);
  }, [refresh, pollMs]);

  /** Runs a board action; the server answers with the new board. */
  const run = useCallback(
    async (action: () => Promise<BoardResult>) => {
      setPending(true);
      setError(null);
      try {
        const r = await action();
        if (r.ok && r.view) apply(r.view);
        else if (!r.ok) setError(r.error);
      } finally {
        setPending(false);
      }
    },
    [apply],
  );

  /** Switch day (staff): loads that day's board. */
  const goToDay = useCallback(
    async (day: string) => {
      const r = await getBoard({ offeringId, day });
      if (r.ok && r.view) apply(r.view);
    },
    [offeringId, apply],
  );

  /** Server time now (for the think-time countdown on every screen). */
  const now = useCallback(() => Date.now() + offset.current, []);

  return { view, run, pending, error, setError, refresh, goToDay, now };
}

/** A clock that re-renders every 250 ms while `active`. */
export function useTicker(active: boolean) {
  const [, setTick] = useState(0);
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => setTick((n) => n + 1), 250);
    return () => clearInterval(t);
  }, [active]);
}

export const TEAM_COLORS = ['#2F8174', '#C08A1E', '#3B7DD8', '#C2410C', '#7C3AED', '#DB2777', '#0E7490', '#4D7C0F'];
export const teamColor = (index: number) => TEAM_COLORS[index % TEAM_COLORS.length];

export const mmss = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

/** The reporter's state as the screen should show it now ("thinking" ends when the think time is over). */
export function viewState(r: { state: 'thinking' | 'asking' | 'result'; until: number } | null, now: number) {
  if (!r) return null;
  return r.state === 'thinking' && now >= r.until ? 'asking' : r.state;
}

/** Whether this browser can show an element full screen (known only after the page loads). */
export function useFullscreenAvailable() {
  const [ok, setOk] = useState(false);
  useEffect(() => setOk(!!document.fullscreenEnabled), []);
  return ok;
}
