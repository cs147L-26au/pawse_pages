// src/lib/router.ts — client for the walking router (OSRM "foot" profile on
// OpenStreetMap data, free, no key).
//
// `table` gives walking times from one point to many (used to find what is
// reachable); `route` gives the path along real sidewalks and footpaths and
// snaps each waypoint onto the nearest walkable path.
// Only type imports here: tests load this file directly under Node.

import type { LatLng } from "../config/routes";
import type { Timed } from "./routePlanning";

const ROUTER = "https://routing.openstreetmap.de/routed-foot";

export type WalkingPath = {
  path: LatLng[]; // the walking path to draw
  snapped: LatLng[]; // each requested waypoint, snapped onto a walkable path
  meters: number;
  minutes: number;
};

type Lnglat = [number, number];
type TableResponse = {
  code: string;
  destinations?: { location: Lnglat }[];
  durations?: (number | null)[][];
};
type RouteResponse = {
  code: string;
  routes?: { geometry: { coordinates: Lnglat[] }; distance: number; duration: number }[];
  waypoints?: { location: Lnglat }[];
};

const toLatLng = ([lng, lat]: Lnglat): LatLng => ({ latitude: lat, longitude: lng });
const formatCoords = (points: LatLng[]) =>
  points.map((p) => `${p.longitude.toFixed(6)},${p.latitude.toFixed(6)}`).join(";");

/** One entry per destination after the source (index 0); minutes is null when unreachable. */
export function parseTableResponse(data: unknown): Timed[] {
  const d = data as TableResponse;
  if (d.code !== "Ok" || !d.destinations || !d.durations?.[0]) throw new Error(`router ${d.code}`);
  const row = d.durations[0];
  return d.destinations.slice(1).map((dest, i) => {
    const seconds = row[i + 1];
    return { point: toLatLng(dest.location), minutes: seconds == null ? null : seconds / 60 };
  });
}

export function parseRouteResponse(data: unknown, waypointCount: number): WalkingPath {
  const d = data as RouteResponse;
  const best = d.routes?.[0];
  if (d.code !== "Ok" || !best || !d.waypoints || d.waypoints.length !== waypointCount) {
    throw new Error(`router ${d.code}`);
  }
  return {
    path: best.geometry.coordinates.map(toLatLng),
    snapped: d.waypoints.map((w) => toLatLng(w.location)),
    meters: best.distance,
    minutes: best.duration / 60,
  };
}

async function getJson(url: string, signal?: AbortSignal): Promise<unknown> {
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`router ${res.status}`);
  return res.json();
}

/** Walking minutes from `from` to each of `to` (one `table` call). */
export async function fetchWalkingMinutes(from: LatLng, to: LatLng[], signal?: AbortSignal): Promise<Timed[]> {
  const data = await getJson(`${ROUTER}/table/v1/foot/${formatCoords([from, ...to])}?sources=0`, signal);
  return parseTableResponse(data);
}

/** Walking path through `points` in order (one `route` call). */
export async function fetchWalkingPath(points: LatLng[], signal?: AbortSignal): Promise<WalkingPath> {
  const data = await getJson(
    `${ROUTER}/route/v1/foot/${formatCoords(points)}?overview=full&geometries=geojson&steps=false`,
    signal,
  );
  return parseRouteResponse(data, points.length);
}
