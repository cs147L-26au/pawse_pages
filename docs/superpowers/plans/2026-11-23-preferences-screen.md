# Preferences Screen Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a Preferences screen, opened from the Home Screen's PREFERENCES button, with a collapsible bottom sheet (loop toggle, time stepper, walk-type carousel, BACK/SAVE) that saves to Supabase per pair code.

**Architecture:** A new route `src/app/preferences.tsx` owns a draft `Preferences` value in `useState`. It loads the draft from Supabase on mount and upserts it on SAVE. The pure parts (the type, defaults, limits and walk-type copy) live in `src/config/`. The Supabase access lives in `src/lib/db.ts`. The UI is split into small components under `src/components/preferences/`, plus one shared `ActionButton` in `src/components/ui/` that the Home Screen's PREFERENCES button also uses. Preferences are local to the left phone: no reducer actions, no sync, and no changes to the right phone.

**Tech Stack:** Expo SDK 58, React Native 0.88, TypeScript, Expo Router, `@supabase/supabase-js`, `@expo/vector-icons` (Feather/Ionicons), `react-native-svg`.

**Spec:** `docs/superpowers/specs/2026-11-23-preferences-screen.md` (screenshots in `docs/design/preferences/`)

## Global Constraints

- Do not modify `HARDCODED_WALK`, `createWalk`, or anything in `src/config/routes.ts`.
- Do not modify the right-phone screens (`src/app/blank.tsx`, `src/app/reflect.tsx`), `src/state/walkSession.tsx`, or `src/lib/sync.ts`.
- Minutes: min **5**, max **300**, step **5**, default **15**. Loop default **true**. Walk type default **"Reflective"**.
- Walk types, in this order: `"Reflective" | "Gentle" | "Steady" | "Brisk"` (the same strings `HARDCODED_WALK` uses).
- Preferences key: `getSyncCode()` from `src/lib/pairing.ts`.
- All Supabase table access goes in `src/lib/db.ts`.
- No hex colors or font names in components: add tokens to `src/constants/theme.ts`. Components read text styles via `useText()` from `src/lib/textSize.ts`.
- Keep non-route code out of `src/app/`.
- **No test runner exists.** Each task is verified with `npm run typecheck` (expected: exits 0, no output) plus the listed manual checks in the dev client (`npm run start:dev`, iOS Simulator or a device).
- Commits end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **Double-tap SAVE.** Exactly one upsert and one navigation back. SAVE is disabled while a save is in flight (Task 4).
2. **SAVE while offline / Supabase error.** An alert says it couldn't save. The user stays on the screen with their edits intact, and SAVE becomes tappable again (Task 4).
3. **No saved row, or the load fails.** The sheet shows the defaults (on / 15 / Reflective) and stays fully usable. A load failure logs `console.warn` and does not alert (Task 4).
4. **Left phone not paired.** `getSyncCode()` returns this phone's session code, so a save works and reloads within the session but is gone after a full app reload. This is expected for now: there's no alert, just a comment at the call site (Task 4).
5. **Settings text size "large".** Labels such as TOTAL TIME (ESTIMATED) wrap instead of clipping, and the expanded sheet scrolls instead of pushing BACK/SAVE off-screen (Task 3).

---

### Task 1: Preferences model, walk-type copy, and Supabase access

**Files:**
- Create: `src/config/preferences.ts`
- Create: `src/config/walkTypes.ts`
- Modify: `src/lib/db.ts` (append a `// ---------- Preferences ----------` section after Reflections)

**Interfaces:**
- Produces (`src/config/walkTypes.ts`):
  - `export type WalkType = "Reflective" | "Gentle" | "Steady" | "Brisk"`
  - `export type WalkTypeInfo = { id: WalkType; title: string; description: string; icon: { family: "Ionicons" | "Feather"; name: string } }`
  - `export const WALK_TYPES: readonly WalkTypeInfo[]`, in the Global Constraints order
  - `export function isWalkType(value: unknown): value is WalkType`
- Produces (`src/config/preferences.ts`):
  - `export type Preferences = { endsInLoop: boolean; plannedMinutes: number; walkType: WalkType }`
  - `export const DEFAULT_PREFERENCES: Preferences`
  - `export const MINUTES = { min: 5, max: 300, step: 5 } as const`
  - `export function stepMinutes(current: number, direction: -1 | 1): number`, which clamps to `[MINUTES.min, MINUTES.max]`
- Produces (`src/lib/db.ts`):
  - `export async function getPreferences(pairCode: string): Promise<Preferences | null>`
  - `export async function savePreferences(pairCode: string, prefs: Preferences): Promise<void>`

