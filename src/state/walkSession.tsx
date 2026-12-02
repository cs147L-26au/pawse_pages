// src/state/walkSession.tsx — shared state for one walk, used by BOTH screens.
//
// Left phone  (src/app/walk.tsx):    map, GPS, pop-ups, CONTINUE WALKING.
// Right phone (src/app/reflect.tsx): the reflection page.
//
// Both phones run this same reducer. "Synced" actions are sent to the other
// phone through src/lib/sync.ts (Andy: Supabase Realtime), so both reducers
// see the same actions and end up in the same state. "Local" actions (the
// in-progress drawing, which pop-up is open) stay on the phone that made them.
//
// Rule: synced actions carry everything they need (ids, timestamps) so both
// phones compute the exact same result. Never call Date.now() in the reducer.

import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, type ReactNode } from "react";

import type { Letter } from "../config/letters";
import { publishAction, subscribeActions } from "../lib/sync";

export type Stroke = { d: string }; // one SVG path for a finger stroke

export type Entry = {
  id: string;
  mode: "draw" | "speak";
  strokes?: Stroke[]; // draw (Sprint 2: upload as an image instead)
  transcript?: string; // speak
  audioUri?: string | null; // speak (local file on the right phone)
  durationMs?: number; // speak
  checkpointId: string;
};

export type Draft =
  | { mode: "draw"; strokes: Stroke[] }
  | { mode: "speak"; recording: boolean; durationMs: number; transcript: string; audioUri: string | null };

export type Phase =
  | "intro" // "You may now close the book"
  | "walking"
  | "letters" // Checkpoint X: pick one of two letters
  | "letterOpen" // reading the chosen letter
  | "reflecting" // prompt pinned on the left, writing on the right
  | "finished";

export type Overlay = null | "endWalk" | "howItWorks";

export type WalkState = {
  phase: Phase;
  overlay: Overlay; // local
  reachedCount: number;
  activeCheckpoint: string | null; // "A".."D" while at a checkpoint
  letter: Letter | null; // chosen letter at the active checkpoint
  collected: Letter[];
  entries: Entry[]; // saved reflections (all checkpoints)
  draft: Draft | null; // local (right phone)
  startedAt: number;
  endedAt: number | null;
};

/** Actions both phones must see. Sent through src/lib/sync.ts. */
export type SyncedAction =
  | { type: "dismissIntro" }
  | { type: "arrive"; checkpointId: string; index: number }
  | { type: "chooseLetter"; letter: Letter }
  | { type: "backToLetters" } // put the letter back and pick again
  | { type: "notNow" }
  | { type: "startReflecting" }
  | { type: "skipReflection" }
  | { type: "save"; entry: Entry }
  | { type: "continueWalking"; isLast: boolean; at: number }
  | { type: "endWalk"; at: number }
  | { type: "reset"; at: number };

/** Actions that stay on this phone. */
type LocalAction =
  | { type: "startDraft"; mode: "draw" | "speak" }
  | { type: "updateDraft"; draft: Draft }
  | { type: "patchDraft"; mode: Draft["mode"]; patch: Partial<Omit<Extract<Draft, { mode: "speak" }>, "mode">> }
  | { type: "undo" }
  | { type: "openOverlay"; overlay: Exclude<Overlay, null> }
  | { type: "closeOverlay" };

export type Action = SyncedAction | LocalAction;

const SYNCED = new Set<Action["type"]>([
  "dismissIntro", "arrive", "chooseLetter", "backToLetters", "notNow", "startReflecting",
  "skipReflection", "save", "continueWalking", "endWalk", "reset",
]);

const initial = (startedAt: number): WalkState => ({
  phase: "intro", overlay: null, reachedCount: 0, activeCheckpoint: null,
  letter: null, collected: [], entries: [], draft: null, startedAt, endedAt: null,
});

