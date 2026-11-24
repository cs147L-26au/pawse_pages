// src/lib/walkingRoute.ts — real walking directions between checkpoints.
//
// Straight lines between pins cut through buildings, so we ask a walking
// router (OSRM "foot" profile on OpenStreetMap data, free, no key) for the
// path along real sidewalks and footpaths. It also snaps each checkpoint onto
// the nearest walkable path, so pins never sit inside a building.
// This is our external-API fetch (spec: "Async").
//
// If the request fails (offline, server busy), we fall back to straight lines.

import { useEffect, useState } from "react";

import type { LatLng, Route } from "../config/routes";
import { fetchWalkingPath } from "./router";

export type WalkingRoute = {
  route: Route; // checkpoints snapped onto walkable paths
  path: LatLng[]; // the walking path to draw (start → A → … → D)
  meters: number | null; // total walking distance (null = straight-line fallback)
  source: "router" | "straight";
};

const straight = (route: Route): WalkingRoute => ({
  route,
  path: [route.start.coordinate, ...route.checkpoints.map((c) => c.coordinate)],
  meters: null,
  source: "straight",
});

export async function fetchWalkingRoute(route: Route, signal?: AbortSignal): Promise<WalkingRoute> {
  const points = [route.start.coordinate, ...route.checkpoints.map((c) => c.coordinate)];
  const { path, snapped, meters } = await fetchWalkingPath(points, signal);
  return {
    route: {
      ...route,
      start: { ...route.start, coordinate: snapped[0] },
      checkpoints: route.checkpoints.map((c, i) => ({ ...c, coordinate: snapped[i + 1] })),
    },
    path,
    meters,
    source: "router",
  };
}

/** Walking directions for `route`; straight lines until (or unless) they load. */
export function useWalkingRoute(route: Route | null): WalkingRoute | null {
  const [result, setResult] = useState<WalkingRoute | null>(null);
  const key = route ? JSON.stringify([route.start.coordinate, route.checkpoints.map((c) => c.coordinate)]) : null;

  useEffect(() => {
    if (!route) return setResult(null);
    setResult(straight(route));
    const ctrl = new AbortController();
    fetchWalkingRoute(route, ctrl.signal)
      .then(setResult)
      .catch((e) => {
        if (!ctrl.signal.aborted) console.warn("[route] walking directions unavailable, using straight lines", e);
      });
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return result;
}
