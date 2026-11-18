// src/lib/fontMetrics.ts — small helpers for optically aligning our fonts.

// DM Serif Display (fonts.serif) sits capitals 2.05% of the font size below
// the line box's center (ascent 1036, descent 335 per 1000 units). Apply as
// translateY to visually center all-caps text (e.g. "GO", "A", "?") in a box.
export const displayCapsOffset = (fontSize: number) => -0.0205 * fontSize;
