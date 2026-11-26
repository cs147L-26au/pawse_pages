/// <reference types="node" />
// src/lib/formatTime.test.ts — tests for how minutes are written
import { test } from "node:test";
import assert from "node:assert/strict";
import { formatMinutes, minutesLines, spokenMinutes } from "./formatTime.ts";

test("formatMinutes uses hours from 60 up", () => {
  assert.deepEqual([0, 5, 45, 59, 60, 80, 120, 125, 300].map(formatMinutes), [
    "0 min", "5 min", "45 min", "59 min", "1 hr", "1 hr 20 min", "2 hr", "2 hr 5 min", "5 hr",
  ]);
  assert.equal(formatMinutes(79.6), "1 hr 20 min");
  assert.equal(formatMinutes(-3), "0 min");
});

test("spokenMinutes", () => {
  assert.deepEqual([1, 15, 60, 61, 120, 150].map(spokenMinutes), [
    "1 minute", "15 minutes", "1 hour", "1 hour 1 minute", "2 hours", "2 hours 30 minutes",
  ]);
});

test("minutesLines", () => {
  assert.deepEqual(minutesLines(45), ["45", "min"]);
  assert.deepEqual(minutesLines(60), ["1", "hr"]);
  assert.deepEqual(minutesLines(80), ["1 hr", "20 min"]);
});
