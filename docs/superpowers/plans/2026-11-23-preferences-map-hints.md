# Preferences Map Hints and Sheet Footer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** On Preferences, move the map instructions to the top, dim the map more, let a map touch hide the instructions and dimming (with a "?" to bring them back), keep BACK and SAVE visible when the sheet is minimized, and update the copy.

**Architecture:** All instruction state lives in `PreferencesMap.tsx`. One `Animated.Value` (1 = shown) fades the instructions in and the "?" out, and the scrim's `fill-opacity` follows the same boolean. BACK and SAVE move into a footer pinned to the screen bottom, outside the sliding sheet. The sheet slides behind it, so the footer shows in both states. The screen passes the instructions' bottom edge to the sheet, which caps its height there.

**Tech Stack:** Expo SDK 58, React Native `Animated`, `@maplibre/maplibre-react-native` 11.5.1 (`Map` `onPress` / `onLongPress` / `onRegionWillChange` with `nativeEvent.userInteraction`, `ViewAnnotation` `onDragStart`, `Layer` paint transitions), `src/lib/motion.ts`.

**Spec:** `docs/superpowers/specs/2026-11-23-preferences-map-hints.md`

## Global Constraints

- Copy, exact: toggle label `Loop route?` (rendered uppercase by `text.prefHeading`), accessibility label `Loop route`. Instructions, three `<Text>` lines: `PINCH/ZOOM TO MOVE AROUND` / `TOGGLE OFF "LOOP ROUTE?" TO` / `DRAG AND MOVE <EndPin size={22} /> TO CHANGE END LOCATION`. The denied copy is unchanged.
- "?" button: `IconButton kind="help"` from `src/components/ui/IconButton.tsx`, `accessibilityLabel="Show map instructions"`, placed at `top: insets.top + space.sm, right: space.lg` (same as the walk screen).
- Hiding or showing the instructions must not move the camera. Keep the instructions mounted (opacity only), so `hintsHeight` and the fit padding stay the same.
- Motion follows `CLAUDE.md`: tap-driven fades use native-driven `Animated.spring` with `spring()` from `src/lib/motion.ts`, and an interrupted fade hands over velocity through `springAt()`, as `src/components/ui/SpringSlots.tsx` does. With `useReducedMotion()` on, values snap. The one exception is the MapLibre scrim: paint can't spring, so it uses `"fill-opacity-transition": { duration: reduced ? 0 : 250, delay: 0 }`.
- No hex colors in components. Colors go in `src/constants/theme.ts`.
- Out of scope: the right phone, `walkSession`, `sync`, `routePlanning`, `router`, and the camera fit math.
- Verification per task: `npm run typecheck` and `npm test` both exit 0, plus the listed manual checks on "iPhone 17 Pro (L)" (`npm run start:dev`; `xcrun simctl location <udid> set 37.42586,-122.16478`).
- Commits end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

No automated tests: every change is React Native UI, and `npm test` covers only pure modules. Each task is verified with typecheck plus manual checks.

## Review Focus

1. **Programmatic camera moves.** The screen's own `fitBounds` (on open, after ±5, after a loop toggle) fires `onRegionWillChange` with `userInteraction: false`, and that must not hide the instructions. (Task 2 check.)
2. **Largest Settings text size.** The instructions wrap to more lines. The fully expanded sheet must still stop below them, and TOTAL TIME and WALK TYPE scroll inside it. (Task 3 check.)
3. **Route readability on the darker scrim.** The route line is ink on an ink scrim. It must stay clearly visible while dimmed. (Task 1 check.)
4. **Touches on the sheet aren't map touches.** Dragging the sheet, flipping the toggle, ±5 and BACK/SAVE must not hide the instructions. (Task 2 check.)
5. **Quick touch then "?".** Restoring mid-fade continues from the current opacity, with no jump. The next touch hides them again. (Task 2 check.)

---

### Task 1: Copy, position and darker scrim

**Files:**
- Modify: `src/components/PreferencesMap.tsx:76` (`hintsTop`), `:170-181` (instruction copy)
- Modify: `src/components/preferences/PreferencesSheet.tsx:3`, `:136`, `:143` (toggle label, a11y label, header comment)
- Modify: `src/constants/theme.ts:53` (`overlay.mapScrim`), `:161` (comment)

**Interfaces:**
- Produces: `hintsTop = insets.top + space.lg` in `PreferencesMap`.

