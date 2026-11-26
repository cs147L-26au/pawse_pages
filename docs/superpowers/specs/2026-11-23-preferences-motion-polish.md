# Preferences: carousel motion, instruction spacing, darker map

Follows `2026-11-23-preferences-map-hints.md`. LEFT phone, `src/app/preferences.tsx`.

## Requirements

1. **The WALK TYPE carousel pans as smoothly as the TOTAL TIME number.** Today the MIN number's roll feels smooth, and the carousel's pan feels sluggish and as if frames drop. The carousel should use the same motion and blur as the MIN roll.
2. **Fluid motion rules** (from the request, on top of `CLAUDE.md` Motion):
   - Physics springs, critically damped; no fixed-duration easing.
   - Interruptible: a tap mid-flight keeps the current velocity.
   - Animate only transform and opacity.
   - Reduced Motion snaps, with no blur.
   - Verify reversals, rapid taps and frame smoothness.
3. **Tests come first.** Write the motion tests before the implementation, and see them fail.
4. **Even instruction line spacing.** The three white map instructions must have the same vertical spacing. Today the inline end pin in line 3 is taller than the text, so that line is taller.
5. **Darker live map.** Raise the instruction dimming from ink 65% to **ink 78%**. The route line stays as it is (ink, no outline). The user accepted that the route has lower contrast while the instructions show.

## Diagnosis (why the carousel feels clunky)

`SpringSlots` scales its blur with `extent`, the size of one step:
- Each trail copy lags `0.07 × remaining distance`.
- Blur is at full strength until the strip is within `0.1 × extent` of its target.

For MIN (`extent` 24 px), the copies sit 1.7 px and 3.4 px behind. That is too close to see as separate copies, so it reads as a smear. For the carousel (`extent` 195 px), the copies sit 13.7 px and 27.3 px behind the icon. They read as two separate ghost icons trailing the real one, which looks like a stutter or dropped frames.

There is a second cost on every tap. The carousel re-renders all 15 slots (3 strips × 5 slots). That includes the 10 title and description texts with `adjustsFontSizeToFit` in the main strip. This happens before the spring starts.

## Decisions

- Blur geometry is set in pixels, capped at MIN's tuning at its largest text size (32 px reference). MIN behaves exactly as it does today at every text size, as long as the remaining distance is at most 32 px.
- The route line keeps its colour and gets no outline (user decision, 2026-11-23).
