/// <reference types="node" />
// src/lib/routePlanning.test.ts — tests for the Preferences route-planning math
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  bearingDegrees,
  checkpointCount,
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
  assert.deepEqual(walkingBudget(5), { min: 1, max: 2 });
  assert.deepEqual(walkingBudget(10), { min: 1, max: 4 });
  assert.deepEqual(walkingBudget(15), { min: 5, max: 9 });
  assert.deepEqual(walkingBudget(60), { min: 20, max: 36 });
  assert.deepEqual(walkingBudget(300), { min: 100, max: 180 });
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
