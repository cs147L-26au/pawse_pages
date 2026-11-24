# Preferences Live Map Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the Preferences screen's blurred background with a live, dimmed map showing the paw (start), the walking route for the current preferences, and, when the loop is off, a draggable end pin that snaps to points reachable within the time budget, saved with the preferences.

**Architecture:** The time and snapping math is a pure module (`src/lib/routePlanning.ts`), unit-tested with Node's built-in test runner. Router calls (OSRM `table` for many walking times at once, `route` for a path) live in `src/lib/router.ts`, which `walkingRoute.ts` also uses. Hooks in `src/hooks/usePlannedRoute.ts` turn (start, minutes, loop, end) into allowed end points and a path. `src/components/PreferencesMap.tsx` draws them. `src/app/preferences.tsx` keeps `end` in its existing `draft` and snaps it.

**Tech Stack:** Expo SDK 58, React Native, TypeScript, `@maplibre/maplibre-react-native` 11.5.1 (`Map`, `Camera` + `fitBounds`, `GeoJSONSource`/`Layer`, `ViewAnnotation` with `draggable`/`onDragStart`/`onDragEnd`), `expo-location`, `react-native-svg`, `node:test` (Node 22.23.3 strips TypeScript types natively).

**Spec:** `docs/superpowers/specs/2026-11-23-preferences-live-map.md` (screenshot `docs/design/preferences/live-map-loop-off.png`, with paw and pin swapped)

## Global Constraints

- Do not modify `HARDCODED_WALK`, `createWalk`, `src/config/routes.ts`, the right-phone screens, `src/state/walkSession.tsx`, or `src/lib/sync.ts`.
- Time model constants: reflection **3–5 min**; `checkpoints = max(1, ceil(N / 7.5))`; walking budget `[max(1, N − 5k), max(1, N − 3k)]`; estimate speed **60 straight-line m/min**.
- Sampling: **24** bearings (every 15°, starting at 0° = north) × **3** radii (budget min, mid, max minutes × 60 m). Dedupe allowed points within **25 m**.
- Router base: `https://routing.openstreetmap.de/routed-foot` (already used). Debounce router requests **400 ms**, abort stale ones, never request while dragging.
- Copy: `PINCH/ZOOM TO MOVE AROUND`, `TOGGLE OFF 'ROUTE ENDS IN LOOP' AND DRAG [pin] TO CHANGE END`, `TURN ON LOCATION TO CHOOSE AN END POINT`.
- No hex colors or font names in components: add tokens to `src/constants/theme.ts`. Use `useText()`.
- Modules loaded by tests (`routePlanning.ts`, `router.ts`, `geo.ts`) may have only `import type` imports or imports with an explicit `.ts` extension, because Node resolves no extensionless paths.
- Verification per task: `npm test` (from Task 1 on) and `npm run typecheck`, both exit 0, plus the listed manual checks in the dev client (`npm run start:dev`; for the Simulator use Features → Location → Custom Location 37.42586, −122.16478).
- Commits end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **Router offline or busy.** Allowed points come from straight-line estimates and lines are drawn straight. Dragging still snaps (Task 1 test `falls back to estimates when the router gave no times`; Task 4 manual check in airplane mode).
2. **Nothing fits the budget** (water, a closed campus). The pin still gets exactly one point: the sample closest to the budget midpoint (Task 1 test `keeps the closest sample when none fit`).
3. **Rapid ±5 taps.** Only the last minutes value's request may update the map, so an older response must never overwrite a newer one (Task 4: abort plus debounce, with a manual check).
4. **Dropping the pin where it snaps back to the same point.** The pin must visibly return to the dot, not stay where the finger let go (Task 5: remount key, with a manual check).
5. **Location denied.** No paw, pin or route, the location message shows, and SAVE keeps the previously saved `end` unchanged (Task 5 manual check).

---

### Task 1: Test runner and route-planning math

**Files:**
- Modify: `package.json` (add `"test": "node --test \"src/**/*.test.ts\""`; add devDependency via `npm i -D @types/node@22`)
- Modify: `tsconfig.json` (`compilerOptions.allowImportingTsExtensions: true`)
- Create: `src/lib/routePlanning.ts`
- Test: `src/lib/routePlanning.test.ts`