- [ ] **Step 1: Set `hintsTop` to `insets.top + space.lg`** (was `+ 100`).
- [ ] **Step 2: Replace the instruction lines** with the three lines from Global Constraints. Line 2 is `TOGGLE OFF "LOOP ROUTE?" TO` (write the quotes as `{'"'}`, or wrap the string in a JS expression).
- [ ] **Step 3: Rename the toggle** to `Loop route?` / `Loop route`, and update the comments in the sheet header and `theme.ts:161`.
- [ ] **Step 4: Darken the scrim:** set `mapScrim: "rgba(46,37,35,0.65)"` (ink 65%) and update its comment.
- [ ] **Step 5: Verify.** Run `npm run typecheck && npm test` and expect exit 0. In the Simulator, check that:
  - the three lines sit just under the status bar
  - the expanded sheet doesn't cover them
  - the white text reads clearly
  - with the loop off, the route line and the lime pin are clearly visible on the darker map (if the route isn't, use 0.6)
  - the toggle reads LOOP ROUTE?
- [ ] **Step 6: Commit** with the message `Move Preferences instructions up, darken map, rename loop toggle`.

### Task 2: Map touch hides the instructions, "?" restores them

**Files:**
- Modify: `src/components/PreferencesMap.tsx`

**Interfaces:**
- Consumes: `hintsTop` (Task 1), `IconButton`, `spring` / `springAt` / `useReducedMotion` from `src/lib/motion.ts`.
- Produces: nothing new. The props are unchanged.

- [ ] **Step 1: Add the state.** `const [hintsShown, setHintsShown] = useState(true)`, plus one `Animated.Value` `shown` (initially 1), built once. `setHints(next: boolean)` sets the state and springs `shown` to `next ? 1 : 0`: native driver, `spring()` defaults, start velocity from `springAt()` when a fade is in flight, snap when `reduced`. `hideHints` is stable (`useCallback`) and does nothing when the instructions are already hidden.
- [ ] **Step 2: Wire the touches.** On `<Map>`, `onPress` and `onLongPress` call `hideHints`. `onRegionWillChange` calls it only when `e.nativeEvent.userInteraction` is true. On the end pin, `onDragStart` also calls it (keep the existing dragging logic).
- [ ] **Step 3: Fade the scrim.** Set the `pref-scrim-fill` paint to `{ "fill-color": overlay.mapScrim, "fill-opacity": hintsShown ? 1 : 0, "fill-opacity-transition": { duration: reduced ? 0 : 250, delay: 0 } }`.
- [ ] **Step 4: Fade the instructions.** Make the hints container an `Animated.View` with `opacity: shown`. Keep it mounted and keep the `onLayout`. Set `accessibilityElementsHidden={!hintsShown}` and `importantForAccessibility={hintsShown ? "auto" : "no-hide-descendants"}`.
- [ ] **Step 5: Add "?".** Render it only when `start` is set (the map exists, so a denied location never shows it). Wrap it in an `Animated.View` at the Global Constraints position, with `opacity: Animated.subtract(1, shown)` and `pointerEvents={hintsShown ? "none" : "box-none"}`, hidden from accessibility while the instructions are shown. Pressing it calls `setHints(true)`.
- [ ] **Step 6: Verify.** Run `npm run typecheck && npm test` and expect exit 0. In the Simulator, check each of these:
  - Open the screen and wait for the fit: the instructions stay up. Tap ±5 and flip the toggle: they stay up (Review Focus 1 and 4).
  - Tap the map: the instructions and dimming fade out, "?" fades in, and the camera doesn't move.
  - Press "?": it fades out and the dimming and instructions return. Then pan, pinch, long-press, or drag the pin: each one hides them.
  - Tap the map, then press "?" right away: no jump (Review Focus 5).
  - Drag the sheet: the instructions stay up.
  - With Settings → Accessibility → Reduce Motion on, all of the above snap.
- [ ] **Step 7: Commit** with the message `Hide Preferences instructions on map touch; ? brings them back`.

### Task 3: BACK and SAVE in a pinned footer; sheet stops below the instructions

**Files:**
- Modify: `src/components/preferences/PreferencesSheet.tsx`
- Modify: `src/components/PreferencesMap.tsx` (report the instructions' bottom edge)
- Modify: `src/app/preferences.tsx` (pass the edge through)

**Interfaces:**
- Produces:
  - `PreferencesMap` prop `onHintsBottom?: (y: number) => void`, called with `hintsTop + hintsHeight` (screen y) whenever either changes.
  - `PreferencesSheet` prop `maxTop: number`: the screen y the sheet's top edge may not go above.
- Consumes: `hintsTop` (Task 1).

- [ ] **Step 1: Report the edge.** In `PreferencesMap`, call `onHintsBottom?.(hintsTop + hintsHeight)` in an effect on `[hintsTop, hintsHeight]`.
- [ ] **Step 2: Pass it through.** In `preferences.tsx`, add `const [hintsBottom, setHintsBottom] = useState(0)`. Pass `onHintsBottom={setHintsBottom}` to the map and `maxTop={hintsBottom}` to the sheet.
- [ ] **Step 3: Restructure the sheet.**
  - **Footer:** move the `actions` row out of the `ScrollView` into a footer `View`, rendered after the sliding `Animated.View` so it draws on top. Position it absolute at `left: 0, right: 0, bottom: 0`, with `backgroundColor: colors.cream`, `paddingHorizontal: 30`, `paddingTop: space.xl` and `paddingBottom: bottomPad`. Measure `footerHeight` with `onLayout`. The footer stays accessible and touchable in both states.
  - **Sheet:** the sliding sheet gets `paddingBottom: footerHeight` (outside the body, so `bodyHeight`, and so the collapse distance, still covers only TOTAL TIME and WALK TYPE). Drop the header's `bottomPad` spacer. The body's `paddingTop` becomes `BODY_GAP`, with no `paddingBottom`.
  - **Height cap:** change the sheet's `maxHeight` from `height * 0.85` to `height - maxTop - space.lg`.
  - **Comment:** update the file's header comment, which describes the collapsed state.
- [ ] **Step 4: Verify.** Run `npm run typecheck && npm test` and expect exit 0. In the Simulator, check each of these:
  - Minimized: LOOP ROUTE? with BACK and SAVE in a row below it, nothing clipped, and no map showing between the sheet and the footer.
  - Expanded: TOTAL TIME, WALK TYPE, then BACK and SAVE at the bottom. Both still work, SAVE saves and returns, and BACK discards.
  - Drag, flick and rubber-band the sheet: the footer never moves, and no gap opens above it.
  - At the largest Settings text size, the expanded sheet's top stays below the last instruction line and the body scrolls (Review Focus 2).
- [ ] **Step 5: Commit** with the message `Keep BACK/SAVE visible when the Preferences sheet is minimized`.
- [ ] **Step 6: Update `CLAUDE.md`.** In its Preferences section, note that the instructions hide on a map touch (and "?" restores them) and that BACK and SAVE sit in a pinned footer. Commit with that change.
