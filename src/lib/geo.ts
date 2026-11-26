// src/lib/geo.ts — small location helpers for the walk feature
import type { LatLng } from "../config/routes";
import type { DistanceUnit } from "../state/settings";

/** Distance between two points in meters (haversine formula). */
export function distanceMeters(a: LatLng, b: LatLng): number {
  const R = 6371000; // Earth radius in meters
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** MapLibre wants [longitude, latitude] (note the order!). */
export function toLngLat(p: LatLng): [number, number] {
  return [p.longitude, p.latitude];
}

/** Meters in the Settings unit, 1 decimal: "0.4", "0.6". */
export function distanceValue(meters: number, unit: DistanceUnit): string {
  return (meters / (unit === "km" ? 1000 : 1609.34)).toFixed(1);
}

/** Meters → "0.4 mi" or "0.6 km" (Settings → Distance). */
export function formatDistance(meters: number, unit: DistanceUnit): string {
  return `${distanceValue(meters, unit)} ${unit === "km" ? "km" : "mi"}`;
}