- [ ] **Step 1: Save the table SQL to `supabase/preferences.sql`. Don't run it yet.** The team hasn't granted Supabase access yet. When access arrives, someone pastes this file into the Supabase SQL Editor and runs it, then flips the flag from Step 5.

```sql
create table public.preferences (
  pair_code       text primary key,
  ends_in_loop    boolean     not null default true,
  planned_minutes integer     not null default 15
                  check (planned_minutes between 5 and 300 and planned_minutes % 5 = 0),
  walk_type       text        not null default 'Reflective'
                  check (walk_type in ('Reflective','Gentle','Steady','Brisk')),
  updated_at      timestamptz not null default now()
);
alter table public.preferences enable row level security;
-- No auth yet: same open access as the other tables.
create policy "anon read/write preferences" on public.preferences
  for all to anon using (true) with check (true);
```

- [ ] **Step 2: Write `src/config/walkTypes.ts`.** Use this copy:
  - Reflective: Ionicons `bulb-outline`, "A calmer walk focused on unpacking past events"
  - Gentle: Feather `feather`, "An easy, unhurried walk with room to pause" *(placeholder)*
  - Steady: Feather `compass`, "A balanced pace for clearing your head" *(placeholder)*
  - Brisk: Feather `wind`, "A quicker walk to get your energy moving" *(placeholder)*

  Titles are the id in uppercase, for example `"REFLECTIVE"`. Mark the three placeholder descriptions with a `// TODO(design): placeholder copy` comment.

- [ ] **Step 3: Write `src/config/preferences.ts`** with the exports above. `stepMinutes(15, -1)` → `10`. `stepMinutes(5, -1)` → `5`. `stepMinutes(300, 1)` → `300`.

- [ ] **Step 4: Add `getPreferences` / `savePreferences` to `src/lib/db.ts`.**
  - `getPreferences` selects `.eq("pair_code", pairCode).maybeSingle()` and maps snake_case to camelCase.
  - If the row's `walk_type` fails `isWalkType`, use `DEFAULT_PREFERENCES.walkType`.
  - `savePreferences` does `.upsert({ pair_code, ends_in_loop, planned_minutes, walk_type, updated_at: new Date().toISOString() }, { onConflict: "pair_code" })`.
  - Both throw the Supabase `error`, like the existing functions do.

- [ ] **Step 5: Write `src/lib/preferences.ts`.** This is the only module screens call.
  - It exports `loadPreferences(pairCode): Promise<Preferences | null>` and `storePreferences(pairCode, prefs): Promise<void>`.
  - With `const SAVE_TO_SUPABASE = false`, they read and write an in-memory `Map<string, Preferences>`, which lasts for the app session like `pairing.ts`.
  - With the flag set to `true`, they call `getPreferences` / `savePreferences` instead.
  - Enabling the database later = run `supabase/preferences.sql`, then flip the flag.

- [ ] **Step 6: Verify.** Run `npm run typecheck` and expect exit 0.

- [ ] **Step 7: Commit.** `git add supabase/preferences.sql src/config/preferences.ts src/config/walkTypes.ts src/lib/db.ts src/lib/preferences.ts` → `git commit -m "Add preferences model and Supabase access"`

---

### Task 2: Shared ActionButton, theme tokens, and the route

**Files:**
- Modify: `src/constants/theme.ts`
- Create: `src/components/ui/ActionButton.tsx`
- Modify: `src/app/landing.tsx:110-118` (the PREFERENCES `Pressable`) and its `preferences` / `preferencesText` styles
- Create: `src/app/preferences.tsx` (a stub, completed in Tasks 3–4)

**Interfaces:**
- Produces (theme, added to the existing objects):
  - `radius.action: 3`
  - `shadow.action`: Home's PREFERENCES shadow as a token. That's black, offset `{0, 4}`, opacity `0.15`, radius `6`, Android elevation `8`. Build it inline with `Platform.select`; it doesn't fit `makeShadow`, whose opacity is fixed at 0.5.
  - `text.action`: Sen-Bold, size 20, lineHeight 24, letterSpacing 1, white.
  - `text.actionLarge`: the same at size 24, lineHeight 29.
  - `text.prefHeading`: Sen-Bold, size 20, lineHeight 24, letterSpacing 1.5, uppercase, `colors.ink`.
