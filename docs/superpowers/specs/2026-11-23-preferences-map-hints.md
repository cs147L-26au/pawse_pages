# Preferences: map instructions, dimming and sheet footer

Follows `2026-11-23-preferences-live-map.md`. LEFT phone, `src/app/preferences.tsx`.

## Requirements

1. **Instructions move up** so the fully expanded sheet never covers them. They sit just below the status bar.
2. **Darker dimming** under the instructions, so the white text reads better.
3. **Map touch hides the instructions.** Any touch on the live map (a tap, long press, pan, pinch, or dragging the end pin) hides the instructions and removes the dimming entirely. A "?" button then appears in the top right.
4. **"?" restores them.** Pressing "?" hides the "?" button, dims the map again and shows the instructions. The next map touch hides them again.
5. **Camera stays put.** Hiding or showing the instructions does not re-fit the camera. The fit always leaves room for the instructions.
6. **BACK and SAVE show when minimized,** in a row below the LOOP ROUTE? toggle. When the sheet is expanded they stay at the bottom, below WALK TYPE.
7. **Rename** the toggle "ROUTE ENDS IN LOOP?" to "LOOP ROUTE?" (the label and accessibility label).
8. **New instruction copy,** exactly three lines (each may still wrap at large text sizes):
   ```
   PINCH/ZOOM TO MOVE AROUND
   TOGGLE OFF "LOOP ROUTE?" TO
   DRAG AND MOVE [lime end pin] TO CHANGE END LOCATION
   ```
   The location-denied message (`TURN ON LOCATION TO CHOOSE AN END POINT`) is unchanged.

## Decisions

- With location denied there is no live map, so nothing can hide the message and no "?" appears.
- The hidden or shown state resets each time the screen opens (instructions shown).
- The motion rules in `CLAUDE.md` apply: springs, Reduced Motion snaps.
