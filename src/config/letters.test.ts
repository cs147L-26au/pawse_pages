/// <reference types="node" />
// src/config/letters.test.ts — dealing letters from the bank
import { test } from "node:test";
import assert from "node:assert/strict";
import { CONNECTION_LETTERS, SPACE_LETTERS, dealLetters } from "./letters.ts";

test("each checkpoint gets one Connection and one Space letter, no repeats", () => {
  const deal = dealLetters(12345);
  const all = Object.values(deal).flat();
  assert.equal(new Set(all.map((l) => l.id)).size, 8);
  for (const [c, s] of Object.values(deal)) {
    assert.equal(c.kind, "connection");
    assert.equal(s.kind, "space");
  }
});

test("the same walk always deals the same letters", () => {
  assert.deepEqual(dealLetters(42), dealLetters(42));
});

test("the bank has enough letters and unique ids", () => {
  assert.ok(CONNECTION_LETTERS.length >= 4 && SPACE_LETTERS.length >= 4);
  const ids = [...CONNECTION_LETTERS, ...SPACE_LETTERS].map((l) => l.id);
  assert.equal(new Set(ids).size, ids.length);
});
