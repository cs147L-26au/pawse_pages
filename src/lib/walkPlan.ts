// src/lib/walkPlan.ts — turn the saved Preferences into the actual walk.
//
// GO on the landing screen (left phone) calls planWalk() with where the phone
// is now and the saved preferences, then hands the result to the walk screen
// through setPlannedWalk() / getPlannedWalk().
//
//   Loop on:  a loop from here that takes about the walking budget (the same
//             path the Preferences map shows).
//   Loop off: a walk from here to the saved end point. The phone may have
//             moved since SAVE, so the end is re-checked against the time
//             budget from the current position and snapped to the nearest
//             reachable point (checklist item 5 in src/lib/preferences.ts).
//
// Checkpoints (A–D, capped: see MAX_CHECKPOINTS in routePlanning.ts) are
// spread evenly along the walking path, the last one at the end.
//
// The router-backed steps (fetchLoopPath, fetchEndCandidates) are shared with
// the Preferences map's hooks (src/hooks/usePlannedRoute.ts), so the map and
// the walk plan the same route. Every step falls back to straight-line
// estimates if the router can't be reached.

import * as Location from "expo-location";

import type { Preferences } from "../config/preferences";
import type { Checkpoint, LatLng, Route } from "../config/routes";
import type { WalkType } from "../config/walkTypes";
import type { WalkCheckpoint } from "./db";
import { formatMinutes } from "./formatTime";
import { fetchWalkingMinutes, fetchWalkingPath } from "./router";
import {
  checkpointFractions,
  loopScale,
  loopWaypoints,
  offsetMeters,
  plannedCheckpointCount,
  pointsAlongPath,
  reachablePoints,
  removeSpurs,
  sampleRing,
  snapEnd,
  STRAIGHT_M_PER_MIN,
  walkingBudget,
} from "./routePlanning";

const CHECKPOINT_IDS: Checkpoint["id"][] = ["A", "B", "C", "D"];

// ── Shared with the Preferences map ────────────────────────────────────────

/**
 * A loop from `start` that takes about the walking budget for `totalMinutes`.
 * `heading` turns the loop (degrees clockwise; 0 = heads north first).
 */
export async function fetchLoopPath(start: LatLng, totalMinutes: number, signal?: AbortSignal, heading = 0): Promise<LatLng[]> {
  const budget = walkingBudget(totalMinutes);
  const waypoints = loopWaypoints(start, budget, 1, heading);
  try {
    const first = await fetchWalkingPath(waypoints, signal);
    const scale = first.minutes > 0 ? loopScale(first.minutes, budget) : null;
    if (scale === null) return removeSpurs(first.path);
    try {
      return removeSpurs((await fetchWalkingPath(loopWaypoints(start, budget, scale, heading), signal)).path);
    } catch (e) {
      if (signal?.aborted) throw e;
      console.warn("[plan] loop rescale unavailable, keeping the first path", e);
      return removeSpurs(first.path);
    }
  } catch (e) {
    if (signal?.aborted) throw e;
    console.warn("[plan] loop route unavailable, using straight lines", e);
    return waypoints;
  }
}

/** End points reachable from `start` within the walking budget for `totalMinutes`. */
export async function fetchEndCandidates(start: LatLng, totalMinutes: number, signal?: AbortSignal): Promise<LatLng[]> {
  const budget = walkingBudget(totalMinutes);
  const samples = sampleRing(start, budget);
  try {
    const timed = await fetchWalkingMinutes(start, samples, signal);
    return reachablePoints(start, timed, budget);
  } catch (e) {
    if (signal?.aborted) throw e;
    console.warn("[plan] walking times unavailable, using straight-line estimate", e);
    return reachablePoints(start, samples.map((p) => ({ point: p, minutes: null })), budget);
  }
}

/** Walking path through `points`, or straight lines if the router can't be reached. */
export async function fetchPathOrStraight(points: LatLng[], signal?: AbortSignal): Promise<LatLng[]> {
  try {
    return removeSpurs((await fetchWalkingPath(points, signal)).path);
  } catch (e) {
    if (signal?.aborted) throw e;
    console.warn("[plan] walking path unavailable, using straight lines", e);
    return points;
  }
}

// ── The walk plan ──────────────────────────────────────────────────────────

