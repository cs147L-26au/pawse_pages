// src/lib/geo.ts — small location helpers for the walk feature
import type { LatLng } from "../config/routes";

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

/** Meters → miles, rounded to 1 decimal, e.g. 640 → "0.4 mi". */
export function formatMiles(meters: number): string {
  return `${(meters / 1609.34).toFixed(1)} mi`;
}
