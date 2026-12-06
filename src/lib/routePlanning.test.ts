/// <reference types="node" />
// src/lib/routePlanning.test.ts — tests for the Preferences route-planning math
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  bearingDegrees,
  checkpointCount,
  checkpointFractions,
  pathMeters,
  plannedCheckpointCount,
  pointsAlongPath,
  loopScale,
  loopWaypoints,
  offsetMeters,
  reachablePoints,
  sampleRing,
  snapEnd,
  walkingBudget,
} from "./routePlanning.ts";
import { distanceMeters } from "./geo.ts";

const START = { latitude: 37.42586, longitude: -122.16478 };

test("checkpointCount", () => {
  assert.deepEqual([5, 10, 15, 20, 30, 60, 300].map(checkpointCount), [1, 2, 2, 3, 4, 8, 40]);
});
test("walkingBudget", () => {
  assert.deepEqual(walkingBudget(5), { min: 3, max: 4 });
  assert.deepEqual(walkingBudget(10), { min: 6, max: 8 });
  assert.deepEqual(walkingBudget(15), { min: 9, max: 12 });
  // Capped at MAX_CHECKPOINTS (4) reflections: 60 min → 4 checkpoints, not 8.
  assert.deepEqual(walkingBudget(60), { min: 40, max: 48 });
  assert.deepEqual(walkingBudget(300), { min: 280, max: 288 });
});
test("offsetMeters / bearingDegrees", () => {
  const east = offsetMeters(START, 90, 100);
  assert.ok(Math.abs(distanceMeters(START, east) - 100) < 0.5);
  assert.ok(Math.abs(bearingDegrees(START, east) - 90) < 0.5);
  assert.ok(Math.abs(bearingDegrees(START, offsetMeters(START, 350, 100)) - 350) < 0.5);
});
test("sampleRing", () => {
  const s = sampleRing(START, { min: 5, max: 9 });
  assert.equal(s.length, 72);
  assert.ok(Math.abs(distanceMeters(START, s[0]) - 300) < 1);  // min radius, due north
  assert.ok(Math.abs(s[0].longitude - START.longitude) < 1e-9);
  assert.ok(Math.abs(distanceMeters(START, s[24]) - 420) < 1); // mid radius
  assert.ok(Math.abs(distanceMeters(START, s[71]) - 540) < 1); // max radius
});
test("reachablePoints keeps only times inside the budget", () => {
  const a = offsetMeters(START, 0, 300), b = offsetMeters(START, 90, 300), c = offsetMeters(START, 180, 300);
  const out = reachablePoints(START, [{ point: a, minutes: 4 }, { point: b, minutes: 6 }, { point: c, minutes: 12 }], { min: 5, max: 9 });
  assert.deepEqual(out, [b]);
});
test("reachablePoints dedupes points within 25 m", () => {
  const a = offsetMeters(START, 0, 300), a2 = offsetMeters(a, 90, 10);
  assert.equal(reachablePoints(START, [{ point: a, minutes: 6 }, { point: a2, minutes: 6 }], { min: 5, max: 9 }).length, 1);
});
test("falls back to estimates when the router gave no times", () => {
  const near = offsetMeters(START, 0, 120), ok = offsetMeters(START, 90, 420); // 2 min, 7 min
  assert.deepEqual(reachablePoints(START, [{ point: near, minutes: null }, { point: ok, minutes: null }], { min: 5, max: 9 }), [ok]);
});
test("keeps the closest sample when none fit", () => {
  const far = offsetMeters(START, 0, 300), farther = offsetMeters(START, 90, 300);
  assert.deepEqual(reachablePoints(START, [{ point: far, minutes: 30 }, { point: farther, minutes: 12 }], { min: 5, max: 9 }), [farther]);
});
test("snapEnd", () => {
  const n = offsetMeters(START, 10, 300), e = offsetMeters(START, 90, 300), w = offsetMeters(START, 340, 300);
  assert.equal(snapEnd(null, [], START), null);
  assert.deepEqual(snapEnd(null, [e, n, w], START), n);  // closest to due north (10° beats 340°)
  assert.deepEqual(snapEnd(offsetMeters(START, 80, 280), [e, n, w], START), e); // nearest to the drop
});
test("loopWaypoints is an equilateral triangle sized to the budget midpoint", () => {
  const [s, w1, w2, back] = loopWaypoints(START, { min: 5, max: 9 }); // mid 7 min → 420 m perimeter
  assert.deepEqual(s, START); assert.deepEqual(back, START);
  for (const d of [distanceMeters(s, w1), distanceMeters(w1, w2), distanceMeters(w2, s)]) assert.ok(Math.abs(d - 140) < 1);
  assert.ok(Math.abs(distanceMeters(START, loopWaypoints(START, { min: 5, max: 9 }, 0.5)[1]) - 70) < 1);
});
test("loopScale", () => {
  assert.equal(loopScale(7, { min: 5, max: 9 }), null);
  assert.ok(Math.abs(loopScale(10, { min: 5, max: 9 })! - 0.7) < 1e-9);
});

