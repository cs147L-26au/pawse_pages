/// <reference types="node" />
import assert from "node:assert/strict";
import test from "node:test";

import { BLUR_CAP_PX, TRAIL_SPACING, blurRamp, trailOpacity } from "./motionBlur.ts";

const near = (a: number, b: number) => Math.abs(a - b) < 1e-9;

test("MIN's blur ramps over 10% of its slot at every text size", () => {
  for (const extent of [21, 24, 29]) assert.ok(near(blurRamp(extent), 0.1 * extent), `extent ${extent}`);
});

test("the carousel's blur is capped as tight as MIN's", () => {
  assert.ok(near(blurRamp(195), 3.2));
  assert.ok(near(blurRamp(1000), blurRamp(BLUR_CAP_PX)));
});

test("the cap stays above MIN's largest slot, so MIN is never capped", () => {
  assert.ok(BLUR_CAP_PX >= 29);
});

test("trail copies stay within a few px at the cap", () => {
  // The furthest of 2 trails at full (capped) lag: separate ghosts beyond ~5 px.
  assert.ok(near(BLUR_CAP_PX * TRAIL_SPACING * 2, 4.48));
});

test("trail copies fade with distance", () => {
  assert.deepEqual([1, 2].map(trailOpacity), [0.3, 0.15]);
});
