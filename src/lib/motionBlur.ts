// Motion-blur geometry for SpringSlots, in pixels and capped at the tuning of
// the MIN number (the largest extent it was tuned for), so a wide strip such as
// the carousel smears as tightly as MIN instead of showing ghost copies.
// Pure (no React Native imports) so it can be unit tested.

export const BLUR_REFERENCE_PX = 32;
export const TRAIL_SPACING = 0.07; // each trail copy lags this share of the lag, capped at the reference

export type Range = { inputRange: number[]; outputRange: number[] };
export type BlurProfile = {
  /** lag (px) → 0..1 blur strength */
  blur: Range;
  /** blur → main strip opacity */
  mainOpacity: Range;
  /** per trail copy: lag (px) → extra offset (px), and its peak opacity */
  trails: { shift: Range; opacity: number }[];
};

export function blurProfile(extent: number, trail: number): BlurProfile {
  const px = Math.min(Math.max(extent, 1), BLUR_REFERENCE_PX);
  return {
    blur: { inputRange: [-px, -px * 0.1, 0, px * 0.1, px], outputRange: [1, 1, 0, 1, 1] },
    mainOpacity: { inputRange: [0, 1], outputRange: [1, 0.8] },
    trails: Array.from({ length: trail }, (_, k) => {
      const i = k + 1;
      const max = TRAIL_SPACING * BLUR_REFERENCE_PX * i;
      return {
        shift: { inputRange: [-BLUR_REFERENCE_PX, BLUR_REFERENCE_PX], outputRange: [-max, max] },
        opacity: 0.3 / i,
      };
    }),
  };
}