**Interfaces:**
- Consumes: `distanceMeters(a: LatLng, b: LatLng): number` from `./geo.ts`; `type LatLng` from `../config/routes`.
- Produces (`src/lib/routePlanning.ts`):
  - `export type Budget = { min: number; max: number }` (walking minutes)
  - `export type Timed = { point: LatLng; minutes: number | null }`
  - `export const STRAIGHT_M_PER_MIN = 60`
  - `export function checkpointCount(totalMinutes: number): number`
  - `export function walkingBudget(totalMinutes: number): Budget`
  - `export function offsetMeters(from: LatLng, bearingDeg: number, meters: number): LatLng`
  - `export function bearingDegrees(from: LatLng, to: LatLng): number` (in `[0, 360)`)
  - `export function estimateMinutes(from: LatLng, to: LatLng): number` (distance / 60)
  - `export function sampleRing(start: LatLng, budget: Budget): LatLng[]` (72 points, ordered radius-major: all 24 bearings at the min radius first)
  - `export function reachablePoints(start: LatLng, samples: Timed[], budget: Budget): LatLng[]`
  - `export function snapEnd(current: LatLng | null, allowed: LatLng[], start: LatLng): LatLng | null`
  - `export function loopWaypoints(start: LatLng, budget: Budget, scale?: number): LatLng[]` (returns `[start, W1, W2, start]`)
  - `export function loopScale(actualMinutes: number, budget: Budget): number | null`

- [ ] **Step 1: Wire up the runner.** Make the `package.json` and `tsconfig.json` edits above, then run `npm i -D @types/node@22`.

- [ ] **Step 2: Write the failing tests** in `src/lib/routePlanning.test.ts`. Import from `./routePlanning.ts` and `./geo.ts`, and use `START = { latitude: 37.42586, longitude: -122.16478 }`.

