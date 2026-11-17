// src/lib/sync.ts — keeps the LEFT phone (map) and RIGHT phone (pages) in step.
//
// Every action the other phone must see (arrive at a checkpoint, choose a
// letter, save a reflection, continue walking, end the walk…) is passed to
// publishAction() by src/state/walkSession.tsx. Whatever the other phone
// publishes comes back through subscribeActions().
//
// How it works:
//   • Supabase Realtime broadcast, one channel per PAIR of phones:
//     `booklet:<pair code>`. The left phone uses the code it was paired with,
//     the right phone its own code (see lib/pairing.ts), so only the two paired
//     phones share a channel. Re-pairing switches channels automatically.
//   • `self: false`: a phone never receives its own actions back.
//   • History: the phone that publishes an action also records it in the
//     database (walks / reflections tables) for the active walk, so each
//     change is written exactly once. See recordAction() below.
//
// Limits: broadcast messages are capped (~256 KB), so a very long drawing in a
// "save" action could fail to send. Sprint 2 plan from walkSession.tsx: upload
// drawings as images (uploadReflectionImage in lib/db.ts) and send the URL.

import type { RealtimeChannel } from "@supabase/supabase-js";
import { useSyncExternalStore } from "react";

import type { SyncedAction } from "../state/walkSession";
import { saveReflection, updateWalk } from "./db";
import { getSyncCode, subscribePairing } from "./pairing";
import { supabase } from "./supabase";

// ── Active walk (for database history) ─────────────────────────────────────
// Set by the landing screen after createWalk() (left phone) and by the blank
// screen when the paired GO arrives (right phone). null = don't record.
let activeWalkId: string | null = null;
export function setActiveWalkId(id: string | null) {
  activeWalkId = id;
}

// ── Signals ────────────────────────────────────────────────────────────────
// One-off navigation messages between the phones that aren't part of the walk
// state (so they don't go through the walkSession reducer).
//   "walkClosed": left phone tapped DONE on the summary → right phone goes back
//                 to its blank page (listened for in app/blank.tsx).
//   "start":      one phone tapped START on the dev menu → the other phone opens
//                 its own side too (listened for in app/index.tsx).
export type Signal = "walkClosed" | "start";

// ── Connection status (shown on the dev menu) ──────────────────────────────
// Uses Realtime presence: each phone "tracks" itself on the channel, so each
// can see whether the OTHER phone is on the same channel right now. If the
// other phone reloads, closes the app or loses signal, `peer` turns false.
export type SyncStatus = {
  code: string | null; // pair code of the channel we're on
  server: "connecting" | "connected" | "error"; // our link to Supabase
  peer: boolean; // the other phone is on the same channel
};

const deviceId = Math.random().toString(36).slice(2); // this phone, this session
let status: SyncStatus = { code: null, server: "connecting", peer: false };
const statusListeners = new Set<() => void>();

function setStatus(next: Partial<SyncStatus>) {
  const merged = { ...status, ...next };
  if (merged.code === status.code && merged.server === status.server && merged.peer === status.peer) return;
  status = merged;
  statusListeners.forEach((l) => l());
}

/** Live connection status, e.g. for the dev menu. */
export function useSyncStatus(): SyncStatus {
  return useSyncExternalStore(
    (listener) => {
      statusListeners.add(listener);
      return () => statusListeners.delete(listener);
    },
    () => status,
  );
}

// ── Channel ────────────────────────────────────────────────────────────────
const handlers = new Set<(action: SyncedAction) => void>();
const signalHandlers = new Set<(signal: Signal) => void>();
let channel: RealtimeChannel | null = null;
let channelCode: string | null = null;
let stopWatchingPairing: (() => void) | null = null;

