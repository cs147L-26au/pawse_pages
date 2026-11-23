// src/lib/preferences.ts — load and save the Preferences screen's choices,
// one set per pair code. Screens call these, never db.ts directly.
//
// Until the `preferences` table exists, choices live in memory: they survive
// moving between screens, but a full app reload resets them to the defaults.
// To save to Supabase instead: run supabase/preferences.sql in the dashboard,
// then set SAVE_TO_SUPABASE to true.

import type { Preferences } from "../config/preferences";
import { getPreferences, savePreferences } from "./db";

const SAVE_TO_SUPABASE = false;

const inMemory = new Map<string, Preferences>();

/** The saved preferences for this pair code, or null if none are saved yet. */
export async function loadPreferences(pairCode: string): Promise<Preferences | null> {
  if (SAVE_TO_SUPABASE) return getPreferences(pairCode);
  return inMemory.get(pairCode) ?? null;
}

export async function storePreferences(pairCode: string, prefs: Preferences): Promise<void> {
  if (SAVE_TO_SUPABASE) return savePreferences(pairCode, prefs);
  inMemory.set(pairCode, prefs);
}