test("plannedCheckpointCount caps at 4", () => {
  assert.deepEqual([5, 10, 15, 20, 30, 60, 300].map(plannedCheckpointCount), [1, 2, 2, 3, 4, 4, 4]);
});
test("checkpointFractions", () => {
  assert.deepEqual(checkpointFractions(2, false), [0.5, 1]);
  assert.deepEqual(checkpointFractions(4, true), [0.25, 0.5, 0.75, 1]);
  assert.deepEqual(checkpointFractions(1, false), [1]);
  assert.deepEqual(checkpointFractions(1, true), [0.5]); // not at the start of a loop
  assert.deepEqual(checkpointFractions(0, false), []);
});
test("pointsAlongPath", () => {
  const north = offsetMeters(START, 0, 100);
  const ne = offsetMeters(north, 90, 100);
  const path = [START, north, ne];
  assert.ok(Math.abs(pathMeters(path) - 200) < 1);
  const [q, half, end, start] = pointsAlongPath(path, [0.25, 0.5, 1, 0]);
  assert.ok(distanceMeters(q, offsetMeters(START, 0, 50)) < 1);
  assert.ok(distanceMeters(half, north) < 1);
  assert.ok(distanceMeters(end, ne) < 1e-6);
  assert.ok(distanceMeters(start, START) < 1e-6);
  assert.deepEqual(pointsAlongPath([START], [0.5]), [START]);
  assert.deepEqual(pointsAlongPath([], [0.5]), []);
});

test("removeSpurs drops an out-and-back dead end but keeps a loop", async () => {
  const { removeSpurs } = await import("./routePlanning.ts");
  const at = (n: number, e: number) => ({ latitude: 37.4 + n / 111320, longitude: -122.16 + e / 88000 });
  // East 200 m, then a 100 m spur north and back, then on east 200 m.
  const spur = [at(0, 0), at(0, 100), at(0, 200), at(50, 200), at(100, 200), at(50, 200), at(0, 200), at(0, 300), at(0, 400)];
  const cleaned = removeSpurs(spur);
  assert.ok(!cleaned.some((p) => p.latitude > 37.4 + 60 / 111320), "spur removed");
  assert.equal(cleaned[cleaned.length - 1], spur[spur.length - 1]);
  // A square loop back to the start stays whole.
  const loop = [at(0, 0), at(0, 100), at(100, 100), at(100, 0), at(0, 0)];
  assert.equal(removeSpurs(loop).length, loop.length);
});

test("loopWaypoints heading turns the loop without changing its size", () => {
  const budget = { min: 5, max: 9 };
  const [, n1, n2] = loopWaypoints(START, budget);
  const [, t1, t2] = loopWaypoints(START, budget, 1, 180);
  // Turned 180°: the first corner now sits south of the start, the same distance away.
  assert.ok(n1.latitude > START.latitude && t1.latitude < START.latitude);
  assert.ok(Math.abs(distanceMeters(START, t1) - distanceMeters(START, n1)) < 1);
  assert.ok(Math.abs(distanceMeters(START, t2) - distanceMeters(START, n2)) < 1);
});
