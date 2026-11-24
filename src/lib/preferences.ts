// src/lib/preferences.ts — load and save the Preferences screen's choices,
// one set per pair code. Screens call these, never db.ts directly.
//
// Until the `preferences` table exists, choices live in memory: they survive
// moving between screens, but a full app reload resets them to the defaults.
// To save to Supabase instead: run supabase/preferences.sql in the dashboard,
// then set SAVE_TO_SUPABASE to true.
//
// TODO(supabase): checklist for turning this on. Each item has a matching
// `TODO(supabase)` comment where the work goes (`grep -rn "TODO(supabase)"`).
//   1. supabase/preferences.sql: check that no `preferences` table exists yet,
//      match the RLS policy to `walks`, then run it.
//   2. src/lib/db.ts: keep PreferencesRow in step with the table you created.
//   3. src/app/preferences.tsx:
//      - give the load a timeout (the sheet shows a spinner until it finishes)
//      - don't let a failed load followed by SAVE overwrite the saved row
//      - start the route hooks only after `loaded`
//   4. Pair codes are 4 random digits per app session, so a new pairing can
//      reuse an old pair's code and load its row. Decide how to handle this
//      (e.g. ignore rows older than X hours, using `updated_at`).
//   5. When preferences feed the walk (replacing HARDCODED_WALK), re-check
//      the saved `end` against the time budget, since the start may have moved.
//   6. Test on both simulators: save, reload the app, re-pair with the same
//      code, and check the saved values come back. Test airplane mode on load and SAVE.

import type { Preferences } from "../config/preferences";
import { getPreferences, savePreferences } from "./db";

// TODO(supabase): flip to true only after the checklist above is done.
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
