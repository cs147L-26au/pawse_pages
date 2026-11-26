/// <reference types="node" />
// src/lib/geo.test.ts — distances in the Settings unit
import { test } from "node:test";
import assert from "node:assert/strict";
import { distanceValue, formatDistance } from "./geo.ts";

test("formatDistance follows Settings → Distance", () => {
  assert.equal(formatDistance(640, "miles"), "0.4 mi");
  assert.equal(formatDistance(640, "km"), "0.6 km");
  assert.equal(formatDistance(0, "km"), "0.0 km");
  assert.equal(distanceValue(1609.34 * 2, "miles"), "2.0");
});
