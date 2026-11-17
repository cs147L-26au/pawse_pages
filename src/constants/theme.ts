// src/constants/theme.ts — Pawse & Pages design system, in code.
//
// ONE place for colors, fonts, sizes and text styles, matching our Figma.
// To restyle the app, change a value HERE instead of inside a screen.
//
//   import { colors, fonts, text, space, radius, size } from "../constants/theme";
//   <Text style={text.statValue}>45m</Text>
//   <View style={{ backgroundColor: colors.cream, padding: space.md }} />
//
// Please don't hard-code hex colors or font names in components. If you need
// a new one, add it here (and post in the group chat) so everyone gets it.

import type { TextStyle } from "react-native";

// ── Colors ────────────────────────────────────────────────────────────────
export const colors = {
  brown: "#423531", // buttons, pins, route line, progress track
  brownDark: "#3F3836", // dark cards / pop-ups
  ink: "#2E2523", // main text
  gray: "#5C5454", // secondary text, small captions
  rose: "#BA9A91", // accents
  green: "#DEECB6", // progress fill, reached checkpoints, start pin
  okGreen: "#6E8F2E", // success states
  cream: "#F4F0EA", // footer / page background
  paper: "#F7F6F4", // right-screen journal page
  white: "#FFFFFF",
  // Settings screen
  divider: "#D9CFC6", // settings dividers, switch "off" track
  segment: "#E6DED6", // segmented control background
  danger: "#9A4A3A", // destructive links ("Delete all reflections…")
} as const;

// ── Fonts ─────────────────────────────────────────────────────────────────
// These names are registered in src/lib/useAppFonts.ts (loaded in _layout).
export const fonts = {
  serif: "DMSerifDisplay", // headings, big numbers, pin letters
  sans: "Sen", // body text
  sansBold: "Sen-Bold", // labels, captions, buttons
} as const;

// ── Spacing (4-pt scale) ──────────────────────────────────────────────────
export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 18,
  xl: 24,
  xxl: 32,
} as const;

// ── Corner radius ─────────────────────────────────────────────────────────
export const radius = {
  sm: 8,
  md: 14,
  lg: 28, // footer top corners
  round: 999, // circles / pills
} as const;

// ── Component sizes ───────────────────────────────────────────────────────
export const size = {
  iconButton: 56, // ✕ and ? circle buttons (≥ 44 for touch)
  mapPin: 36, // A–D on the map
  startPin: 34, // paw start pin on the map
  barDot: 26, // A–D in the footer progress bar
  routeLine: 5, // brown route on the map
  walkedEdge: 10, // walked path: brown outline
  walkedFill: 6, // walked path: green inside
} as const;

// ── Text styles (match Figma text styles) ─────────────────────────────────
export const text = {
  title: { fontFamily: fonts.serif, fontSize: 30, color: colors.ink },
  body: { fontFamily: fonts.sans, fontSize: 15, color: colors.ink },
  caption: {
    fontFamily: fonts.sansBold, fontSize: 11, letterSpacing: 1.4,
    textTransform: "uppercase", color: colors.gray,
  },
  statLabel: {
    fontFamily: fonts.sansBold, fontSize: 15, letterSpacing: 0.6,
    textTransform: "uppercase", color: colors.ink,
  },
  statValue: { fontFamily: fonts.serif, fontSize: 36, color: colors.ink },
  pinLetter: { fontFamily: fonts.serif, fontSize: 18, color: colors.white },
  barLetter: { fontFamily: fonts.serif, fontSize: 13, color: colors.white },
  helpMark: { fontFamily: fonts.serif, fontSize: 28, color: colors.white },
} satisfies Record<string, TextStyle>;
