// src/lib/directions.ts — words, icons and distances for turn-by-turn
// directions (the banner on the walk map and the spoken directions).

import type { Maneuver } from "./router";
import type { DistanceUnit } from "../state/settings";

export type DirectionIcon =
  | "corner-up-right" | "corner-up-left" | "arrow-up-right" | "arrow-up-left"
  | "arrow-up" | "rotate-ccw" | "map-pin" | "navigation";

const CARDINAL = ["north", "northeast", "east", "southeast", "south", "southwest", "west", "northwest"];
const cardinal = (bearing: number) => CARDINAL[Math.round((((bearing % 360) + 360) % 360) / 45) % 8];

/** "Turn right", "Slight left", "Head north", "Arrive at checkpoint B". */
export function instruction(m: Maneuver, checkpointId?: string): string {
  if (m.type === "depart") return `Head ${cardinal(m.bearingAfter)}`;
  if (m.type === "arrive") return checkpointId ? `Checkpoint ${checkpointId}` : "You've arrived";
  if (m.type === "roundabout" || m.type === "rotary") return "Take the roundabout";
  switch (m.modifier) {
    case "right": return "Turn right";
    case "left": return "Turn left";
    case "slight right": return "Slight right";
    case "slight left": return "Slight left";
    case "sharp right": return "Sharp right";
    case "sharp left": return "Sharp left";
    case "uturn": return "Turn around";
    default: return m.type === "new name" ? "Continue" : "Go straight";
  }
}

/** "onto Prospect Road" / "on Escondido Mall" / "" when the path has no name. */
export function streetLine(m: Maneuver): string {
  if (!m.street || m.type === "arrive") return m.type === "arrive" ? "Your next pause" : "";
  return m.type === "depart" ? `on ${m.street}` : `onto ${m.street}`;
}

export function directionIcon(m: Maneuver): DirectionIcon {
  if (m.type === "depart") return "navigation";
  if (m.type === "arrive") return "map-pin";
  switch (m.modifier) {
    case "right": case "sharp right": return "corner-up-right";
    case "left": case "sharp left": return "corner-up-left";
    case "slight right": return "arrow-up-right";
    case "slight left": return "arrow-up-left";
    case "uturn": return "rotate-ccw";
    default: return "arrow-up";
  }
}

/** Rounded for reading at a glance: "50 meters", "120 feet", "0.3 miles". */
export function distanceWords(meters: number, unit: DistanceUnit): string {
  if (unit === "km") {
    if (meters >= 1000) return `${(meters / 1000).toFixed(1)} km`;
    const m = Math.max(10, Math.round(meters / 10) * 10);
    return `${m} meters`;
  }
  const feet = meters * 3.28084;
  if (feet >= 1000) return `${(meters / 1609.34).toFixed(1)} miles`;
  return `${Math.max(20, Math.round(feet / 10) * 10)} feet`;
}

// ── Spoken directions ────────────────────────────────────────────────────

/** Street names as a person would say them: "Escondido Rd" → "Escondido Road". */
export function sayableStreet(name: string): string {
  return name
    .replace(/\bRd\b\.?/g, "Road").replace(/\bSt\b\.?/g, "Street").replace(/\bDr\b\.?/g, "Drive")
    .replace(/\bAve\b\.?/g, "Avenue").replace(/\bLn\b\.?/g, "Lane").replace(/\bBlvd\b\.?/g, "Boulevard")
    .replace(/\bWy\b\.?/g, "Way").replace(/\bCt\b\.?/g, "Court").replace(/\bPl\b\.?/g, "Place");
}

/** Distances rounded the way people say them: "about 50 meters", "about 200 feet". */
export function spokenDistance(meters: number, unit: DistanceUnit): string {
  if (unit === "km") {
    if (meters >= 950) return `about ${(meters / 1000).toFixed(1).replace(/\.0$/, "")} kilometers`;
    const step = meters < 100 ? 10 : 50;
    return `about ${Math.max(10, Math.round(meters / step) * step)} meters`;
  }
  const feet = meters * 3.28084;
  if (feet >= 1000) {
    const mi = meters / 1609.34;
    return mi < 0.4 ? "about a quarter mile" : mi < 0.65 ? "about half a mile" : `about ${mi.toFixed(1)} miles`;
  }
  const step = feet < 300 ? 25 : 50;
  return `about ${Math.max(25, Math.round(feet / step) * step)} feet`;
}

/** The turn as a spoken verb phrase: "turn right", "keep slightly left", "make a U-turn". */
function spokenTurn(m: Maneuver): string {
  switch (m.modifier) {
    case "right": return "turn right";
    case "left": return "turn left";
    case "slight right": return "keep slightly right";
    case "slight left": return "keep slightly left";
    case "sharp right": return "make a sharp right";
    case "sharp left": return "make a sharp left";
    case "uturn": return "turn around";
    default: return m.type === "roundabout" || m.type === "rotary" ? "go around the roundabout" : "keep going straight";
  }
}

export type SpeechStage = "far" | "soon" | "now";

/** Which stage a turn is at, by distance: far (> 120 m), soon (25–120 m), now (≤ 25 m). */
export function speechStage(meters: number | null): SpeechStage {
  if (meters == null) return "soon";
  return meters > 120 ? "far" : meters > 25 ? "soon" : "now";
}

/**
 * What spoken directions say, in a calm, conversational voice:
 *   far:  "Continue on Escondido Mall for about 300 meters."
 *   soon: "In about 50 meters, turn right onto Prospect Road."
 *   now:  "Turn right here, onto Prospect Road."
 *   checkpoint: "Your next checkpoint is about 40 meters ahead." / "You've reached checkpoint B. Take a moment."
 */
export function spokenDirection(
  m: Maneuver, meters: number | null, unit: DistanceUnit, checkpointId?: string, stage: SpeechStage = speechStage(meters),
): string {
  const street = m.street ? sayableStreet(m.street) : "";
  if (m.type === "arrive") {
    if (stage === "now") return `You've reached checkpoint ${checkpointId ?? ""}. Take a moment.`;
    return meters != null
      ? `Your next checkpoint is ${spokenDistance(meters, unit)} ahead.`
      : "Your next checkpoint is just ahead.";
  }
  if (m.type === "depart") {
    const way = `Head ${cardinal(m.bearingAfter)}${street ? ` on ${street}` : ""}`;
    return meters != null && stage === "far" ? `${way}. Your first turn is ${spokenDistance(meters, unit)} away.` : `${way}.`;
  }
  const turn = spokenTurn(m);
  const onto = street ? ` onto ${street}` : "";
  if (stage === "far" && meters != null) {
    return `Keep walking for ${spokenDistance(meters, unit)}, then ${turn}${onto}.`;
  }
  if (stage === "now") {
    const cap = turn.charAt(0).toUpperCase() + turn.slice(1);
    return street ? `${cap} here, onto ${street}.` : `${cap} here.`;
  }
  return meters != null ? `In ${spokenDistance(meters, unit)}, ${turn}${onto}.` : `Up next, ${turn}${onto}.`;
}
