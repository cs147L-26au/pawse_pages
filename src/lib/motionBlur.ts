// Motion-blur tuning for SpringSlots, in pixels. The lag (remaining distance)
// is clamped to BLUR_CAP_PX before it drives anything, so a wide strip such as
// the carousel smears as tightly as the MIN number instead of showing ghost
// copies. 32 px sits just above one prefHeading line at Large text (29 px).
// The TOTAL TIME box now rolls two lines (number over unit, so MIN → HR can
// roll at 60), 48-58 px, so it is capped too and blurs like the carousel.
// Pure (no React Native imports) so it can be unit tested.

export const BLUR_CAP_PX = 32;
/** Each trail copy lags this share of the (capped) lag, times its index. */
export const TRAIL_SPACING = 0.07;
/** Main strip opacity at full blur. */
export const MAIN_BLUR_OPACITY = 0.8;

/** |lag| (px) at which blur reaches full strength: 10% of the slot, capped. */
export function blurRamp(extent: number): number {
  return Math.min(extent, BLUR_CAP_PX) * 0.1;
}

/** Peak opacity of trail copy i (1-based): fainter the further it trails. */
export function trailOpacity(i: number): number {
  return 0.3 / i;
}