- Produces (`src/components/ui/ActionButton.tsx`):
  - `export default function ActionButton(props: { label?: string; icon?: ReactNode; onPress?: () => void; disabled?: boolean; size?: "regular" | "large"; accessibilityLabel?: string; style?: StyleProp<ViewStyle> }): React.JSX.Element`
  - It renders a brown background with `radius.action` and `shadow.action`.
  - The label uses `text.action`, or `text.actionLarge` when `size="large"`.
  - Pressed state is opacity 0.8, disabled is `opacity.disabled`, and it has `accessibilityRole="button"` and `accessibilityState={{ disabled }}`.
  - The caller sets width and height through `style`.

- [ ] **Step 1: Add the tokens** to `theme.ts` under their existing sections, with one-line comments in the file's style.
- [ ] **Step 2: Write `ActionButton.tsx`** with the signature above. Use the header comment style of `ui/Button.tsx`.
- [ ] **Step 3: Use it on the Home Screen.**
  - Replace the PREFERENCES `Pressable` with `<ActionButton label="PREFERENCES" size="large" onPress={() => router.push("/preferences")} style={{ width: 242, height: 69, marginBottom: 28 }} />`.
  - Delete the `// TODO(sprint 2): open preferences` comment and the now-unused `preferences` and `preferencesText` styles.
  - Leave the gear, document and GO buttons alone.
- [ ] **Step 4: Stub `src/app/preferences.tsx`.** It renders `<CoverMap />` over a `colors.cream` background, plus a temporary `<ActionButton label="BACK" onPress={() => router.back()} />` at the bottom.
- [ ] **Step 5: Verify.** Run `npm run typecheck` and expect exit 0. Then check manually:
  - On the Home Screen, the PREFERENCES button looks unchanged.
  - Tapping it opens the blurred-map screen, and BACK returns to the Home Screen.
  - The right phone is unaffected.
- [ ] **Step 6: Commit.** `git add src/constants/theme.ts src/components/ui/ActionButton.tsx src/app/landing.tsx src/app/preferences.tsx` → `git commit -m "Open Preferences from Home with shared ActionButton"`

---

### Task 3: Collapsible sheet and its controls (local state only)

**Files:**
- Create: `src/components/preferences/PreferencesSheet.tsx`
- Create: `src/components/preferences/TimeStepper.tsx`
- Create: `src/components/preferences/WalkTypeCarousel.tsx`
- Modify: `src/app/preferences.tsx`

**Interfaces:**
- Consumes: `Preferences`, `DEFAULT_PREFERENCES`, `MINUTES`, `stepMinutes` (Task 1); `WALK_TYPES`, `WalkType` (Task 1); `ActionButton`, `text.prefHeading`, `radius.action` (Task 2).
- Produces:
  - `TimeStepper({ minutes, onChange }: { minutes: number; onChange: (m: number) => void })`
  - `WalkTypeCarousel({ value, onChange }: { value: WalkType; onChange: (t: WalkType) => void })`
  - `PreferencesSheet({ value, onChange, onBack, onSave, saving, bottomInset }: { value: Preferences; onChange: (p: Preferences) => void; onBack: () => void; onSave: () => void; saving: boolean; bottomInset: number })`. It owns only the `expanded` boolean, which starts `true`.

Layout values are at 1×, taken from `docs/design/preferences/expanded.png` ÷ 2:
- Sheet: cream, top radius `radius.card`, `shadow.card`, horizontal padding 30.
- Handle: a 38×8 chevron drawn with `react-native-svg` `Polyline`, stroke `colors.brown`, width 2. It points down when expanded and up when collapsed, and is a `Pressable` with `hitSlop` 12 whose label is "Collapse preferences" or "Expand preferences".
- Loop row: `text.prefHeading` label on the left, with the same `Switch` props as `ToggleRow` in `src/app/settings.tsx` (track `okGreen`/`brown`, thumb white).
- Stepper: `-5` and `+5` ActionButtons at 51×46, around a 110×73 value box with a 2px `colors.brown` border showing `{minutes}` and `MIN` on two lines in `text.prefHeading`. The minus button is disabled at `MINUTES.min` and the plus at `MINUTES.max`. Labels are "Subtract 5 minutes" and "Add 5 minutes".
- Carousel:
  - Arrow buttons are 46×46 ActionButtons with Feather `chevron-left` / `chevron-right` (size 22, white). The arrows wrap around and are never disabled.
  - The card is 199 wide with a 2px brown border and `radius.action`. It shows the title in `text.prefHeading`, the icon at size 64 in `colors.brown`, and the description in `text.body`, centered.
  - Below it are four 30×3 bars with a gap of 10: active `colors.brown`, the rest `colors.rose`.
  - The card's accessibility label is `"${title}, ${index + 1} of 4"`.
