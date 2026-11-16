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

// TODO(tenzin): replace the 0s with real coordinates from Google Maps
export const ROUTES: Record<"test" | "demo", Route> = {
  // Walk we can actually test between our dorms
  test: {
    name: "Crothers → Munger",
    start: { label: "Crothers", coordinate: { latitude: 0, longitude: 0 } },
    checkpoints: [
      { id: "A", label: "Checkpoint A", coordinate: { latitude: 0, longitude: 0 } },
      { id: "B", label: "Checkpoint B", coordinate: { latitude: 0, longitude: 0 } },
      { id: "C", label: "Checkpoint C", coordinate: { latitude: 0, longitude: 0 } },
      { id: "D", label: "Munger", coordinate: { latitude: 0, longitude: 0 } },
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
