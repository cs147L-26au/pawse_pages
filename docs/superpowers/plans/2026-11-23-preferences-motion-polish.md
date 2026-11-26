# Preferences Motion Polish Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the WALK TYPE carousel pan as smoothly as the MIN roll, give the three map instructions even line spacing, and dim the live map to ink 78%.

**Architecture:** Move the motion-blur geometry out of `SpringSlots` into a pure, tested `src/lib/motionBlur.ts`. It sets the blur in pixels, capped at MIN's tuning, so any step size gets MIN's subtle smear. `SpringSlots` then memoizes each slot, and both callers pass a stable `renderSlot`, so a tap re-renders only the slot that enters. The instruction fix sets an explicit `lineHeight` on `text.mapHint`, so the line with the inline pin is no taller than the others.

**Tech Stack:** Expo SDK 58, React Native `Animated` (native driver), MapLibre RN, `node:test` with native TS stripping.

**Spec:** `docs/superpowers/specs/2026-11-23-preferences-motion-polish.md`

## Global Constraints

- Springs only: `spring()` / `springAt()` from `src/lib/motion.ts`. Native-driven, with velocity handed over on interruption. No durations or easing curves.
- Animate only `transform` and `opacity`. Build `Animated` nodes once in `useMemo`.
- `useReducedMotion()` on: snap, render no trail copies.
- Tested modules have no React Native imports. Test files start with `/// <reference types="node" />`, and imports use explicit `.ts` extensions.
- Colours and sizes go in `src/constants/theme.ts`, not in components.
- Scrim: `overlay.mapScrim = "rgba(46,37,35,0.78)"` (ink 78%). Route line unchanged.
- The branch has unrelated uncommitted `TODO(supabase)` edits. Each commit `git add`s only the files its task lists.

## Review Focus

1. **Rapid taps** (5+ quick taps on > or +5): the remaining distance passes one step, but trail copies stay within the pixel cap and the strip never shows empty slots. Pinned by `"trails never shift more than the cap"` (Task 1) and the rapid-tap check (Task 2).
2. **Reversal mid-flight** (>, then < before it settles): the pan turns around smoothly, with no jump or restart. Checked in Task 2, step 5.
3. **Text size Small/Large:** MIN's roll is unchanged at line heights 21 / 24 / 29. Pinned by `"MIN keeps today's blur at every text size"` (Task 1). Instruction spacing stays even at every size, and the 22 px pin fits Small's 23 px line (Task 3 check).
4. **Reduce Motion on:** both controls snap with no trail copies, and the hints and scrim snap. Checked in Task 2, step 5 and Task 3, step 4.
5. **A zero or tiny `extent`** (before a font metric is known): interpolation ranges must stay strictly increasing, or `Animated` throws. Pinned by `"tiny extents keep ranges strictly increasing"` (Task 1).

---

### Task 1: Pixel-capped blur profile

