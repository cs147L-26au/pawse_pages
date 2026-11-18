// config/routes.ts
// ONE shared source for the hard-coded Sprint 1 walk + route.
// Tenzin's map and Andy's landing/navigation both import from here.
//
// To fill in coordinates: in Google Maps, long-press (phone) or right-click (laptop)
// a spot on the path, then copy the latitude/longitude it shows.
// Keep checkpoints at least ~50 m apart so their arrival zones don't overlap.

export type LatLng = { latitude: number; longitude: number };

export type Checkpoint = {
  id: "A" | "B" | "C" | "D";
  label: string;
  coordinate: LatLng;
};

export type Route = {
  name: string;
  start: { label: string; coordinate: LatLng };
  checkpoints: Checkpoint[];
};

export const ROUTES: Record<"test" | "demo", Route> = {
  // Walk we can actually test between our dorms
  test: {
    name: "Crothers → Munger",
    // Start at Crothers Memorial (621 Escondido Rd), end at Munger Building 2
    // (895 Campus Dr E). About 350 m; the walking router snaps these onto paths.
    start: { label: "Crothers", coordinate: { latitude: 37.42586, longitude: -122.16478 } },
    checkpoints: [
      { id: "A", label: "Checkpoint A", coordinate: { latitude: 37.4251, longitude: -122.165 } },
      { id: "B", label: "Checkpoint B", coordinate: { latitude: 37.4244, longitude: -122.1654 } },
      { id: "C", label: "Checkpoint C", coordinate: { latitude: 37.4237, longitude: -122.1659 } },
      { id: "D", label: "Munger", coordinate: { latitude: 37.42296, longitude: -122.16632 } },
    ],
  },
  // Walk for the Thursday demo / TAs
  demo: {
    name: "Around Main Quad",
    start: { label: "CoDA", coordinate: { latitude: 0, longitude: 0 } },
    checkpoints: [
      { id: "A", label: "Main Quad", coordinate: { latitude: 0, longitude: 0 } },
      { id: "B", label: "Memorial Church", coordinate: { latitude: 0, longitude: 0 } },
      { id: "C", label: "The Oval", coordinate: { latitude: 0, longitude: 0 } },
      { id: "D", label: "Back to CoDA", coordinate: { latitude: 0, longitude: 0 } },
    ],
  },
};

// Switch to ROUTES.demo before Thursday's demo
export const ACTIVE_ROUTE: Route = ROUTES.test;

// Hard-coded walk settings until preferences drive the route (Sprint 2)
export const HARDCODED_WALK = {
  route: ACTIVE_ROUTE,
  plannedMinutes: 45,
  walkType: "Steady" as "Reflective" | "Gentle" | "Steady" | "Brisk",
};

// How close (in meters) counts as arriving at a checkpoint
export const ARRIVAL_RADIUS_M = 25;

// ── Demo fallback ──────────────────────────────────────────────────────────
// Until the real coordinates above are filled in, the walk screen places a
// short demo route around wherever you start (each checkpoint ~80–110 m apart),
// so pins, the route line and real GPS arrival can be tested anywhere,
// including the iPhone Simulator (Features → Location → Custom Location).

/** True while a route still has the placeholder 0,0 coordinates. */
export function isUnsetRoute(route: Route) {
  return [route.start.coordinate, ...route.checkpoints.map((c) => c.coordinate)]
    .every((p) => p.latitude === 0 && p.longitude === 0);
}

/** Build a demo route that starts at `start` (offsets in meters north/east). */
export function demoRouteAround(start: LatLng, base: Route): Route {
  const M_PER_DEG_LAT = 111_320;
  const mPerDegLng = M_PER_DEG_LAT * Math.cos((start.latitude * Math.PI) / 180);
  const at = (north: number, east: number): LatLng => ({
    latitude: start.latitude + north / M_PER_DEG_LAT,
    longitude: start.longitude + east / mPerDegLng,
  });
  const offsets: [number, number][] = [[90, 10], [170, 80], [210, 180], [300, 230]];
  return {
    name: `${base.name} (demo)`,
    start: { label: "Your start", coordinate: start },
    checkpoints: base.checkpoints.map((c, i) => ({ ...c, coordinate: at(...offsets[i % offsets.length]) })),
  };
}
