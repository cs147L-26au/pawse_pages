/// <reference types="node" />
import assert from "node:assert/strict";
import test from "node:test";

import { blurProfile, type Range } from "./motionBlur.ts";

/** Clamp + linear interpolation, like Animated's extrapolate: "clamp". */
function at(range: Range, x: number): number {
  const { inputRange: xs, outputRange: ys } = range;
  if (x <= xs[0]) return ys[0];
  if (x >= xs[xs.length - 1]) return ys[ys.length - 1];
  for (let i = 1; i < xs.length; i++) {
    if (x <= xs[i]) {
      const t = (x - xs[i - 1]) / (xs[i] - xs[i - 1]);
      return ys[i - 1] + t * (ys[i] - ys[i - 1]);
    }
  }
  return ys[ys.length - 1];
}

const near = (a: number, b: number) => Math.abs(a - b) < 1e-9;
const nearAll = (a: number[], b: number[]) => a.length === b.length && a.every((v, i) => near(v, b[i]));

test("MIN keeps today's blur at every text size", () => {
  for (const extent of [21, 24, 29]) {
    const p = blurProfile(extent, 2);
    assert.ok(nearAll(p.blur.inputRange, [-extent, -0.1 * extent, 0, 0.1 * extent, extent]));
    assert.deepEqual(p.blur.outputRange, [1, 1, 0, 1, 1]);
    for (const lag of [-extent, -extent / 2, -1, 0, 1, extent / 2, extent]) {
      for (const i of [1, 2]) {
        assert.ok(near(at(p.trails[i - 1].shift, lag), 0.07 * lag * i), `extent ${extent} lag ${lag} i ${i}`);
      }
    }
  }
});

test("carousel blur is as tight as MIN's", () => {
  const p = blurProfile(195, 2);
  assert.ok(nearAll(p.blur.inputRange, [-32, -3.2, 0, 3.2, 32]));
  assert.ok(near(at(p.trails[0].shift, 195), 2.24));
  assert.ok(near(at(p.trails[1].shift, 195), 4.48));
  assert.ok(near(at(p.trails[0].shift, -195), -2.24));
});

test("trails never shift more than the cap", () => {
  for (const extent of [24, 195, 1000]) {
    const p = blurProfile(extent, 2);
    for (const lag of [-5000, -400, 400, 5000]) {
      for (const i of [1, 2]) {
        assert.ok(Math.abs(at(p.trails[i - 1].shift, lag)) <= 0.07 * 32 * i + 1e-9);
      }
    }
  }
});

test("trail copies fade with distance", () => {
  assert.deepEqual(blurProfile(24, 2).trails.map((t) => t.opacity), [0.3, 0.15]);
  assert.deepEqual(blurProfile(24, 0).trails, []);
  assert.deepEqual(blurProfile(24, 2).mainOpacity, { inputRange: [0, 1], outputRange: [1, 0.8] });
});

test("tiny extents keep ranges strictly increasing", () => {
  for (const extent of [0, 0.5]) {
    const p = blurProfile(extent, 2);
    for (const r of [p.blur, ...p.trails.map((t) => t.shift)]) {
      for (let i = 1; i < r.inputRange.length; i++) assert.ok(r.inputRange[i] > r.inputRange[i - 1]);
    }
  }
});