export type PlannedWalk = {
  route: Route; // start + checkpoints A.. along the path
  path: LatLng[]; // the walking path to draw
  plannedMinutes: number;
  walkType: WalkType;
  endsInLoop: boolean;
};

/**
 * Plan a walk from `start`. `random`: a loop in a random direction (same
 * length and walk type), ignoring any saved end point. Used when nothing is
 * saved, and by long-pressing GO.
 */
export async function planWalk(
  start: LatLng,
  prefs: Preferences,
  signal?: AbortSignal,
  { random = false }: { random?: boolean } = {},
): Promise<PlannedWalk> {
  const { plannedMinutes, walkType } = prefs;
  const endsInLoop = random || prefs.endsInLoop;
  let path: LatLng[];
  if (endsInLoop) {
    path = await fetchLoopPath(start, plannedMinutes, signal, random ? Math.random() * 360 : 0);
  } else {
    const candidates = await fetchEndCandidates(start, plannedMinutes, signal);
    // No reachable point at all (shouldn't happen): head north for the budget.
    const fallback = offsetMeters(start, 0, walkingBudget(plannedMinutes).min * STRAIGHT_M_PER_MIN);
    const end = snapEnd(prefs.end, candidates, start) ?? fallback;
    path = await fetchPathOrStraight([start, end], signal);
  }

  const count = plannedCheckpointCount(plannedMinutes);
  const points = pointsAlongPath(path, checkpointFractions(count, endsInLoop));
  const checkpoints: Checkpoint[] = points.map((coordinate, i) => ({
    id: CHECKPOINT_IDS[i],
    label: `Checkpoint ${CHECKPOINT_IDS[i]}`,
    coordinate,
  }));

  return {
    route: {
      name: `${formatMinutes(plannedMinutes)} ${endsInLoop ? "loop" : "walk"}`,
      start: { label: "Your start", coordinate: start },
      checkpoints,
    },
    path,
    plannedMinutes,
    walkType,
    endsInLoop,
  };
}

// ── Handing the plan to the walk screen ────────────────────────────────────
// Set by GO on the landing screen just before it opens /walk. null = no plan
// (e.g. GO couldn't plan one), and the walk screen uses HARDCODED_WALK.
let planned: PlannedWalk | null = null;

export function setPlannedWalk(plan: PlannedWalk | null) {
  planned = plan;
}

export function getPlannedWalk(): PlannedWalk | null {
  return planned;
}

// ── Location helpers ───────────────────────────────────────────────────────

/** Where the phone is now (a recent fix if there is one), or null after `timeoutMs`. */
export async function currentPosition(timeoutMs = 10000): Promise<LatLng | null> {
  const { status } = await Location.requestForegroundPermissionsAsync().catch(() => ({ status: "denied" }));
  if (status !== "granted") return null;
  const read = (async () => {
    const pos =
      (await Location.getLastKnownPositionAsync({ maxAge: 60_000 }).catch(() => null)) ??
      (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }).catch(() => null));
    return pos ? { latitude: pos.coords.latitude, longitude: pos.coords.longitude } : null;
  })();
  const timeout = new Promise<null>((resolve) => setTimeout(() => resolve(null), timeoutMs));
  return Promise.race([read, timeout]);
}

/** Checkpoints as stored in walks.checkpoints (place names filled in later). */
export function toWalkCheckpoints(route: Route): WalkCheckpoint[] {
  return route.checkpoints.map((c) => ({
    id: c.id,
    lat: c.coordinate.latitude,
    lng: c.coordinate.longitude,
    place: null,
  }));
}

/**
 * The nearest street name for each checkpoint (phone's reverse geocoding),
 * e.g. "Escondido Rd". null where the lookup finds nothing or fails.
 * Past Pages names cards from these ("Near Escondido Rd A").
 */
export async function lookUpPlaces(checkpoints: WalkCheckpoint[]): Promise<WalkCheckpoint[]> {
  return Promise.all(
    checkpoints.map(async (c) => {
      try {
        const [hit] = await Location.reverseGeocodeAsync({ latitude: c.lat, longitude: c.lng });
        return { ...c, place: hit?.street ?? hit?.name ?? null };
      } catch (e) {
        console.warn(`[plan] no place name for checkpoint ${c.id}`, e);
        return c;
      }
    }),
  );
}
