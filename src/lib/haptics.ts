// src/lib/haptics.ts — the booklet's taps, so you can walk with it closed.
// Uses expo-haptics (the phone's Taptic Engine). It's native code, so it's
// loaded lazily; without it (older build) walk cues fall back to a plain
// vibration and UI taps do nothing.
//
// The vocabulary (all walk cues follow Settings → Buzz at checkpoints):
//   turn coming up   one soft tap
//   turn right now   two firm taps
//   turn left now    three firm taps
//   checkpoint       a rising "knock-knock-ding": two light taps, then success
//   walk complete    success, then a heavy tap
//   UI               a selection tick (picking a letter), success (saving a page)

import { Platform, Vibration } from "react-native";

import { getSettings } from "../state/settings";

let H: typeof import("expo-haptics") | null = null;
try {
  H = require("expo-haptics");
} catch {
  H = null;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const walkCuesOn = () => getSettings().buzzAtCheckpoints;

async function taps(n: number, style: "light" | "medium" | "heavy" | "rigid" | "soft", gapMs = 140) {
  if (!H) return;
  for (let i = 0; i < n; i++) {
    await H.impactAsync(style as never).catch(() => undefined);
    if (i < n - 1) await wait(gapMs);
  }
}

/** A turn is coming up (about 25–120 m away). */
export function turnSoon() {
  if (!walkCuesOn()) return;
  if (!H) return;
  void taps(1, "soft");
}

/** Turn now: right = two taps, left = three, anything else = one. */
export function turnNow(modifier: string | null) {
  if (!walkCuesOn()) return;
  if (!H) return Vibration.vibrate(200);
  const n = modifier?.includes("right") ? 2 : modifier?.includes("left") ? 3 : 1;
  void taps(n, "rigid", 160);
}

/** Reached a checkpoint: two light taps building to a success. */
export function checkpoint() {
  if (!walkCuesOn()) return;
  if (!H) return Vibration.vibrate(Platform.OS === "android" ? [0, 200, 120, 200, 120, 400] : 400);
  void (async () => {
    await taps(2, "light", 120);
    await wait(160);
    await H!.notificationAsync("success" as never).catch(() => undefined);
  })();
}

/** Finished the walk. */
export function walkComplete() {
  if (!walkCuesOn()) return;
  if (!H) return Vibration.vibrate(400);
  void (async () => {
    await H!.notificationAsync("success" as never).catch(() => undefined);
    await wait(350);
    await taps(1, "heavy");
  })();
}

/** Small UI ticks (always on; they're feedback for your own taps). */
export const tick = () => void H?.selectionAsync().catch(() => undefined);
export const saved = () => void H?.notificationAsync("success" as never).catch(() => undefined);
