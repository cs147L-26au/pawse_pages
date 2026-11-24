// src/config/preferences.ts — what the Preferences screen lets you choose,
// its defaults, and the time limits. Choices: loop or not, total time,
// walk type, and an optional end point on the map.

import type { LatLng } from "./routes";
import type { WalkType } from "./walkTypes";

export type Preferences = {
  endsInLoop: boolean;
  plannedMinutes: number;
  walkType: WalkType;
  /** Where the walk ends, or null if the user hasn't placed one. */
  end: LatLng | null;
};

export const DEFAULT_PREFERENCES: Preferences = {
  endsInLoop: true,
  plannedMinutes: 15,
  walkType: "Reflective",
  end: null,
};

/** TOTAL TIME (ESTIMATED) limits, in minutes. Keep in sync with supabase/preferences.sql. */
export const MINUTES = { min: 5, max: 300, step: 5 } as const;

/** One press of -5 (direction -1) or +5 (direction 1), kept within MINUTES. */
export function stepMinutes(current: number, direction: -1 | 1): number {
  return Math.min(MINUTES.max, Math.max(MINUTES.min, current + direction * MINUTES.step));
}
