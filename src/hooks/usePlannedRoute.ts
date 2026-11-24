// src/hooks/usePlannedRoute.ts — the Preferences map's router-backed plans:
// which end points are reachable, the loop path, and the walking path between
// chosen points. Each waits 400 ms after its inputs settle, then asks the
// walking router; stale requests are aborted and their responses dropped.

import { useEffect, useState } from "react";

import type { LatLng } from "../config/routes";
import { fetchWalkingMinutes, fetchWalkingPath } from "../lib/router";
import { loopScale, loopWaypoints, reachablePoints, sampleRing, walkingBudget } from "../lib/routePlanning";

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
  return useDebounced<LatLng[]>(key, async (signal) => {
    const s = start as LatLng;
    const budget = walkingBudget(totalMinutes);
    const samples = sampleRing(s, budget);
    try {
      const timed = await fetchWalkingMinutes(s, samples, signal);
      return reachablePoints(s, timed, budget);
    } catch (e) {
      if (signal.aborted) throw e;
      console.warn("[plan] walking times unavailable, using straight-line estimate", e);
      return reachablePoints(s, samples.map((p) => ({ point: p, minutes: null })), budget);
    }
  });
}

/** A loop from `start` that takes about `totalMinutes`; null while disabled or before the first result. */
export function useLoopPath(start: LatLng | null, totalMinutes: number, enabled: boolean): LatLng[] | null {
  const key = enabled && start ? JSON.stringify([start, totalMinutes]) : null;
  return useDebounced<LatLng[]>(key, async (signal) => {
    const s = start as LatLng;
    const budget = walkingBudget(totalMinutes);
    const waypoints = loopWaypoints(s, budget);
    try {
      const first = await fetchWalkingPath(waypoints, signal);
      const scale = first.minutes > 0 ? loopScale(first.minutes, budget) : null;
      if (scale === null) return first.path;
      try {
        return (await fetchWalkingPath(loopWaypoints(s, budget, scale), signal)).path;
      } catch (e) {
        if (signal.aborted) throw e;
        console.warn("[plan] loop rescale unavailable, keeping the first path", e);
        return first.path;
      }
    } catch (e) {
      if (signal.aborted) throw e;
      console.warn("[plan] loop route unavailable, using straight lines", e);
      return waypoints;
    }
  });
}

/** Walking path through `points`; the straight points until (or unless) the router answers. */
export function useWalkPath(points: LatLng[] | null): LatLng[] | null {
  const key = points ? JSON.stringify(points) : null;
  return useDebounced<LatLng[]>(
    key,
    async (signal) => {
      try {
        return (await fetchWalkingPath(points as LatLng[], signal)).path;
      } catch (e) {
        if (signal.aborted) throw e;
        console.warn("[plan] walking path unavailable, using straight lines", e);
        return points as LatLng[];
      }
    },
    points,
  );
}
