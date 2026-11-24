// src/lib/routePlanning.ts — pure math for planning a walk from the Preferences screen
// (time budget, sample points, snapping, loop geometry). No React or native imports.
import type { LatLng } from "../config/routes";
import { distanceMeters } from "./geo.ts";

/** Allowed walking time in minutes. */
export type Budget = { min: number; max: number };
/** A candidate point with its walking time from the start (null = router gave none). */
export type Timed = { point: LatLng; minutes: number | null };

/** Straight-line walking speed used for estimates, in meters per minute. */
export const STRAIGHT_M_PER_MIN = 60;

const M_PER_DEG_LAT = 111320;
const BEARING_COUNT = 24;
const DEDUPE_M = 25;

/** Number of checkpoints for a total time: one per 7.5 minutes, at least 1. */
export function checkpointCount(totalMinutes: number): number {
  return Math.max(1, Math.ceil(totalMinutes / 7.5));
}

/** Walking-time budget: total minus 3-5 minutes of reflection per checkpoint. */
export function walkingBudget(totalMinutes: number): Budget {
  const k = checkpointCount(totalMinutes);
  return {
    min: Math.max(1, totalMinutes - 5 * k),
    max: Math.max(1, totalMinutes - 3 * k),
  };
}

/** Point `meters` from `from` along `bearingDeg` (0 = north, clockwise); flat-earth approximation. */
export function offsetMeters(from: LatLng, bearingDeg: number, meters: number): LatLng {
  const b = (bearingDeg * Math.PI) / 180;
  const cosLat = Math.cos((from.latitude * Math.PI) / 180);
  return {
    latitude: from.latitude + (meters * Math.cos(b)) / M_PER_DEG_LAT,
    longitude: from.longitude + (meters * Math.sin(b)) / (M_PER_DEG_LAT * cosLat),
  };
}

/** Bearing from `from` to `to` in degrees, in [0, 360). */
export function bearingDegrees(from: LatLng, to: LatLng): number {
  const cosLat = Math.cos((from.latitude * Math.PI) / 180);
  const dx = (to.longitude - from.longitude) * cosLat;
  const dy = to.latitude - from.latitude;
  const deg = (Math.atan2(dx, dy) * 180) / Math.PI;
  return ((deg % 360) + 360) % 360;
}

/** Straight-line walking minutes between two points. */
export function estimateMinutes(from: LatLng, to: LatLng): number {
  return distanceMeters(from, to) / STRAIGHT_M_PER_MIN;
}

/** 24 bearings x 3 radii (budget min, mid, max); radius-major, so the min ring comes first. */
export function sampleRing(start: LatLng, budget: Budget): LatLng[] {
  const mids = (budget.min + budget.max) / 2;
  const points: LatLng[] = [];
  for (const minutes of [budget.min, mids, budget.max]) {
    for (let i = 0; i < BEARING_COUNT; i++) {
      points.push(offsetMeters(start, i * (360 / BEARING_COUNT), minutes * STRAIGHT_M_PER_MIN));
    }
  }
  return points;
}

/** Samples whose walking time fits the budget, deduped within 25 m, in input order. */
export function reachablePoints(start: LatLng, samples: Timed[], budget: Budget): LatLng[] {
  if (samples.length === 0) return [];
  const timed = samples.every((s) => s.minutes === null)
    ? samples.map((s) => ({ point: s.point, minutes: estimateMinutes(start, s.point) as number | null }))
    : samples;
  let kept = timed.filter((s) => s.minutes !== null && s.minutes >= budget.min && s.minutes <= budget.max);
  if (kept.length === 0) {
    const target = (budget.min + budget.max) / 2;
    let best: Timed | null = null;
    for (const s of timed) {
      if (s.minutes === null) continue;
      if (best === null || Math.abs(s.minutes - target) < Math.abs(best.minutes! - target)) best = s;
    }
    kept = best ? [best] : [];
  }
  const out: LatLng[] = [];
  for (const { point } of kept) {
    if (!out.some((p) => distanceMeters(p, point) < DEDUPE_M)) out.push(point);
  }
  return out;
}

/**
 * Pick the allowed end point: nearest to the dropped pin, or with no pin the one
 * closest to due north of the start. Null when nothing is allowed.
 */
export function snapEnd(current: LatLng | null, allowed: LatLng[], start: LatLng): LatLng | null {
  let best: LatLng | null = null;
  let bestScore = Infinity;
  for (const p of allowed) {
    const score = current
      ? distanceMeters(current, p)
      : Math.min(bearingDegrees(start, p), 360 - bearingDegrees(start, p));
    if (score < bestScore) {
      best = p;
      bestScore = score;
    }
  }
  return best;
}

/** Equilateral-triangle loop `[start, W1, W2, start]` with perimeter = budget midpoint x scale. */
export function loopWaypoints(start: LatLng, budget: Budget, scale = 1): LatLng[] {
  const mid = (budget.min + budget.max) / 2;
  const side = ((mid * STRAIGHT_M_PER_MIN) / 3) * scale;
  return [start, offsetMeters(start, 330, side), offsetMeters(start, 30, side), start];
}

/** Factor to shrink/grow the loop so it fits the budget, or null if already inside it. */
export function loopScale(actualMinutes: number, budget: Budget): number | null {
  if (actualMinutes >= budget.min && actualMinutes <= budget.max) return null;
  return (budget.min + budget.max) / 2 / actualMinutes;
}
