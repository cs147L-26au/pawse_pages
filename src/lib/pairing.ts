// src/lib/pairing.ts — pairs a left phone with a right phone for the booklet.
//
//   Right phone shows its 4-digit code (dev menu)    → useMyPairCode()
//   Left phone enters that code ("Pair phones")      → usePairedCode() / setPairedCode()
//   Both phones then share the Supabase channel for that code
//   (getSyncCode(), used by src/lib/sync.ts), and GO saves the walk with it.
//
// Codes live in memory: they survive moving between screens, but a full app
// reload means pairing again.

import { useSyncExternalStore } from "react";

export const PAIR_CODE_LENGTH = 4;

export const isValidPairCode = (code: string) => /^[0-9]{4}$/.test(code);

// ── Right phone: this phone's own code ─────────────────────────────────────
let myCode: string | null = null;

/** This phone's own pair code, generated once per app session. */
export function getMyPairCode(): string {
  if (!myCode) myCode = String(Math.floor(Math.random() * 10_000)).padStart(PAIR_CODE_LENGTH, "0");
  return myCode;
}

/** Hook version of getMyPairCode() (it never changes during a session). */
export const useMyPairCode = getMyPairCode;

// ── Left phone: the code of the right phone it's paired with ───────────────
let pairedCode: string | null = null;
const listeners = new Set<() => void>();

/** Listen for pairing changes (outside React). Returns an unsubscribe function. */
export function subscribePairing(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setPairedCode(code: string | null) {
  pairedCode = code;
  listeners.forEach((l) => l());
}

export const getPairedCode = () => pairedCode;

/** The right phone's code this left phone is paired with, or null. */
export function usePairedCode(): string | null {
  return useSyncExternalStore(subscribePairing, getPairedCode);
}

/**
 * The code both phones sync on: the left phone uses the code it was paired
 * with, the right phone (which never enters one) uses its own.
 */
export function getSyncCode(): string {
  return pairedCode ?? getMyPairCode();
}
