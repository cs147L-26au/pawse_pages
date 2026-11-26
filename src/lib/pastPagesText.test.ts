/// <reference types="node" />
// src/lib/pastPagesText.test.ts — tests for Past Pages card names and dates
import { test } from "node:test";
import assert from "node:assert/strict";
import { cardTitle, checkpointLetter, defaultTitle, formatStamp } from "./pastPagesText.ts";

const walk = (places: (string | null)[]) => ({
  walk_type: "Steady",
  started_at: "2026-11-24T10:00:00Z",
  checkpoints: places.map((place, i) => ({ id: "ABCD"[i], lat: 0, lng: 0, place })),
});

test("checkpointLetter", () => {
  assert.deepEqual([1, 2, 3, 4, 0].map(checkpointLetter), ["A", "B", "C", "D", ""]);
});

test("defaultTitle uses the checkpoint's street", () => {
  assert.equal(defaultTitle({ checkpoint: 2, walk: walk(["Escondido Rd", "Campus Dr E"]) }), "Near Campus Dr E B");
  assert.equal(defaultTitle({ checkpoint: 1, walk: walk([null]) }), "Checkpoint A");
  assert.equal(defaultTitle({ checkpoint: 3, walk: walk([]) }), "Checkpoint C"); // older walks: no checkpoints
  assert.equal(defaultTitle({ checkpoint: 1, walk: null }), "Checkpoint A");
});

test("cardTitle prefers the rename", () => {
  const r = { checkpoint: 2, walk: walk(["Escondido Rd", "Campus Dr E"]) };
  assert.equal(cardTitle({ ...r, title: "B Hike with Maia" }), "B Hike with Maia");
  assert.equal(cardTitle({ ...r, title: null }), "Near Campus Dr E B");
  assert.equal(cardTitle({ ...r, title: "   " }), "Near Campus Dr E B");
});

test("formatStamp", () => {
  // Local time, so build the date locally.
  assert.equal(formatStamp(new Date(2026, 9, 31, 8, 24).toISOString()), "10/31/26, 8:24 am");
  assert.equal(formatStamp(new Date(2025, 9, 30, 12, 54).toISOString()), "10/30/25, 12:54 pm");
  assert.equal(formatStamp(new Date(2026, 0, 5, 0, 7).toISOString()), "1/5/26, 12:07 am");
  assert.equal(formatStamp("not a date"), "");
});
