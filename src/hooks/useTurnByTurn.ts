// src/hooks/useTurnByTurn.ts — the next turn on your walk, for the directions
// banner and spoken directions.
//
// Asks the walking router once for turn-by-turn steps through the start and
// every checkpoint, then follows along: a maneuver is done when you're within
// PASSED_M of it, and reaching a checkpoint (by GPS or the demo long-press)
// jumps ahead to the next leg. Returns null until the router answers, or if it
// can't be reached (the walk still works, just without directions).

import { useEffect, useMemo, useState } from "react";

import type { LatLng } from "../config/routes";
import { distanceMeters } from "../lib/geo";
import { fetchWalkingSteps, type Maneuver } from "../lib/router";

const PASSED_M = 15;

export type NextTurn = { maneuver: Maneuver; meters: number | null; index: number };

export function useTurnByTurn(points: LatLng[] | null, current: LatLng | null, reachedCount: number): NextTurn | null {
  const key = points ? JSON.stringify(points) : null;
  const [steps, setSteps] = useState<Maneuver[] | null>(null);
  const [cursor, setCursor] = useState(0);

  useEffect(() => {
    setSteps(null);
    setCursor(0);
    if (!points) return;
    const ctrl = new AbortController();
    fetchWalkingSteps(points, ctrl.signal)
      .then((s) => !ctrl.signal.aborted && setSteps(s))
      .catch((e) => !ctrl.signal.aborted && console.warn("[directions] steps unavailable", e));
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // Reached a checkpoint → skip to the first maneuver of the next leg.
  useEffect(() => {
    if (!steps) return;
    const first = steps.findIndex((m) => m.leg >= reachedCount);
    if (first >= 0) setCursor((c) => Math.max(c, first));
  }, [steps, reachedCount]);

  // Walked past the next maneuver → move on.
  useEffect(() => {
    if (!steps || !current) return;
    const m = steps[cursor];
    if (m && m.type !== "arrive" && cursor < steps.length - 1 && distanceMeters(current, m.location) < PASSED_M) {
      setCursor(cursor + 1);
    }
  }, [steps, current, cursor]);

  return useMemo(() => {
    const m = steps?.[cursor];
    if (!m) return null;
    return { maneuver: m, meters: current ? distanceMeters(current, m.location) : null, index: cursor };
  }, [steps, cursor, current]);
}
