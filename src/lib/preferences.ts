// src/lib/preferences.ts — load and save the Preferences screen's choices,
// one set per pair code. Screens call these, never db.ts directly.
//
// Saved in Supabase (`preferences` table, supabase/preferences.sql). The
// checklist Prince left for turning this on is done:
//   1. supabase/preferences.sql applied (RLS policies match `walks`).
//   2. db.ts PreferencesRow checked against the real table.
//   3. preferences.tsx: load timeout, failed load + SAVE asks before
//      overwriting, route hooks start only after the load.
//   4. Stale rows: pair codes are 4 random digits per app session, so a new
//      pairing can draw an old pair's code. Rows older than
//      PREFERENCES_MAX_AGE_HOURS are ignored (treated as "nothing saved").
//   5. Preferences feed the walk: src/lib/walkPlan.ts (called by GO in
//      landing.tsx) builds the route from them and re-checks the saved end.

import type { Preferences } from "../config/preferences";
import { getPreferences, savePreferences } from "./db";

/** Ignore saved preferences older than this (see item 4 above). */
export const PREFERENCES_MAX_AGE_HOURS = 12;

/** supabase-js has no request timeout, so give up on a stalled load/save after this long. */
export const PREFERENCES_TIMEOUT_MS = 8000;

function withTimeout<T>(promise: Promise<T>, what: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${what} timed out`)), PREFERENCES_TIMEOUT_MS);
    promise.then(
      (v) => {
        clearTimeout(timer);
        resolve(v);
      },
      (e) => {
        clearTimeout(timer);
        reject(e);
      },
    );
  });
}

/**
 * The saved preferences for this pair code, or null if none are saved (or
 * they're stale). Throws if Supabase can't be reached in time.
 */
export async function loadPreferences(pairCode: string): Promise<Preferences | null> {
  const newerThan = new Date(Date.now() - PREFERENCES_MAX_AGE_HOURS * 3600_000);
  return withTimeout(getPreferences(pairCode, newerThan), "loading preferences");
}

export async function storePreferences(pairCode: string, prefs: Preferences): Promise<void> {
  return withTimeout(savePreferences(pairCode, prefs), "saving preferences");
}
