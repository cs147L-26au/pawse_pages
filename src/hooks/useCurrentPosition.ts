// src/hooks/useCurrentPosition.ts — one read of where the phone is right now
// (last known fix, else a Balanced-accuracy current fix).

import * as Location from "expo-location";
import { useEffect, useState } from "react";

import type { LatLng } from "../config/routes";

/** Give up waiting for a location fix after this long. */
export const POSITION_TIMEOUT_MS = 15000;
const LAST_KNOWN_MAX_AGE_MS = 5 * 60_000; // an older fix may be from somewhere else

export type PositionStatus = "pending" | "denied" | "ready";

export function useCurrentPosition(): { position: LatLng | null; status: PositionStatus } {
  const [state, setState] = useState<{ position: LatLng | null; status: PositionStatus }>({
    position: null,
    status: "pending",
  });

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      if (cancelled) return;
      setState((cur) => (cur.status === "pending" ? { position: null, status: "denied" } : cur));
    }, POSITION_TIMEOUT_MS);
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync().catch(() => ({ status: "denied" }));
      if (cancelled) return;
      if (status !== "granted") return setState({ position: null, status: "denied" });
      const pos =
        (await Location.getLastKnownPositionAsync({ maxAge: LAST_KNOWN_MAX_AGE_MS }).catch(() => null)) ??
        (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }).catch(() => null));
      if (cancelled) return;
      if (!pos) return setState({ position: null, status: "denied" });
      setState({ position: { latitude: pos.coords.latitude, longitude: pos.coords.longitude }, status: "ready" });
    })();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, []);

  return state;
}
