// src/lib/walkSettings.ts — the Settings "Walk" toggles, shared app-wide.
// Same pattern as textSize.ts: a tiny store that Settings writes and the walk
// screen reads. TODO(sprint 2, Andy): save these with the user's settings.

import { useSyncExternalStore } from "react";

export type WalkSettings = { buzzAtCheckpoints: boolean; spokenDirections: boolean };

let current: WalkSettings = { buzzAtCheckpoints: true, spokenDirections: true };
const listeners = new Set<() => void>();

export function setWalkSetting<K extends keyof WalkSettings>(key: K, value: WalkSettings[K]) {
  if (current[key] === value) return;
  current = { ...current, [key]: value };
  listeners.forEach((l) => l());
}

/** Read the current values outside React (e.g. inside an effect). */
export const getWalkSettings = () => current;

export function useWalkSettings(): WalkSettings {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
  );
}
