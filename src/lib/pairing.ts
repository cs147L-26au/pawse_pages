// src/lib/pairing.ts — pairs a left phone with a right phone for the booklet.
//
//   Right phone (blank screen) shows a 4-digit code  → useMyPairCode()
//   Left phone (landing screen) enters that code     → usePairedCode() / setPairedCode()
//   GO saves the walk with the code, and the right phone listens for walks
//   with its code (onNewWalk in lib/db.ts).
//
// Codes live in memory: they survive moving between screens, but a full app
// reload means pairing again.

import { useSyncExternalStore } from "react";

export const PAIR_CODE_LENGTH = 4;

export const isValidPairCode = (code: string) => /^[0-9]{4}$/.test(code);

// ── Right phone: this phone's own code ─────────────────────────────────────
let myCode: string | null = null;

/** The right phone's pair code, generated once per app session. */
export function useMyPairCode(): string {
  if (!myCode) myCode = String(Math.floor(Math.random() * 10_000)).padStart(PAIR_CODE_LENGTH, "0");
  return myCode;
}

// ── Left phone: the code of the right phone it's paired with ───────────────
let pairedCode: string | null = null;
const listeners = new Set<() => void>();

export function setPairedCode(code: string | null) {
  pairedCode = code;
  listeners.forEach((l) => l());
}

/** The right phone's code this left phone is paired with, or null. */
export function usePairedCode(): string | null {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => pairedCode,
  );
}
