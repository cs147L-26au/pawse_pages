/// <reference types="node" />
// src/lib/router.test.ts — tests for the walking-router response parsers
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseRouteResponse, parseTableResponse } from "./router.ts";

const TABLE = { code: "Ok",
  destinations: [{ location: [-122.164624, 37.426046] }, { location: [-122.165381, 37.424459] }, { location: [-122.159948, 37.429482] }],
  durations: [[0, 216.5, null]] };
test("parseTableResponse skips the source and converts seconds", () => {
  const out = parseTableResponse(TABLE);
  assert.equal(out.length, 2);
  assert.deepEqual(out[0].point, { latitude: 37.424459, longitude: -122.165381 });
  assert.ok(Math.abs(out[0].minutes! - 216.5 / 60) < 1e-9);
  assert.equal(out[1].minutes, null);
});
test("parseTableResponse throws on a router error", () => {
  assert.throws(() => parseTableResponse({ code: "InvalidQuery" }), /InvalidQuery/);
});
const ROUTE = { code: "Ok",
  routes: [{ distance: 350, duration: 300, geometry: { coordinates: [[-122.1648, 37.4259], [-122.1650, 37.4251]] } }],
  waypoints: [{ location: [-122.1648, 37.4259] }, { location: [-122.1650, 37.4251] }] };
test("parseRouteResponse", () => {
  const r = parseRouteResponse(ROUTE, 2);
  assert.equal(r.minutes, 5); assert.equal(r.meters, 350);
  assert.deepEqual(r.path[1], { latitude: 37.4251, longitude: -122.165 });
  assert.throws(() => parseRouteResponse(ROUTE, 3));
});