```ts
test("checkpointCount", () => {
  assert.deepEqual([5, 10, 15, 20, 30, 60, 300].map(checkpointCount), [1, 2, 2, 3, 4, 8, 40]);
});
test("walkingBudget", () => {
  assert.deepEqual(walkingBudget(5), { min: 1, max: 2 });
  assert.deepEqual(walkingBudget(10), { min: 1, max: 4 });
  assert.deepEqual(walkingBudget(15), { min: 5, max: 9 });
  assert.deepEqual(walkingBudget(60), { min: 20, max: 36 });
  assert.deepEqual(walkingBudget(300), { min: 100, max: 180 });
});
test("offsetMeters / bearingDegrees", () => {
  const east = offsetMeters(START, 90, 100);
  assert.ok(Math.abs(distanceMeters(START, east) - 100) < 0.5);
  assert.ok(Math.abs(bearingDegrees(START, east) - 90) < 0.5);
  assert.ok(Math.abs(bearingDegrees(START, offsetMeters(START, 350, 100)) - 350) < 0.5);
});
test("sampleRing", () => {
  const s = sampleRing(START, { min: 5, max: 9 });
  assert.equal(s.length, 72);
  assert.ok(Math.abs(distanceMeters(START, s[0]) - 300) < 1);  // min radius, due north
  assert.ok(Math.abs(s[0].longitude - START.longitude) < 1e-9);
  assert.ok(Math.abs(distanceMeters(START, s[24]) - 420) < 1); // mid radius
  assert.ok(Math.abs(distanceMeters(START, s[71]) - 540) < 1); // max radius
});
test("reachablePoints keeps only times inside the budget", () => {
  const a = offsetMeters(START, 0, 300), b = offsetMeters(START, 90, 300), c = offsetMeters(START, 180, 300);
  const out = reachablePoints(START, [{ point: a, minutes: 4 }, { point: b, minutes: 6 }, { point: c, minutes: 12 }], { min: 5, max: 9 });
  assert.deepEqual(out, [b]);
});
test("reachablePoints dedupes points within 25 m", () => {
  const a = offsetMeters(START, 0, 300), a2 = offsetMeters(a, 90, 10);
  assert.equal(reachablePoints(START, [{ point: a, minutes: 6 }, { point: a2, minutes: 6 }], { min: 5, max: 9 }).length, 1);
});
test("falls back to estimates when the router gave no times", () => {
  const near = offsetMeters(START, 0, 120), ok = offsetMeters(START, 90, 420); // 2 min, 7 min
  assert.deepEqual(reachablePoints(START, [{ point: near, minutes: null }, { point: ok, minutes: null }], { min: 5, max: 9 }), [ok]);
});
test("keeps the closest sample when none fit", () => {
  const far = offsetMeters(START, 0, 300), farther = offsetMeters(START, 90, 300);
  assert.deepEqual(reachablePoints(START, [{ point: far, minutes: 30 }, { point: farther, minutes: 12 }], { min: 5, max: 9 }), [farther]);
});
test("snapEnd", () => {
  const n = offsetMeters(START, 10, 300), e = offsetMeters(START, 90, 300), w = offsetMeters(START, 340, 300);
  assert.equal(snapEnd(null, [], START), null);
  assert.deepEqual(snapEnd(null, [e, n, w], START), n);  // closest to due north (10° beats 340°)
  assert.deepEqual(snapEnd(offsetMeters(START, 80, 280), [e, n, w], START), e); // nearest to the drop
});
test("loopWaypoints is an equilateral triangle sized to the budget midpoint", () => {
  const [s, w1, w2, back] = loopWaypoints(START, { min: 5, max: 9 }); // mid 7 min → 420 m perimeter
  assert.deepEqual(s, START); assert.deepEqual(back, START);
  for (const d of [distanceMeters(s, w1), distanceMeters(w1, w2), distanceMeters(w2, s)]) assert.ok(Math.abs(d - 140) < 1);
  assert.ok(Math.abs(distanceMeters(START, loopWaypoints(START, { min: 5, max: 9 }, 0.5)[1]) - 70) < 1);
});
test("loopScale", () => {
  assert.equal(loopScale(7, { min: 5, max: 9 }), null);
  assert.ok(Math.abs(loopScale(10, { min: 5, max: 9 })! - 0.7) < 1e-9);
});
```

- [ ] **Step 3: Run `npm test`.** Expected: FAIL, cannot find module `./routePlanning.ts`.

- [ ] **Step 4: Implement `src/lib/routePlanning.ts`** with the signatures above.
  - `offsetMeters` uses the flat-earth offset `demoRouteAround` already uses (111 320 m per degree of latitude, scaled by cos(latitude) for longitude).
  - `reachablePoints` order: if every `minutes` is `null`, replace each with `estimateMinutes(start, point)`. Treat any remaining `null` as out of range. Keep points with `min ≤ minutes ≤ max`. If none are kept, keep the single sample whose minutes is closest to `(min + max) / 2`. Then drop any point within 25 m of one already kept, preserving input order.
  - `snapEnd`: with no current point, pick the minimum of `min(b, 360 − b)` over the bearings. With a current point, pick the minimum `distanceMeters` to it.
  - `loopWaypoints`: side = `mid × 60 / 3 × scale`, with W1 at bearing 330° and W2 at 30°.
  - `loopScale`: returns `mid / actual` when `actual` is outside the budget.

- [ ] **Step 5: Run `npm test && npm run typecheck`.** Expected: all tests pass, typecheck exits 0.

- [ ] **Step 6: Commit.** `git add package.json package-lock.json tsconfig.json src/lib/routePlanning.ts src/lib/routePlanning.test.ts` → `git commit -m "Add route-planning math for the Preferences map, with node:test"`

---

### Task 2: Router client

**Files:**
- Create: `src/lib/router.ts`
- Test: `src/lib/router.test.ts`
- Modify: `src/lib/walkingRoute.ts` (`fetchWalkingRoute` calls `fetchWalkingPath`; delete its local `ROUTER`, `OsrmResponse`, `toLatLng`)