- BACK and SAVE: ActionButtons at 86×46 and 82×46, at the row's left and right ends. SAVE is `disabled={saving}`.
- Collapsed: render the handle and the loop row only.
- Expanded: wrap everything below the loop row in a `ScrollView` so large text doesn't push BACK/SAVE off-screen. Call `LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut)` before toggling.

- [ ] **Step 1: Write `TimeStepper.tsx`** using the interface and values above.
- [ ] **Step 2: Write `WalkTypeCarousel.tsx`.** The index comes from `WALK_TYPES.findIndex(t => t.id === value)`. The arrows call `onChange(WALK_TYPES[(i ± 1 + n) % n].id)`, where `n = WALK_TYPES.length`, so they wrap around.
- [ ] **Step 3: Write `PreferencesSheet.tsx`.** It's absolutely positioned at the bottom like `WalkFooter`. Bottom padding is `space.xl + bottomInset`.
- [ ] **Step 4: Update `preferences.tsx`.**
  - Hold `const [draft, setDraft] = useState(DEFAULT_PREFERENCES)`.
  - Render `<PreferencesSheet>` with `onBack={() => router.back()}`, and `onSave={() => router.back()}` for now.
  - Remove the Task 2 stub BACK button.
- [ ] **Step 5: Verify.** Run `npm run typecheck` and expect exit 0. Then check manually against the screenshots:
  - The toggle switches green ⇄ brown.
  - `-5` from 15 gives 10, then 5, and is then disabled.
  - Tapping `+5` up to 300 disables it.
  - `>` steps REFLECTIVE → GENTLE → STEADY → BRISK, the active bar moves, `>` on BRISK wraps to REFLECTIVE, and `<` on REFLECTIVE wraps to BRISK.
  - The handle collapses the sheet to just the loop row (matching `collapsed-loop-on.png`), and expanding again keeps all the values.
  - With Settings → Text size set to large, nothing clips and the sheet body scrolls.
- [ ] **Step 6: Commit.** `git add src/components/preferences src/app/preferences.tsx` → `git commit -m "Build collapsible Preferences sheet"`

---

### Task 4: Load and save

**Files:**
- Modify: `src/app/preferences.tsx`

**Interfaces:**
- Consumes: `getPreferences`, `savePreferences` (Task 1); `getSyncCode` from `src/lib/pairing.ts`; `PreferencesSheet` (Task 3).

- [ ] **Step 1: Load on mount.**
  - Read `const pairCode = getSyncCode()` once, using `useState(getSyncCode)`.
  - Add a comment there: an unpaired left phone uses its session code, so its preferences only last until a full reload.
  - In a `useEffect`, call `loadPreferences(pairCode)`. On a result, `setDraft(row)`. On `null` or an error, keep the defaults; on an error, also `console.warn("[preferences] load failed", e)`.
  - Track `loaded` and guard with a cancelled flag, as `CoverMap` does.
  - Until `loaded`, render a centered `ActivityIndicator` (color `colors.brown`) in place of the sheet, so a late load can't overwrite the user's edits.
- [ ] **Step 2: Save.**
  - `onSave` returns early if `saving`. Otherwise it sets `saving` to true and awaits `storePreferences(pairCode, draft)`.
  - On success, call `router.back()`.
  - On failure, `console.warn` and `Alert.alert("Couldn't save your preferences", "Check your internet connection and try again.")`, staying on the screen.
  - Set `saving` back to false in `finally`.
  - `onBack` stays `router.back()`, which discards the draft.
- [ ] **Step 3: Verify.** Run `npm run typecheck` and expect exit 0. Then check manually:
  1. Pair the phones, open Preferences, change all three values, then SAVE. You should land on the Home Screen, Reopening Preferences should show those values. Once the database is enabled, the Supabase Table Editor should also show one row for the pair code.
  2. Reopen Preferences. It should show the saved values.
  3. Change the values, then press BACK and reopen. It should still show the saved values, not the discarded edits.
  4. *(Database enabled only.)* Turn on airplane mode, then press SAVE. You should see the alert, stay on the screen with your edits, and be able to tap SAVE again.
  5. Double-tap SAVE quickly. There should be one navigation back.
  6. Use a fresh pair code with no row. The defaults (on / 15 / Reflective) should show.
- [ ] **Step 4: Commit.** `git add src/app/preferences.tsx` → `git commit -m "Load and save preferences per pair code"`
