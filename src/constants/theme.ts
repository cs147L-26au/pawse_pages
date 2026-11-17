// src/constants/theme.ts — Pawse & Pages design system, in code.
//
// Source of truth: Jia's design system board (Components) + the Task 1 flow.
// ONE place for colors, fonts, sizes and text styles. To restyle the app,
// change a value HERE instead of inside a screen.
//
//   import { colors, fonts, text, space, radius, size } from "../constants/theme";
//
// Please don't hard-code hex colors or font names in components. If you need
// a new one, add it here (and post in the group chat) so everyone gets it.

import type { TextStyle } from "react-native";

// ── Colors (exact values from the design system export) ───────────────────
export const colors = {
  ink: "#2E2523", // main text
  brown: "#423531", // dark buttons, pop-up panels, pins, route line
  brownDark: "#3F3836", // collected tag, prompt pin, map overlays
  night: "#1F1816", // deepest shade (scrims)
  gray: "#5C5454", // secondary text, captions
  muted: "#8F8381", // saved-entry cards, quiet labels
  border: "#C9C0B8", // hairlines, dividers
  sand: "#E6DED6", // "Space" envelope, quiet surfaces
  rose: "#BA9A91", // Undo button
  sealRed: "#9A4A3A", // "Space" envelope seal
  record: "#C2503D", // recording: waveform + stop square
  green: "#DEECB6", // progress fill, reached pins, start pin
  tint: "#E3E8C9", // tint note inside pop-ups ("What does this remind you of?")
  creek: "#E0E7D7", // summary map water / walk-summary surface
  okGreen: "#6E8F2E", // success (SAVED), toggle on, "Connection" seal
  cream: "#F4F0EA", // pages, pop-up inner cards
  white: "#FEFEFE",
} as const;

// ── Fonts (registered in src/lib/useAppFonts.ts) ──────────────────────────
export const fonts = {
  serif: "DMSerifDisplay", // headings, big numbers, pin letters
  body: "SourceSerif4", // letter text, reflections, long copy
  bodyItalic: "SourceSerif4-Italic", // reflection excerpts
  bodySemi: "SourceSerif4-SemiBold", // bold inside body copy
  sans: "Sen", // small UI text
  sansBold: "Sen-Bold", // labels, captions, buttons
} as const;

// ── Spacing (4-pt scale) ──────────────────────────────────────────────────
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

// ── Corner radius ─────────────────────────────────────────────────────────
export const radius = {
  none: 0, // pop-up panels
  control: 2, // buttons, choice cards, letter cards, tags (design system rule)
  lg: 28, // footer top corners
  round: 999, // circles / pills
} as const;

// ── Component sizes ───────────────────────────────────────────────────────
export const size = {
  iconButton: 56, // ✕ and ? circle buttons
  helpOutline: 28, // small outlined ? on the right page
  mapPin: 35, // A–D on the map
  startPin: 14, // start dot on the map
  barDot: 22, // A–D in the footer progress bar
  routeLine: 5, // planned route
  walkedEdge: 10, // walked path: brown outline
  walkedFill: 6, // walked path: green inside
  footerHeight: 146, // design system reference panel
} as const;

// ── Text styles ───────────────────────────────────────────────────────────
export const text = {
  // Headings (DM Serif Display)
  display: { fontFamily: fonts.serif, fontSize: 30, color: colors.ink },
  title: { fontFamily: fonts.serif, fontSize: 24, color: colors.ink },
  popupTitle: { fontFamily: fonts.serif, fontSize: 24, lineHeight: 28, color: colors.white, textAlign: "center" },
  cardTitle: { fontFamily: fonts.serif, fontSize: 18, color: colors.ink },
  prompt: { fontFamily: fonts.serif, fontSize: 17, color: colors.white },
  // Body (Source Serif)
  body: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.ink },
  bodySmall: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.gray },
  excerpt: { fontFamily: fonts.bodyItalic, fontSize: 15, lineHeight: 26, color: colors.ink },
  // UI (Sen)
  overline: {
    fontFamily: fonts.sansBold, fontSize: 9, letterSpacing: 1.4,
    textTransform: "uppercase", color: colors.gray,
  },
  caption: { fontFamily: fonts.sans, fontSize: 11, color: colors.gray },
  button: { fontFamily: fonts.sansBold, fontSize: 13, letterSpacing: 1.2, textTransform: "uppercase" },
  buttonCompact: { fontFamily: fonts.sansBold, fontSize: 11, letterSpacing: 1.1, textTransform: "uppercase" },
  link: { fontFamily: fonts.body, fontSize: 13, textDecorationLine: "underline" },
  // Walk footer
  statLabel: { fontFamily: fonts.sansBold, fontSize: 11, letterSpacing: 0.8, textTransform: "uppercase", color: colors.ink },
  statValue: { fontFamily: fonts.serif, fontSize: 26, color: colors.ink },
  pinLetter: { fontFamily: fonts.serif, fontSize: 16, color: colors.white },
  barLetter: { fontFamily: fonts.serif, fontSize: 11, color: colors.white },
  helpMark: { fontFamily: fonts.serif, fontSize: 26, color: colors.white },
} satisfies Record<string, TextStyle>;