**Interfaces:**
- Consumes: `type LatLng`; `type Timed` from Task 1.
- Produces (`src/lib/router.ts`):
  - `export type WalkingPath = { path: LatLng[]; snapped: LatLng[]; meters: number; minutes: number }`
  - `export function parseTableResponse(data: unknown): Timed[]`: one entry per destination *after* the source at index 0, using the snapped `destinations[i].location` and `durations[0][i] / 60` (`null` stays `null`). Throws if `code !== "Ok"`.
  - `export function parseRouteResponse(data: unknown, waypointCount: number): WalkingPath`: throws if `code !== "Ok"`, there is no route, or `waypoints.length !== waypointCount` (the same checks `fetchWalkingRoute` makes today).
  - `export async function fetchWalkingMinutes(from: LatLng, to: LatLng[], signal?: AbortSignal): Promise<Timed[]>`: `GET {base}/table/v1/foot/{from;to…}?sources=0`
  - `export async function fetchWalkingPath(points: LatLng[], signal?: AbortSignal): Promise<WalkingPath>`: `GET {base}/route/v1/foot/{points}?overview=full&geometries=geojson&steps=false`
  - Coordinates are formatted as `lng.toFixed(6),lat.toFixed(6)` joined by `;`. A non-2xx response throws `router <status>`.

- [ ] **Step 1: Write the failing tests** in `src/lib/router.test.ts`:

```ts
const TABLE = { code: "Ok",
  destinations: [{ location: [-122.164624, 37.426046] }, { location: [-122.165381, 37.424459] }, { location: [-122.159948, 37.429482] }],
  durations: [[0, 216.5, null]] };
test("parseTableResponse skips the source and converts seconds", () => {
  const out = parseTableResponse(TABLE);
  assert.equal(out.length, 2);
  assert.deepEqual(out[0].point, { latitude: 37.424459, longitude: -122.165381 });
  assert.ok(Math.abs(out[0].minutes! - 216.5 / 60) < 1e-9);
  assert.equal(out[1].minutes, null);
});
test("parseTableResponse throws on a router error", () => {
  assert.throws(() => parseTableResponse({ code: "InvalidQuery" }), /InvalidQuery/);
});
const ROUTE = { code: "Ok",
  routes: [{ distance: 350, duration: 300, geometry: { coordinates: [[-122.1648, 37.4259], [-122.1650, 37.4251]] } }],
  waypoints: [{ location: [-122.1648, 37.4259] }, { location: [-122.1650, 37.4251] }] };
test("parseRouteResponse", () => {
  const r = parseRouteResponse(ROUTE, 2);
  assert.equal(r.minutes, 5); assert.equal(r.meters, 350);
  assert.deepEqual(r.path[1], { latitude: 37.4251, longitude: -122.165 });
  assert.throws(() => parseRouteResponse(ROUTE, 3));
});
```

- [ ] **Step 2: Run `npm test`.** Expected: FAIL, cannot find module `./router.ts`.
- [ ] **Step 3: Implement `src/lib/router.ts`**, then switch `fetchWalkingRoute` to `fetchWalkingPath` with no change in behavior (it still returns `source: "router"`, the snapped checkpoints, and `meters`).
- [ ] **Step 4: Run `npm test && npm run typecheck`.** Expected: pass, exit 0. Manual check: start a walk and confirm the route still follows paths.
- [ ] **Step 5: Commit.** `git add src/lib/router.ts src/lib/router.test.ts src/lib/walkingRoute.ts` → `git commit -m "Add walking-router client with table and route calls"`

---

### Task 3: Save the end point with preferences

**Files:**
- Modify: `src/config/preferences.ts`, `src/lib/db.ts` (Preferences section), `supabase/preferences.sql`

**Interfaces:**
- Produces: `Preferences` gains `end: LatLng | null` (`import type { LatLng } from "./routes"`). `DEFAULT_PREFERENCES.end = null`. `getPreferences` / `savePreferences` map it to `end_lat` / `end_lng`.