function reducer(s: WalkState, a: Action): WalkState {
  switch (a.type) {
    case "dismissIntro":
      return { ...s, phase: "walking" };
    case "arrive":
      return { ...s, phase: "letters", reachedCount: Math.max(s.reachedCount, a.index + 1), activeCheckpoint: a.checkpointId, letter: null, draft: null };
    case "chooseLetter":
      return { ...s, phase: "letterOpen", letter: a.letter, collected: [...s.collected, a.letter] };
    case "backToLetters":
      // Only before any reflection is saved here: re-open the two letters.
      if (s.entries.some((e) => e.checkpointId === s.activeCheckpoint)) return s;
      return { ...s, phase: "letters", letter: null, draft: null, collected: s.collected.slice(0, -1) };
    case "notNow":
    case "skipReflection":
      return { ...s, phase: "walking", activeCheckpoint: null, letter: null, draft: null };
    case "startReflecting":
      return { ...s, phase: "reflecting" };
    case "save":
      if (s.entries.some((e) => e.id === a.entry.id)) return s; // already have it
      return { ...s, entries: [...s.entries, a.entry], draft: null };
    case "continueWalking":
      if (a.isLast) return { ...s, phase: "finished", activeCheckpoint: null, letter: null, draft: null, endedAt: a.at };
      return { ...s, phase: "walking", activeCheckpoint: null, letter: null, draft: null };
    case "endWalk":
      return { ...s, overlay: null, phase: "finished", draft: null, endedAt: a.at };
    case "reset":
      return initial(a.at);

    // ── local ──
    case "startDraft":
      return {
        ...s,
        draft: a.mode === "draw"
          ? { mode: "draw", strokes: [] }
          : { mode: "speak", recording: false, durationMs: 0, transcript: "", audioUri: null },
      };
    case "updateDraft":
      // Ignore late updates for a draft that was already saved or discarded
      // (e.g. the recorder reporting after SAVE), so no ghost entry reappears.
      if (!s.draft || s.draft.mode !== a.draft.mode) return s;
      return { ...s, draft: a.draft };
    case "patchDraft":
      if (!s.draft || s.draft.mode !== a.mode) return s;
      return { ...s, draft: { ...s.draft, ...a.patch } as Draft };
    case "undo": {
      const d = s.draft;
      if (!d) return s;
      if (d.mode === "draw") return { ...s, draft: { ...d, strokes: d.strokes.slice(0, -1) } };
      return { ...s, draft: { mode: "speak", recording: false, durationMs: 0, transcript: "", audioUri: null } };
    }
    case "openOverlay":
      return { ...s, overlay: a.overlay };
    case "closeOverlay":
      return { ...s, overlay: null };
  }
}

/** Turn the right page's draft into a saved entry (call, then dispatch "save"). */
export function entryFromDraft(draft: Draft, checkpointId: string): Entry {
  const id = `${checkpointId}-${Date.now()}`;
  return draft.mode === "draw"
    ? { id, mode: "draw", strokes: draft.strokes, checkpointId }
    : { id, mode: "speak", transcript: draft.transcript, audioUri: draft.audioUri, durationMs: draft.durationMs, checkpointId };
}

const LEAVES_CHECKPOINT = new Set<Action["type"]>(["continueWalking", "notNow", "skipReflection", "endWalk"]);

function draftHasContent(d: Draft): boolean {
  return d.mode === "draw" ? d.strokes.length > 0 : !d.recording && (d.durationMs > 0 || d.transcript.trim().length > 0);
}

type Ctx = { state: WalkState; dispatch: (a: Action) => void };
const WalkSessionContext = createContext<Ctx | null>(null);

export function WalkSessionProvider({ children }: { children: ReactNode }) {
  const [state, apply] = useReducer(reducer, Date.now(), initial);

  // Latest state for the autosave below (read inside callbacks).
  const stateRef = useRef(state);
  stateRef.current = state;

  // Apply here, and send synced actions to the other phone.
  const dispatch = useCallback((a: Action) => {
    autosaveDraft(a);
    apply(a);
    if (SYNCED.has(a.type)) publishAction(a as SyncedAction);
  }, []);

  // Never lose an unsaved page (heuristic eval, severity 3): if this phone
  // has a draft with something in it when the walk moves on (Continue, Not
  // now, Skip, End walk), save it first, as if SAVE had been tapped. The draft
  // only lives on the right phone, so this runs there for actions from either phone.
  const autosaveDraft = (next: Action) => {
    if (!LEAVES_CHECKPOINT.has(next.type)) return;
    const { draft, activeCheckpoint } = stateRef.current;
    if (!draft || !activeCheckpoint || !draftHasContent(draft)) return;
    const save: SyncedAction = { type: "save", entry: entryFromDraft(draft, activeCheckpoint) };
    apply(save);
    publishAction(save);
  };

  // Apply what the other phone sends (never re-publish it).
  useEffect(() => subscribeActions((a) => {
    autosaveDraft(a);
    apply(a);
  }), []);

  const value = useMemo(() => ({ state, dispatch }), [state, dispatch]);
  return <WalkSessionContext.Provider value={value}>{children}</WalkSessionContext.Provider>;
}

export function useWalkSession() {
  const ctx = useContext(WalkSessionContext);
  if (!ctx) throw new Error("useWalkSession must be used inside <WalkSessionProvider>");
  return ctx;
}

/** Entries saved at the checkpoint you're at right now. */
export function useActiveEntries() {
  const { state } = useWalkSession();
  return state.entries.filter((e) => e.checkpointId === state.activeCheckpoint);
}
