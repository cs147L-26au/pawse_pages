// src/lib/sync.ts — keeps the LEFT phone (map) and RIGHT phone (pages) in step.
//
// ANDY: this is the only file you need to fill in. Every action that the other
// phone must see (arrive at a checkpoint, choose a letter, save a reflection,
// continue walking, end the walk…) is passed to publishAction(). Whatever the
// other phone publishes must come back through subscribeActions().
//
// Suggested Supabase Realtime version (broadcast, one channel per walk):
//
//   const channel = supabase.channel(`walk:${walkId}`, { config: { broadcast: { self: false } } });
//   publishAction:   channel.send({ type: "broadcast", event: "action", payload: action });
//   subscribeActions: channel.on("broadcast", { event: "action" }, ({ payload }) => onAction(payload))
//                    .subscribe();  return () => supabase.removeChannel(channel);
//
// `self: false` matters: a phone must not receive its own actions back.
// Actions are plain JSON, so they can also be written to the `walks` table
// if we want history (e.g. updateWalk on "arrive" / "endWalk").

import type { SyncedAction } from "../state/walkSession";

export function publishAction(action: SyncedAction): void {
  // TODO(andy): send to the other phone via Supabase Realtime.
  if (__DEV__) console.log("[sync] publish", action.type);
}

export function subscribeActions(onAction: (action: SyncedAction) => void): () => void {
  // TODO(andy): listen for the other phone's actions and call onAction(action).
  void onAction;
  return () => {};
}
