// src/hooks/useWalkTracker.ts
// Live GPS tracking for a walk: where you are, the path you've walked,
// total distance, and which checkpoints you've reached.
//
// Prince's proof of concept read the location once; this keeps watching it
// (watchPositionAsync) so the map, path and footer update as you walk.

import * as Location from "expo-location";
import { useCallback, useEffect, useRef, useState } from "react";

import { ARRIVAL_RADIUS_M, type Checkpoint, type LatLng } from "../config/routes";
import { distanceMeters } from "../lib/geo";

type Status = "loading" | "denied" | "error" | "tracking";


/** Walk at least this far before a checkpoint can count as reached. */
const MIN_MOVED_M = 30;

export function useWalkTracker(
  checkpoints: Checkpoint[],
  onArrive?: (checkpoint: Checkpoint, index: number) => void,
  sessionKey?: number, // change it (e.g. walk start time) to start a fresh walk
) {
  const [status, setStatus] = useState<Status>("loading");
  const [current, setCurrent] = useState<LatLng | null>(null);
  const [walked, setWalked] = useState<LatLng[]>([]);
  const [distance, setDistance] = useState(0); // meters
  const [reachedCount, setReachedCount] = useState(0);

  // Refs = latest values inside the GPS callback (avoids stale state).
  const reachedRef = useRef(0);
  const lastRef = useRef<LatLng | null>(null);
  // Meters moved since this walk started. Arrival only counts after you've
  // actually walked a bit, so a short walk whose first checkpoint sits near
  // the start doesn't "arrive" (and end) the moment it opens.
  const movedRef = useRef(0);
  const onArriveRef = useRef(onArrive);
  onArriveRef.current = onArrive;

  const markReached = useCallback(
    (index: number) => {
      if (index !== reachedRef.current || index >= checkpoints.length) return;
      reachedRef.current = index + 1;
      setReachedCount(index + 1);
      onArriveRef.current?.(checkpoints[index], index);
    },
    [checkpoints],
  );

  useEffect(() => {
    let sub: Location.LocationSubscription | undefined;
    let cancelled = false;

    (async () => {
      const { status: perm } = await Location.requestForegroundPermissionsAsync();
      if (perm !== "granted") return setStatus("denied");

      try {
        const handle = (loc: Location.LocationObject) => {
            if (cancelled) return;
            const p = { latitude: loc.coords.latitude, longitude: loc.coords.longitude };

            if (lastRef.current) {
              const step = distanceMeters(lastRef.current, p);
              // Ignore GPS "jumps" bigger than 100 m between updates.
              if (step < 100) {
                setDistance((d) => d + step);
                movedRef.current += step;
              }
            }
            lastRef.current = p;
            setCurrent(p);
            setWalked((prev) => [...prev, p]);
            setStatus("tracking");

            // Arrived at the next checkpoint?
            const next = reachedRef.current;
            if (next < checkpoints.length && movedRef.current >= MIN_MOVED_M &&
                distanceMeters(p, checkpoints[next].coordinate) < ARRIVAL_RADIUS_M) {
              markReached(next);
            }
        };

        // Show the map right away using the current position,
        // then keep following as you walk (~every 5 m).
        const first = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        }).catch(() => null);
        if (first) handle(first);

        sub = await Location.watchPositionAsync(
          { accuracy: Location.Accuracy.High, distanceInterval: 5 },
          handle,
        );
      } catch {
        setStatus("error");
      }
    })();

    return () => {
      cancelled = true;
      sub?.remove(); // stop GPS when the walk screen closes
    };
  }, [checkpoints, markReached]);

  // New walk: clear progress, keep following your location.
  useEffect(() => {
    reachedRef.current = 0;
    movedRef.current = 0;
    setReachedCount(0);
    setDistance(0);
    setWalked(lastRef.current ? [lastRef.current] : []);
  }, [sessionKey]);

  /** Demo shortcut: pretend you arrived at the next checkpoint. */
  const skipToNext = useCallback(() => markReached(reachedRef.current), [markReached]);

  return { status, current, walked, distance, reachedCount, skipToNext };
}
