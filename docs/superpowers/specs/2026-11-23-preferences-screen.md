# Preferences Screen — Spec

**Date:** 2026-11-23 · **Branch:** `prince/preferences`

## Goal

A Preferences screen on the LEFT phone, opened from the Home Screen's PREFERENCES button. The user sets three walk preferences in a collapsible bottom sheet and saves them to Supabase so later steps can read them.

## Out of scope (later steps)

- Wiring the saved preferences into `HARDCODED_WALK` / `createWalk`. `HARDCODED_WALK` stays exactly as it is.
- The live, interactive map (pinch/zoom, dragging the start). The PINCH/ZOOM and DRAG instruction text is left out for now. When it is built, the draggable icon will **not** be the paw print shown in the design.
- Any change to the RIGHT phone (`blank`, `reflect`).

## Design

Screenshots: `docs/design/preferences/`
- `expanded.png`: sheet open (all controls)
- `collapsed-loop-on.png` / `collapsed-loop-off.png`: sheet collapsed, the two toggle states

Screenshots are at 2× a 402-wide reference phone, so divide pixel measurements by 2.

## Requirements

1. **Entry:** tapping PREFERENCES on the Home Screen (`landing`) opens the Preferences screen. It replaces the current "coming soon" popup.
2. **Background:** the same non-interactive blurred map as the Home Screen (`CoverMap`).
3. **Bottom sheet**, cream, with a chevron handle at the top:
   - Tapping the handle collapses or expands the sheet. A down-chevron collapses it; an up-chevron expands it.
   - Collapsed: only the handle and the ROUTE ENDS IN LOOP? row show.
   - Expanded: the loop row, TOTAL TIME (ESTIMATED), WALK TYPE, and BACK / SAVE.
   - Collapsing never loses the values entered so far.
4. **ROUTE ENDS IN LOOP?** A switch, green when on and brown when off (same as Settings).
5. **TOTAL TIME (ESTIMATED):** `-5` and `+5` change the minutes shown as `<n> MIN`.
   - Range is **5 to 300**, in steps of 5. `-5` is disabled at 5 and `+5` at 300.
6. **WALK TYPE carousel:** one card at a time with title, icon and a one-line description. `<` and `>` move between 4 types, and 4 bars below show the position (active bar brown, others rose). The carousel wraps around: `>` on the last card goes to the first, and `<` on the first goes to the last. Neither arrow is ever disabled.
   - Types: Reflective (lightbulb, "A calmer walk focused on unpacking past events"), plus Gentle, Steady and Brisk with placeholder copy and icons, kept in one config file.
7. **BACK:** returns to the Home Screen without saving.
8. **SAVE:** saves to Supabase, then returns to the Home Screen.
9. **Persistence:** one row per pair code in a new `preferences` table, keyed by `getSyncCode()`. Opening the screen loads that row; with no row, the defaults are loop **on**, **15** min and **Reflective**.
10. **Button style:** every action button (-5, +5, <, >, BACK, SAVE) uses the Home Screen PREFERENCES button's style: brown, white Sen-Bold label, small radius, soft shadow.
