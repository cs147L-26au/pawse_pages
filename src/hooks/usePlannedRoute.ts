// src/hooks/usePlannedRoute.ts — the Preferences map's router-backed plans:
// which end points are reachable, the loop path, and the walking path between
// chosen points. Each waits 400 ms after its inputs settle, then asks the
// walking router; stale requests are aborted and their responses dropped.
// The router calls live in src/lib/walkPlan.ts, shared with GO's walk plan,
// so the walk follows the same route this map shows.

import { useEffect, useState } from "react";

import type { LatLng } from "../config/routes";
import { fetchEndCandidates, fetchLoopPath, fetchPathOrStraight } from "../lib/walkPlan";

const DEBOUNCE_MS = 400;

/** Runs `job` 400 ms after the key changes; clears the result first and drops stale responses. */
function useDebounced<T>(
  key: string | null,
  job: (signal: AbortSignal) => Promise<T>,
  initial: T | null = null,
): T | null {
  const [result, setResult] = useState<T | null>(initial);

  useEffect(() => {
    setResult(initial);
    if (key === null) return;
    const ctrl = new AbortController();
    const timer: ReturnType<typeof setTimeout> = setTimeout(() => {
      job(ctrl.signal)
        .then((r) => {
          if (!ctrl.signal.aborted) setResult(r);
        })
        .catch((e) => {
          if (!ctrl.signal.aborted) console.warn("[plan] unexpected failure", e);
        });
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return result;
}

/** Allowed end points for a walk of `totalMinutes` from `start`; null while disabled or before the first result. */
export function useEndCandidates(start: LatLng | null, totalMinutes: number, enabled: boolean): LatLng[] | null {
  const key = enabled && start ? JSON.stringify([start, totalMinutes]) : null;
  return useDebounced<LatLng[]>(key, (signal) => fetchEndCandidates(start as LatLng, totalMinutes, signal));
}

/** A loop from `start` that takes about `totalMinutes`; null while disabled or before the first result. */
export function useLoopPath(start: LatLng | null, totalMinutes: number, enabled: boolean): LatLng[] | null {
  const key = enabled && start ? JSON.stringify([start, totalMinutes]) : null;
  return useDebounced<LatLng[]>(key, (signal) => fetchLoopPath(start as LatLng, totalMinutes, signal));
}

/** Walking path through `points`; the straight points until (or unless) the router answers. */
export function useWalkPath(points: LatLng[] | null): LatLng[] | null {
  const key = points ? JSON.stringify(points) : null;
  return useDebounced<LatLng[]>(key, (signal) => fetchPathOrStraight(points as LatLng[], signal), points);
}
