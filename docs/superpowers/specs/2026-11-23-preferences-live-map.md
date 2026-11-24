# Preferences Live Map — Spec

**Date:** 2026-11-23 · **Branch:** `prince/preferences` · **Follows:** `2026-11-23-preferences-screen.md`

## Goal

Replace the Preferences screen's blurred, non-interactive background with a live map. It shows the walk the current preferences would produce: the user's start (paw), the walking path, and, when the route doesn't loop, a draggable end pin that only lands on points reachable within the chosen total time. The end point is saved with the other preferences so later screens can use it.

## Out of scope (later steps)

- Wiring preferences (including the end point) into `HARDCODED_WALK`, `createWalk`, or the walk screen.
- Drawing or saving checkpoint positions. The checkpoint count is used only in the time math below.
- Different prompts per walk type, and anything on the RIGHT phone.

## Design

- `docs/design/preferences/live-map-loop-off.png`: loop off, sheet collapsed. **The paw and the pin are swapped in this screenshot.** The paw (top left) is really the end pin, and the pin is really the start, drawn as the paw. Use the marker *styles* from it, not their positions.
- `expanded.png` / `collapsed-loop-*.png` (from the previous spec): the sheet and the instruction text position. In those, the map behind is a placeholder.

## Requirements

1. **Start (paw).** The user's current location, read once when the screen opens. It is drawn like the walk map's you-are-here marker (lime circle, ink border, paw). It can't be moved.
2. **Map.** Live and interactive: pan and pinch-zoom. Rotate and pitch are off. It uses the full walk-map style **with labels**, dimmed by an ink scrim that sits *under* the paw, the route line and the pin. Touches go through to the map.
3. **Instructions** (white, uppercase, centered, over the top of the map, never blocking touches):
   - `PINCH/ZOOM TO MOVE AROUND`
   - `TOGGLE OFF 'ROUTE ENDS IN LOOP' AND DRAG [pin icon] TO CHANGE END`
   - They wrap at large text size.
4. **End pin.** A lime teardrop location pin with an ink outline and an ink dot (as in the screenshot). It is shown **only when ROUTE ENDS IN LOOP? is off.**
5. **Route line.** The walk-map planned-route style (ink, `size.routeLine`), drawn along real walking paths:
   - Loop off: start → end pin.
   - Loop on: a loop that leaves the start and returns to it. There is no pin.
   - No checkpoint markers on this screen.
6. **Time model.** `N` = TOTAL TIME (ESTIMATED), in minutes. It covers the *whole* route (loop on: out and back; loop off: one way only).
   - Checkpoints come every 5–10 minutes, and the end counts as one: `checkpoints = max(1, ceil(N / 7.5))`, so 10 min → 2.
   - Each checkpoint has a reflection lasting 3–5 min, so the walking-time budget is `[max(1, N − 5·checkpoints), max(1, N − 3·checkpoints)]` minutes.
   - Walking speed is the same for every walk type: the router's real walking times, or 60 m of straight-line distance per minute when estimating.
7. **Snapping (loop off).**
   - The allowed end points are found by sampling 24 directions × 3 distances around the start and keeping the ones whose real walking time from the start fits the budget. Each sample is moved onto the nearest walkable path.
   - While dragging, the allowed points show as faint dots. On release, the pin jumps to the nearest one.
   - When the loop is first turned off with no saved end, the pin goes to the allowed point closest to due north of the start.
   - When the budget or the start changes, the pin moves to the nearest new allowed point. A saved end from somewhere else gets re-checked the same way.
8. **Loop on.** The map works the same, with no pin. The saved end is kept, not cleared, so turning the loop off again brings it back.
9. **Camera.** Starts centered on the paw. When the allowed points or the loop route change, it zooms to fit them, leaving room for the instructions and the sheet. Long walks (up to 300 min, about 18 km) zoom out; the sample count stays the same.
10. **Persistence.** `end` (a coordinate, or none) is saved with the other preferences, in new nullable `end_lat` / `end_lng` columns of the `preferences` table (`supabase/preferences.sql`, not applied yet). Saving still goes through `src/lib/preferences.ts` (in memory until `SAVE_TO_SUPABASE` is on). BACK still discards changes.
11. **Failures.**
    - Router offline or failing: estimate with straight-line time and draw straight lines. Dragging and snapping keep working.
    - Location denied or unavailable: no paw, pin, or route. The instruction area reads `TURN ON LOCATION TO CHOOSE AN END POINT`. The sheet still works and SAVE keeps any saved end as it was.
    - No sample fits the budget (e.g. surrounded by water): keep the one sample whose time is closest to the budget, so the pin always has somewhere to go.
12. **Router use.** The free foot router (`routing.openstreetmap.de/routed-foot`) is used as it already is in `src/lib/walkingRoute.ts`. One table request per budget/start change and one route request per route change, debounced, never while dragging.