- [ ] **Step 1: Edit `supabase/preferences.sql`** (it isn't applied yet, so edit the `create table` itself). Add `end_lat double precision` and `end_lng double precision`, both nullable, plus `check ((end_lat is null) = (end_lng is null))`. Add a comment that other screens read the end point from here.
- [ ] **Step 2: Add the field and the mapping.** `PreferencesRow` gets `end_lat: number | null; end_lng: number | null`. When reading, both must be numbers to produce `{ latitude, longitude }`; otherwise `null`.
- [ ] **Step 3: Run `npm run typecheck`.** Expected: exit 0. Anything that builds a `Preferences` literal must now include `end`.
- [ ] **Step 4: Commit.** `git add supabase/preferences.sql src/config/preferences.ts src/lib/db.ts` → `git commit -m "Store the walk end point with preferences"`

---

### Task 4: Location and planned-route hooks

**Files:**
- Create: `src/hooks/useCurrentPosition.ts`, `src/hooks/usePlannedRoute.ts`
- Modify: `src/components/CoverMap.tsx` (use `useCurrentPosition`; no change in behavior)

**Interfaces:**
- Consumes: Task 1 (`walkingBudget`, `sampleRing`, `reachablePoints`, `loopWaypoints`, `loopScale`), Task 2 (`fetchWalkingMinutes`, `fetchWalkingPath`).
- Produces:
  - `export function useCurrentPosition(): { position: LatLng | null; status: "pending" | "denied" | "ready" }`: one read on mount (last known, else current, with Balanced accuracy). This is CoverMap's existing logic, moved. If permission is granted but no fix arrives, the status is `"denied"`.
  - `export function useEndCandidates(start: LatLng | null, totalMinutes: number, enabled: boolean): LatLng[] | null`: `null` while disabled or before the first result.
  - `export function useLoopPath(start: LatLng | null, totalMinutes: number, enabled: boolean): LatLng[] | null`
  - `export function useWalkPath(points: LatLng[] | null): LatLng[] | null`: router path, or the straight `points` until or unless it loads.

- [ ] **Step 1: Write `useCurrentPosition` and switch CoverMap to it.**
- [ ] **Step 2: Write the three hooks.** Each effect waits 400 ms (`setTimeout`), then fetches with an `AbortController`. Cleanup clears the timer and aborts, so stale responses are dropped (Review Focus 3).
  - `useEndCandidates`: `samples = sampleRing(start, budget)`, then `fetchWalkingMinutes`, then `reachablePoints`. On failure (and not aborted), `console.warn` and use `reachablePoints(start, samples.map(p => ({ point: p, minutes: null })), budget)`.
  - `useLoopPath`: fetch `loopWaypoints(start, budget)`. If `loopScale(minutes, budget)` returns a scale, fetch once more with it and keep the second result. On failure, return the straight waypoints.
  - Effect keys are stable values: `JSON.stringify(start)`, minutes, enabled, and points.
- [ ] **Step 3: Run `npm test && npm run typecheck`.** Expected: pass, exit 0. Manual check: the Home cover map still appears.
- [ ] **Step 4: Commit.** `git add src/hooks/useCurrentPosition.ts src/hooks/usePlannedRoute.ts src/components/CoverMap.tsx` → `git commit -m "Add hooks for current position, end candidates and loop path"`

---

### Task 5: Live map on the Preferences screen

**Files:**
- Modify: `src/constants/theme.ts`, `src/components/WalkMap.tsx` (use `PawMarker`), `src/app/preferences.tsx`
- Create: `src/components/ui/MapMarkers.tsx`, `src/components/PreferencesMap.tsx`

**Interfaces:**
- Consumes: Task 1 `snapEnd`; Task 4 hooks; `Preferences.end` (Task 3).
- Produces:
  - `export function PawMarker(): JSX.Element` (WalkMap's current `you` view and its styles, moved) and `export function EndPin({ size }: { size?: number }): JSX.Element` (SVG lime teardrop, ink outline and dot; the default size is `size.endPinH`).
  - `PreferencesMap` props: `{ start: LatLng | null; locationDenied: boolean; path: LatLng[] | null; end: LatLng | null; candidates: LatLng[] | null; onDropEnd: (dropped: LatLng) => void }`. `end` is null when the loop is on.

- [ ] **Step 1: Add tokens** with one-line comments: `overlay.mapScrim` (ink at 0.45 opacity), `size.endPinW: 30`, `size.endPinH: 40`, `size.snapDot: 8`, `overlay.snapDot` (white at 0.7), and a `text.mapHint` style (Sen-Bold, 20, letter spacing 1, white, uppercase, centered).
- [ ] **Step 2: Write `MapMarkers.tsx` and switch WalkMap to `PawMarker`.** Manual check: the walk map looks unchanged.
- [ ] **Step 3: Write `PreferencesMap.tsx`.** Children are drawn in this order:
  1. A world-polygon `fill` layer with `overlay.mapScrim`, so it dims the labels but sits under everything else.
  2. The route line (WalkMap's planned-route paint).
  3. The `snapDot` circle layer, only while dragging.
  4. The paw `ViewAnnotation`.
  5. `ViewAnnotation draggable` with `anchor="bottom"`, `key={"end-" + drops}`.

  `onDragStart` sets dragging on. `onDragEnd` sets it off, increments `drops` (forcing a remount so the pin returns to the snapped point, Review Focus 4), and calls `onDropEnd` with `nativeEvent.lngLat`.

  `Map` props: `touchRotate={false}`, `touchPitch={false}`, attribution, logo and compass off. The camera starts at the paw at zoom 15.4. When the candidates or the path change, call `cameraRef.fitBounds` over start + candidates (or the path) with padding `{ top: 170, bottom: 0.35 × window height, left: 40, right: 40 }` and a 600 ms duration.

  The instructions overlay is a `pointerEvents="none"` view at `top: insets.top + 100`. It shows the two lines, with `<EndPin size={22} />` inline in the second, or the location message when `locationDenied`. Before the position resolves, draw the blurred `map-blurred.png` as CoverMap does.
- [ ] **Step 4: Wire `preferences.tsx`.** Replace `<CoverMap />` with `<PreferencesMap />`.
  - `const { position, status } = useCurrentPosition()`.
  - `candidates = useEndCandidates(position, draft.plannedMinutes, !draft.endsInLoop)` and `loopPath = useLoopPath(position, draft.plannedMinutes, draft.endsInLoop)`.
  - `oneWay = useWalkPath(!draft.endsInLoop && position && draft.end ? [position, draft.end] : null)`.
  - An effect on `candidates` runs `setDraft(d => ({ ...d, end: snapEnd(d.end, candidates, position) }))` only when the result differs. It skips while `candidates` or `position` is null (loop on, or no location), so the saved `end` is kept untouched. It also waits for `loaded`, so it never runs before the saved row arrives.
  - `onDropEnd = p => setDraft(d => ({ ...d, end: snapEnd(p, candidates ?? [], position!) ?? d.end }))`.
  - Pass `end={draft.endsInLoop ? null : draft.end}`. Update the header comment: the map is now live.
- [ ] **Step 5: Verify.** Run `npm test && npm run typecheck`, expect exit 0. Then check manually in the dev client:
  - Loop on: there's no pin, a loop route starts and ends at the paw, and the map pans and zooms but won't rotate.
  - Loop off at 15 min: the pin appears near north, about 5–9 min from the paw along paths. Dragging shows dots, and releasing snaps to one. Dropping right back where it started re-snaps visibly.
  - Tap +5 six times fast: one refit, and the pin moves to the new ring.
  - SAVE, reopen: the pin is where you left it. BACK after moving it, reopen: the old pin is back.
  - Airplane mode, loop off: dots and the pin still work, and the lines are straight.
  - Simulator → Location → None (or deny permission): the location message shows, there's no paw, pin or route, and SAVE works.
  - Settings text size large: the instructions wrap and don't clip.
- [ ] **Step 6: Commit.** `git add src/constants/theme.ts src/components/ui/MapMarkers.tsx src/components/WalkMap.tsx src/components/PreferencesMap.tsx src/app/preferences.tsx` → `git commit -m "Live Preferences map with snapping end pin"`
