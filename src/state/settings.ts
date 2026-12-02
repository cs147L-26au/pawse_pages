// src/state/settings.ts — the Settings screen's choices, shared by both phones.
//
// Settings opens on the LEFT phone, but some choices act on the RIGHT phone
// (text size, how reflections start, keeping recordings). So every change is
// broadcast to the paired phone ("settings" in lib/sync.ts), always as the
// full settings, and the left phone re-sends them whenever the right phone
// (re)joins the channel, so a phone that was offline catches up.
//
// In memory only, like pairing: a full reload goes back to DEFAULT_SETTINGS.
// TODO(sprint 2): save with the user's settings.
//
//   const { distance } = useSettings();          // in a component
//   getSettings().keepRecordings                  // outside React
//   setSettings({ distance: "km" })               // from the Settings screen

import { useEffect, useSyncExternalStore } from "react";

import type { TextSize } from "../lib/textSize";
import { usePairedCode } from "../lib/pairing";
import { publishSettings, subscribeSettings, useSyncStatus } from "../lib/sync";

export type DistanceUnit = "miles" | "km";
export type ReflectStart = "writing" | "speaking";

export type Settings = {
  /** Spoken turn-by-turn directions on the walk (also the speaker button on the map). */
  spokenDirections: boolean;
  /** Haptic cues on the left phone: turns, checkpoints, walk complete (lib/haptics.ts). */
  buzzAtCheckpoints: boolean;
  distance: DistanceUnit;
  /** Which way a checkpoint's first reflection opens on the right phone. */
  reflectStart: ReflectStart;
  textSize: TextSize;
  /** Keep the audio file of spoken reflections (on the right phone). */
  keepRecordings: boolean;
};

export const DEFAULT_SETTINGS: Settings = {
  spokenDirections: true,
  buzzAtCheckpoints: true,
  distance: "miles",
  reflectStart: "writing",
  textSize: "medium",
  keepRecordings: true,
};

let current: Settings = DEFAULT_SETTINGS;
const listeners = new Set<() => void>();

function apply(next: Settings) {
  current = next;
  listeners.forEach((l) => l());
}

export function getSettings(): Settings {
  return current;
}

/** Change settings here and on the paired phone. */
export function setSettings(patch: Partial<Settings>) {
  const next = { ...current, ...patch };
  if ((Object.keys(next) as (keyof Settings)[]).every((k) => next[k] === current[k])) return;
  apply(next);
  publishSettings(next);
}

export function subscribeToSettings(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useSettings(): Settings {
  return useSyncExternalStore(subscribeToSettings, getSettings);
}

/** Only keys we know, with valid values, so a bad message can't break the app. */
function clean(incoming: Partial<Settings>): Settings {
  const out = { ...current };
  for (const key of Object.keys(DEFAULT_SETTINGS) as (keyof Settings)[]) {
    const v = incoming[key];
    if (v !== undefined && typeof v === typeof DEFAULT_SETTINGS[key]) (out as Record<string, unknown>)[key] = v;
  }
  return out;
}

/**
 * Keeps settings in step with the paired phone. Mount once, in the root layout.
 * The phone that entered the pair code (the left phone, where Settings lives)
 * re-sends its settings each time the other phone appears on the channel.
 */
export function useSettingsSync() {
  useEffect(() => subscribeSettings((incoming) => apply(clean(incoming))), []);

  const { peer } = useSyncStatus();
  const isLeft = usePairedCode() !== null;
  useEffect(() => {
    if (peer && isLeft) publishSettings(current);
  }, [peer, isLeft]);
}