**Files:**
- Create: `src/lib/motionBlur.ts`
- Test: `src/lib/motionBlur.test.ts`
- Modify: `src/components/ui/SpringSlots.tsx:35` (drop `TRAIL_SPACING`), `:63-83` (build nodes from the profile), header comment `:9-12`
- Modify: `CLAUDE.md` (the Motion → "Motion blur" bullet: add one sentence saying the blur geometry is in pixels, capped at MIN's tuning, in `src/lib/motionBlur.ts`)

**Interfaces:**
- Produces:
  ```ts
  export const BLUR_REFERENCE_PX = 32;
  export const TRAIL_SPACING = 0.07;
  export type Range = { inputRange: number[]; outputRange: number[] };
  export type BlurProfile = {
    blur: Range;                                   // lag (px) → 0..1 blur strength
    mainOpacity: Range;                            // blur → main strip opacity
    trails: { shift: Range; opacity: number }[];   // per copy: lag (px) → extra offset (px); peak opacity
  };
  export function blurProfile(extent: number, trail: number): BlurProfile;
  ```
  `lag` is the remaining distance, `offset + target`, the same as today.

- [ ] **Step 1: Write the failing tests** in `src/lib/motionBlur.test.ts`

  Add a test-local helper `at(range, x)` that clamps and linearly interpolates, like `Animated`'s `extrapolate: "clamp"`. Also add `near(a, b)` with a 1e-9 tolerance.
  - `"MIN keeps today's blur at every text size"`: for `extent` in `[21, 24, 29]`, with `p = blurProfile(extent, 2)`:
    - `p.blur.inputRange` is near `[-extent, -0.1*extent, 0, 0.1*extent, extent]`.
    - `p.blur.outputRange` deep-equals `[1, 1, 0, 1, 1]`.
    - For every lag in `[-extent, -extent/2, -1, 0, 1, extent/2, extent]` and `i` in `1..2`, `at(p.trails[i-1].shift, lag)` is near `0.07 * lag * i`.
  - `"carousel blur is as tight as MIN's"`: with `p = blurProfile(195, 2)`:
    - `p.blur.inputRange` is near `[-32, -3.2, 0, 3.2, 32]`.
    - `at(p.trails[0].shift, 195)` is near `2.24`, and `at(p.trails[1].shift, 195)` is near `4.48`. Today's code gives 13.65 and 27.3.
    - `at(p.trails[0].shift, -195)` is near `-2.24`.
  - `"trails never shift more than the cap"`: for `extent` in `[24, 195, 1000]` and lag in `[-5000, -400, 400, 5000]`, `Math.abs(at(p.trails[i-1].shift, lag)) <= 0.07 * 32 * i + 1e-9`.
  - `"trail copies fade with distance"`: `blurProfile(24, 2).trails.map(t => t.opacity)` deep-equals `[0.3, 0.15]`. `blurProfile(24, 0).trails` deep-equals `[]`. `blurProfile(24, 2).mainOpacity` deep-equals `{ inputRange: [0, 1], outputRange: [1, 0.8] }`.
  - `"tiny extents keep ranges strictly increasing"`: for `extent` in `[0, 0.5]`, every `inputRange` (blur and each shift) is strictly increasing.

- [ ] **Step 2: Run the tests and confirm they fail**

  Run: `node --test src/lib/motionBlur.test.ts`
  Expected: FAIL with `ERR_MODULE_NOT_FOUND` for `./motionBlur.ts`.

- [ ] **Step 3: Implement `blurProfile(extent, trail)` in `src/lib/motionBlur.ts`** (no imports)

  ```
  px    = clamp(extent, 1, BLUR_REFERENCE_PX)
  blur  = [-px, -0.1px, 0, 0.1px, px] → [1, 1, 0, 1, 1]
  shift_i (i = 1..trail) = [-REF, REF] → [-TRAIL_SPACING·REF·i, +TRAIL_SPACING·REF·i]   (REF = BLUR_REFERENCE_PX)
  opacity_i = 0.3 / i
  mainOpacity = [0, 1] → [1, 0.8]
  ```

- [ ] **Step 4: Run the tests and confirm they pass**

  Run: `node --test src/lib/motionBlur.test.ts`, then `npm test`.
  Expected: all pass. The existing routePlanning and router tests are unaffected.

- [ ] **Step 5: Wire it into `SpringSlots`**

  In the `useMemo`, build `const p = blurProfile(extent, trail)` and set:
  - `blur = lag.interpolate({ ...p.blur, extrapolate: "clamp" })`
  - `main.opacity = blur.interpolate(p.mainOpacity)`
  - trail k's transform: `move(Animated.add(offset, lag.interpolate({ ...p.trails[k].shift, extrapolate: "clamp" })))`
  - trail k's opacity: `Animated.multiply(blur, p.trails[k].opacity)`

  Import with the `.ts` extension, or without it; RN resolves both. Update the header comment so the blur is described in px, capped at MIN's tuning. Update the CLAUDE.md bullet too.

- [ ] **Step 6: Verify**

  Run: `npm run typecheck`. Expected: no errors.

  On "iPhone 17 Pro (L)", deep-link to `cs147l-26au-pawsepages://preferences`. Expand the sheet and tap > and < on WALK TYPE. The icon slides with a faint smear and no visible second or third icon. Tap +5 / -5: MIN rolls exactly as before.

- [ ] **Step 7: Commit**

  ```bash
  git add src/lib/motionBlur.ts src/lib/motionBlur.test.ts src/components/ui/SpringSlots.tsx CLAUDE.md
  git commit -m "Preferences: cap SpringSlots motion blur in px so the carousel smears like MIN"
  ```

### Task 2: Re-render only the slot that enters

**Files:**
- Modify: `src/components/ui/SpringSlots.tsx` (`strip()` `:85-96`; the props doc on `renderSlot`)
- Modify: `src/components/preferences/WalkTypeCarousel.tsx:62-89` (`renderSlot`)
- Modify: `src/components/preferences/TimeStepper.tsx:35-39` (`renderSlot`)

**Interfaces:**
- Consumes: `SpringSlots` from Task 1 (unchanged props).
- Produces: a contract on `SpringSlots`. `renderSlot` must be referentially stable (`useCallback`). Slots re-render only when `p`, `ghost`, `extent`, `axis` or `renderSlot` change.

- [ ] **Step 1: Add a memoized `Slot` in `SpringSlots.tsx`**

  Add `const Slot = memo(function Slot({ p, ghost, extent, axis, renderSlot }: { p: number; ghost: boolean; extent: number; axis: "x" | "y"; renderSlot: Props["renderSlot"] }))`. It renders today's positioned `<View>` and calls `renderSlot(p, ghost)`. `strip()` maps `p` over the window to `<Slot key={p} … />`. Document the stability requirement on the `renderSlot` prop.

- [ ] **Step 2: Make both callers' `renderSlot` stable**

  - `WalkTypeCarousel`: `useCallback`, deps `[text, titleHeight, descriptionHeight]`.
  - `TimeStepper`: `useCallback`, deps `[text]`.

  `useText()` already returns a memoized object, so these stay stable between taps.

- [ ] **Step 3: Typecheck**

  Run: `npm run typecheck`. Expected: no errors.

- [ ] **Step 4: Confirm the re-render count**

  Temporarily add `console.log("slot", p, ghost)` in `Slot`. Tap > once.

  Expected: exactly 3 logs, one new slot per strip (main + 2 trails). Before this change it logged 15. Remove the log.

- [ ] **Step 5: Verify the motion on the simulator** (on a real device too, if one is available)

  Open the dev menu → Perf Monitor.
  - **Single taps:** tap > on WALK TYPE 10 times, about one per second. UI FPS stays at the display rate (no dip below 55), and the pan starts on the tap with no felt delay.
  - **Rapid taps:** tap > 6 times as fast as possible. The pan keeps flowing in one direction, never shows a blank card edge, and settles on the right type. The bars and the accessibility label match.
  - **Reversal:** tap >, then < within about 100 ms. It turns around smoothly with no jump. Repeat on +5 / -5.
  - **Reduce Motion:** turn on Settings → Accessibility → Motion → Reduce Motion on the simulator. Both controls snap, with no trail copies.

- [ ] **Step 6: Commit**

  ```bash
  git add src/components/ui/SpringSlots.tsx src/components/preferences/WalkTypeCarousel.tsx src/components/preferences/TimeStepper.tsx
  git commit -m "Preferences: memoize SpringSlots slots so a tap re-renders only the entering slot"
  ```

### Task 3: Even instruction spacing and a darker map

**Files:**
- Modify: `src/constants/theme.ts` (`overlay.mapScrim` `:53`; `text.mapHint` `:167-170`; add `size.hintPin`)
- Modify: `src/components/PreferencesMap.tsx:233` (inline `<EndPin size={22} />`)

**Interfaces:**
- Produces: `size.hintPin = 22` (the inline pin's height) and `text.mapHint.lineHeight = 26`.

- [ ] **Step 1: Fix the line height**

  In `text.mapHint`, add `lineHeight: 26`. That is taller than the 22 px pin, so the pin no longer stretches its line. Also, `useText()` scales the line height: Small is 23 and Large is 31, both ≥ 22.

  Add `hintPin: 22` to `size`, commented "inline end pin in the map instructions; keep ≤ text.mapHint lineHeight at Small (23)". Use `size.hintPin` in `PreferencesMap.tsx:233`.

- [ ] **Step 2: Dim the map**

  Set `mapScrim: "rgba(46,37,35,0.78)"` and change its comment to "ink 78%".

- [ ] **Step 3: Typecheck**

  Run: `npm run typecheck`. Expected: no errors.

- [ ] **Step 4: Verify spacing and dimming**

  Temporarily add `onLayout={(e) => console.log("hint", e.nativeEvent.layout.height)}` to each of the three hint `<Text>`s. Deep-link to `preferences` on "iPhone 17 Pro (L)" at its test location (`xcrun simctl location <udid> set 37.42586,-122.16478`).
  - At Medium text, all three heights are exactly 26.
  - Switch Settings → text size to Small, then Large. Each line's height is the same as the others (23 at Small, 31 at Large; at Large, wrapped lines are multiples of 31).
  - In a screenshot, the gaps between the three baselines are visually equal, and the pin sits within its line without crowding the line above.

  Remove the logs.
  - **Dimming:** the map is visibly darker than before while the instructions show.
  - **Touch:** tapping the map fades the dimming and the instructions out, and "?" brings them back.
  - **Reduce Motion:** the scrim and hints snap.

- [ ] **Step 5: Commit**

  ```bash
  git add src/constants/theme.ts src/components/PreferencesMap.tsx
  git commit -m "Preferences: even map instruction line height, dim live map to ink 78%"
  ```
