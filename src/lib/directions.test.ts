import { test } from "node:test";
import assert from "node:assert/strict";

import { parseStepsResponse } from "./router.ts";
import { distanceWords, instruction, sayableStreet, spokenDirection, streetLine } from "./directions.ts";

const sample = {
  code: "Ok",
  routes: [{ legs: [
    { steps: [
      { name: "Escondido Mall", maneuver: { type: "depart", location: [-122.1648, 37.4259], bearing_after: 180 } },
      { name: "Escondido Mall", maneuver: { type: "continue", modifier: "straight", location: [-122.1649, 37.4255], bearing_after: 180 } },
      { name: "Prospect Road", maneuver: { type: "turn", modifier: "right", location: [-122.165, 37.425], bearing_after: 270 } },
      { name: "", maneuver: { type: "arrive", location: [-122.1654, 37.4244], bearing_after: 0 } },
    ] },
    { steps: [
      { name: "", maneuver: { type: "depart", location: [-122.1654, 37.4244], bearing_after: 200 } },
      { name: "Salvatierra Walk", maneuver: { type: "turn", modifier: "slight left", location: [-122.166, 37.4235], bearing_after: 190 } },
      { name: "", maneuver: { type: "arrive", location: [-122.16632, 37.42296], bearing_after: 0 } },
    ] },
  ] }],
};

test("parses steps, skipping later departs and plain straights", () => {
  const steps = parseStepsResponse(sample);
  assert.deepEqual(steps.map((s) => `${s.leg}:${s.type}:${s.modifier ?? ""}`),
    ["0:depart:", "0:turn:right", "0:arrive:", "1:turn:slight left", "1:arrive:"]);
});

test("words", () => {
  const [dep, right, arrive] = parseStepsResponse(sample);
  assert.equal(instruction(dep), "Head south");
  assert.equal(instruction(right), "Turn right");
  assert.equal(streetLine(right), "onto Prospect Road");
  assert.equal(instruction(arrive, "A"), "Checkpoint A");
  assert.equal(distanceWords(47, "km"), "50 meters");
  assert.equal(distanceWords(47, "miles" as never), "150 feet");
  assert.equal(spokenDirection(right, 48, "km"), "In about 50 meters, turn right onto Prospect Road.");
  assert.equal(spokenDirection(right, 300, "km"), "Keep walking for about 300 meters, then turn right onto Prospect Road.");
  assert.equal(spokenDirection(right, 10, "km"), "Turn right here, onto Prospect Road.");
  assert.equal(spokenDirection(arrive, 10, "km", "A"), "You've reached checkpoint A. Take a moment.");
  assert.equal(sayableStreet("Escondido Rd"), "Escondido Road");
});