/** Join the channel for the current pair code (no-op if already on it). */
function connect() {
  const code = getSyncCode();
  if (channel && channelCode === code) return;
  if (channel) supabase.removeChannel(channel);

  channelCode = code;
  setStatus({ code, server: "connecting", peer: false });

  const ch = supabase.channel(`booklet:${code}`, {
    config: { broadcast: { self: false }, presence: { key: deviceId } },
  });
  channel = ch;

  ch.on("broadcast", { event: "action" }, ({ payload }) => {
    handlers.forEach((h) => h(payload as SyncedAction));
  })
    .on("broadcast", { event: "signal" }, ({ payload }) => {
      signalHandlers.forEach((h) => h((payload as { name: Signal }).name));
    })
    .on("presence", { event: "sync" }, () => {
      if (channel !== ch) return; // an old channel we've since left
      const others = Object.keys(ch.presenceState()).filter((key) => key !== deviceId);
      setStatus({ peer: others.length > 0 });
    })
    .subscribe((s, err) => {
      if (channel !== ch) return;
      if (s === "SUBSCRIBED") {
        setStatus({ server: "connected" });
        ch.track({ joinedAt: Date.now() }); // announce this phone to the other one
      } else if (s === "CHANNEL_ERROR" || s === "TIMED_OUT") {
        setStatus({ server: "error", peer: false });
        console.warn(`[sync] booklet:${code} ${s}`, err?.message ?? "");
      } else if (s === "CLOSED") {
        setStatus({ server: "connecting", peer: false });
      }
    });
}

function disconnect() {
  if (channel) supabase.removeChannel(channel);
  channel = null;
  channelCode = null;
  setStatus({ code: null, server: "connecting", peer: false });
}

export function publishAction(action: SyncedAction): void {
  connect();
  channel
    ?.send({ type: "broadcast", event: "action", payload: action })
    .then((res) => {
      if (res !== "ok") console.warn(`[sync] publish ${action.type} failed: ${res}`);
    });
  recordAction(action);
  if (__DEV__) console.log(`[sync] publish ${action.type} → booklet:${channelCode}`);
}

export function subscribeActions(onAction: (action: SyncedAction) => void): () => void {
  handlers.add(onAction);
  startListening();
  return () => {
    handlers.delete(onAction);
    stopListeningIfIdle();
  };
}

/** Tell the paired phone to do something one-off (see Signal above). */
export function publishSignal(name: Signal): void {
  connect();
  channel
    ?.send({ type: "broadcast", event: "signal", payload: { name } })
    .then((res) => {
      if (res !== "ok") console.warn(`[sync] signal ${name} failed: ${res}`);
    });
}

/** Listen for the paired phone's signals. Returns an unsubscribe function. */
export function subscribeSignals(onSignal: (signal: Signal) => void): () => void {
  signalHandlers.add(onSignal);
  startListening();
  return () => {
    signalHandlers.delete(onSignal);
    stopListeningIfIdle();
  };
}

function startListening() {
  connect();
  // Pairing (or re-pairing) from the dev menu moves us to the new channel.
  if (!stopWatchingPairing) stopWatchingPairing = subscribePairing(connect);
}

function stopListeningIfIdle() {
  if (handlers.size > 0 || signalHandlers.size > 0) return;
  stopWatchingPairing?.();
  stopWatchingPairing = null;
  disconnect();
}

// ── Database history ───────────────────────────────────────────────────────
// Checkpoint letters → numbers used in the database (0 = start).
const CHECKPOINT_NUMBER: Record<string, number> = { A: 1, B: 2, C: 3, D: 4 };
const iso = (ms: number) => new Date(ms).toISOString();

function recordAction(action: SyncedAction) {
  const walkId = activeWalkId;
  if (!walkId) return;
  const warn = (e: unknown) => console.warn(`[sync] saving ${action.type} failed`, e);

  switch (action.type) {
    case "arrive":
      updateWalk(walkId, {
        status: "at_checkpoint",
        current_checkpoint: action.index + 1,
        checkpoints_reached: action.index + 1,
      }).catch(warn);
      break;
    case "continueWalking":
      updateWalk(
        walkId,
        action.isLast ? { status: "finished", ended_at: iso(action.at) } : { status: "walking" },
      ).catch(warn);
      break;
    case "endWalk":
      updateWalk(walkId, { status: "ended", ended_at: iso(action.at) }).catch(warn);
      break;
    case "save": {
      const { entry } = action;
      saveReflection({
        walkId,
        checkpoint: CHECKPOINT_NUMBER[entry.checkpointId] ?? 0,
        mode: entry.mode === "draw" ? "drawing" : "voice",
        // Spoken: the transcript. Drawings aren't stored yet (Sprint 2: image upload).
        text: entry.transcript,
      }).catch(warn);
      break;
    }
    // dismissIntro, chooseLetter, notNow, startReflecting, skipReflection,
    // reset: UI-only, nothing to store.
  }
}
