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

const ROUTER = "https://routing.openstreetmap.de/routed-foot/route/v1/foot";

type OsrmResponse = {
  code: string;
  routes?: { geometry: { coordinates: [number, number][] }; distance: number; duration: number }[];
  waypoints?: { location: [number, number] }[];
};

export type WalkingRoute = {
  route: Route; // checkpoints snapped onto walkable paths
  path: LatLng[]; // the walking path to draw (start → A → … → D)
  meters: number | null; // total walking distance (null = straight-line fallback)
  source: "router" | "straight";
};

const toLatLng = ([lng, lat]: [number, number]): LatLng => ({ latitude: lat, longitude: lng });
const straight = (route: Route): WalkingRoute => ({
  route,
  path: [route.start.coordinate, ...route.checkpoints.map((c) => c.coordinate)],
  meters: null,
  source: "straight",
});

export async function fetchWalkingRoute(route: Route, signal?: AbortSignal): Promise<WalkingRoute> {
  const points = [route.start.coordinate, ...route.checkpoints.map((c) => c.coordinate)];
  const coords = points.map((p) => `${p.longitude.toFixed(6)},${p.latitude.toFixed(6)}`).join(";");
  const res = await fetch(`${ROUTER}/${coords}?overview=full&geometries=geojson&steps=false`, { signal });
  if (!res.ok) throw new Error(`router ${res.status}`);
  const data = (await res.json()) as OsrmResponse;
  const best = data.routes?.[0];
  if (data.code !== "Ok" || !best || !data.waypoints || data.waypoints.length !== points.length) {
    throw new Error(`router ${data.code}`);
  }
  const snapped = data.waypoints.map((w) => toLatLng(w.location));
  return {
    route: {
      ...route,
      start: { ...route.start, coordinate: snapped[0] },
      checkpoints: route.checkpoints.map((c, i) => ({ ...c, coordinate: snapped[i + 1] })),
    },
    path: best.geometry.coordinates.map(toLatLng),
    meters: best.distance,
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
