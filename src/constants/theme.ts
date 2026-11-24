// src/constants/theme.ts — Pawse & Pages design system, in code.
//
// Source of truth: Jia's FINAL handoff (Design Tokens.json + React Native
// Handoff.md, "821frame"). Sizes are for a 402 × 874 reference phone.
// ONE place for colors, fonts, sizes, shadows and text styles. To restyle the
// app, change a value HERE instead of inside a screen.
//
//   import { colors, fonts, text, space, radius, size, shadow } from "../constants/theme";
//
// Please don't hard-code hex colors or font names in components. If you need
// a new one, add it here (and post in the group chat) so everyone gets it.

import { Platform, type TextStyle, type ViewStyle } from "react-native";

// ── Colors (Design Tokens.json) ───────────────────────────────────────────
// Names on the left are what the code uses; token names are in the comments.
export const colors = {
  // Brand and text
  brown: "#423531", // brand: buttons, popups, tracks, outlines
  ink: "#2E2523", // primary text and icons
  gray: "#5C5454", // secondary: supporting text, timestamps
  muted: "#8F8381", // empty-page copy, muted waveform
  white: "#FFFFFF", // cards, button surfaces, on-dark text
  sealRed: "#9A4A3A", // danger: destructive link, Space seal
  night: "#1F1816", // deep brown: Walk Summary emphasis
  brownDark: "#3F3836", // alternate brown
  // Surfaces
  cream: "#F4F0EA", // page: settings, footers, sheets, reading panels
  sand: "#E6DED6", // sunken: segmented tracks, Space envelope
  green: "#DEECB6", // lime accent: progress, prompt strips, done pins
  tint: "#E3E8C9", // sage: paw-related surfaces, soft highlights
  creek: "#E0E7D7", // cool sage: Connection envelope
  // Controls
  okGreen: "#6E8F2E", // switch on, seals, saved ticks
  rose: "#BA9A91", // Undo, inactive carousel marks
  record: "#C2503D", // recording stop + waveform accents
  route: "#2E3124", // Customize map path and pin strokes
  // Borders
  border: "#C9C0B8", // neutral borders and rules
  borderSoft: "#D9D3CC", // soft card and entry outlines
  borderWarm: "#D9CFC6", // Settings section rules
  clay: "#68544F", // Past Pages editor outline
  // Overlays (use with the opacities below)
  walkScrim: "#1E1A19",
  black: "#000000",
} as const;

/** A "#RRGGBB" colour at opacity a, as "rgba(r,g,b,a)". */
export function alpha(hex: string, a: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
}

export const overlay = {
  walkScrim: "rgba(30,26,25,0.45)", // Task 1 pop-ups over the map
  tutorialScrim: "rgba(0,0,0,0.7)", // Customize tutorial
  whiteVeil: "rgba(255,255,255,0.65)",
  pawRing: "rgba(222,236,182,0.7)",
  mapScrim: alpha(colors.ink, 0.78), // dims the Preferences map under the route and markers
  snapDot: alpha(colors.brown, 0.7), // allowed end points while dragging the end pin (shown on the undimmed map)
} as const;

export const opacity = { disabled: 0.4, dimmed: 0.5 } as const;

// ── Fonts (registered in src/lib/useAppFonts.ts) ──────────────────────────
export const fonts = {
  serif: "DMSerifDisplay", // display headings, big numbers, pin letters
  body: "SourceSerif4", // reading copy, letters, transcripts
  bodyItalic: "SourceSerif4-Italic", // drawn reflections, excerpts
  bodySemi: "SourceSerif4-SemiBold",
  sans: "Sen", // helper text
  sansBold: "Sen-Bold", // labels, section labels, buttons
} as const;

// ── Spacing (4-pt scale) ──────────────────────────────────────────────────
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

// ── Corner radius ─────────────────────────────────────────────────────────
export const radius = {
  none: 0,
  control: 2, // compact actions, Past Pages filter triggers, saved entry cards
  action: 3, // Home PREFERENCES button and Preferences actions (-5, <, BACK, ...)
  letter: 6, // letter cards
  card: 8, // Draw/Speak choice cards
  home: 10, // Go card, document button
  popup: 12, // pop-up shells
  switch: 15, // switch track
  lg: 30, // walk footer top corners
  round: 999, // circles / pills
} as const;

// ── Component sizes (402 × 874 reference) ─────────────────────────────────
export const size = {
  iconButton: 56, // ✕ / ? circles during the walk
  iconButtonLarge: 63, // ✕ at walk start, Home gear/document
  helpOutline: 28, // small outlined ? on the right page
  mapPin: 35, // A–D on the map
  pawPin: 38, // you-are-here paw marker
  startPin: 14, // start dot on the map
  barDot: 20, // markers in the footer track
  barSegment: 5, // footer track segment height
  routeLine: 5, // planned route
  walkedEdge: 11, // walked path: dark outline
  walkedFill: 6, // walked path: pale center
  footerHeight: 173, // walk footer reference panel
  switchW: 52, switchH: 30, switchThumb: 24,
  collectedTag: 48, // collected tag height
  minFitHeight: 120, // least map height left for the fitted route on Preferences
  endPinW: 30, endPinH: 40, // Preferences map end pin (lime teardrop)
  hintPin: 22, // inline end pin in the map instructions (shrinks to fit the line at Small text)
  snapDot: 8, // allowed end-point dots while dragging the end pin
} as const;

// ── Motion (springs built in src/lib/motion.ts) ─────────────────────────
// SwiftUI-style springs: `response` = seconds per oscillation; critically
// damped (no bounce) unless a fast flick earns a subtle one.
export const motion = {
  response: 0.35, // brisk UI transitions (settle well under ~400 ms)
  flickBounce: 0.82, // damping fraction after a fast flick (subtle overshoot)
  flickVelocity: 1200, // px/s: faster than this counts as a flick
} as const;

// ── Shadows (black 50%; offset/blur 1/5, 1/10, 4/30) ──────────────────────
const makeShadow = (y: number, blur: number, elevation: number): ViewStyle =>
  Platform.select<ViewStyle>({
    ios: { shadowColor: colors.black, shadowOpacity: 0.5, shadowOffset: { width: 0, height: y }, shadowRadius: blur / 2 },
    default: { elevation },
  }) ?? {};
export const shadow = {
  control: makeShadow(1, 5, 2),
  card: makeShadow(1, 10, 4),
  popup: makeShadow(4, 30, 12),
  // Home PREFERENCES button and Preferences actions: softer than `control`
  action: Platform.select<ViewStyle>({
    ios: { shadowColor: colors.black, shadowOpacity: 0.15, shadowOffset: { width: 0, height: 4 }, shadowRadius: 6 },
    default: { elevation: 8 },
  }) ?? {},
} as const;

// ── Text styles (Handoff.md typography table) ─────────────────────────────
export const text = {
  // Display (DM Serif Display)
  screen: { fontFamily: fonts.serif, fontSize: 36, lineHeight: 44, color: colors.ink }, // Settings heading
  display: { fontFamily: fonts.serif, fontSize: 30, lineHeight: 33, color: colors.ink }, // list headings
  title: { fontFamily: fonts.serif, fontSize: 30, lineHeight: 33, color: colors.ink }, // page headings
  popupTitle: { fontFamily: fonts.serif, fontSize: 26, lineHeight: 30, color: colors.white, textAlign: "center" },
  letterTitle: { fontFamily: fonts.serif, fontSize: 26, lineHeight: 30, color: colors.ink },
  cardTitle: { fontFamily: fonts.serif, fontSize: 20, lineHeight: 24, color: colors.ink },
  prompt: { fontFamily: fonts.serif, fontSize: 20, lineHeight: 24, color: colors.white },
  // Reading copy (Source Serif 4)
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24, color: colors.ink },
  bodySmall: { fontFamily: fonts.body, fontSize: 16, lineHeight: 22, color: colors.gray },
  excerpt: { fontFamily: fonts.bodyItalic, fontSize: 17, lineHeight: 24, color: colors.ink }, // drawn reflections
  // UI (Sen)
  overline: { // section labels: ENTRY 1, REFLECT · CHECKPOINT A, YOUR PROMPT
    fontFamily: fonts.sansBold, fontSize: 12, lineHeight: 14, letterSpacing: 1.2,
    textTransform: "uppercase", color: colors.ink,
  },
  caption: { fontFamily: fonts.sans, fontSize: 13, lineHeight: 18, color: colors.gray }, // helper
  label: { fontFamily: fonts.sansBold, fontSize: 16, lineHeight: 21, color: colors.ink }, // settings row
  button: { fontFamily: fonts.sansBold, fontSize: 13, lineHeight: 16, letterSpacing: 1.2, textTransform: "uppercase" },
  buttonCompact: { fontFamily: fonts.sansBold, fontSize: 13, lineHeight: 16, letterSpacing: 1.2, textTransform: "uppercase" },
  link: { fontFamily: fonts.sans, fontSize: 13, lineHeight: 16, textDecorationLine: "underline" },
  // Action buttons (ActionButton): PREFERENCES on Home is `actionLarge`.
  // No lineHeight, so labels stay centered exactly as the Home button had them.
  action: { fontFamily: fonts.sansBold, fontSize: 20, letterSpacing: 1, color: colors.white },
  actionLarge: { fontFamily: fonts.sansBold, fontSize: 24, letterSpacing: 1, color: colors.white },
  // Preferences sheet headings: LOOP ROUTE?, TOTAL TIME, WALK TYPE, 15 MIN
  prefHeading: {
    fontFamily: fonts.sansBold, fontSize: 20, lineHeight: 24, letterSpacing: 1.5,
    textTransform: "uppercase", color: colors.ink,
  },
  // Preferences map instructions (PINCH/ZOOM TO MOVE AROUND, ...)
  mapHint: {
    fontFamily: fonts.sansBold, fontSize: 20, lineHeight: 26, letterSpacing: 1,
    textTransform: "uppercase", textAlign: "center", color: colors.white,
  },
  cardDescription: { fontFamily: fonts.body, fontSize: 14, lineHeight: 19, color: colors.ink }, // walk type card
  // Walk footer
  footerCaption: {
    fontFamily: fonts.sansBold, fontSize: 12, lineHeight: 14, letterSpacing: 1.2,
    textTransform: "uppercase", color: colors.gray,
  },
  statLabel: { fontFamily: fonts.sansBold, fontSize: 15, lineHeight: 18, textTransform: "uppercase", color: colors.gray },
  statValue: { fontFamily: fonts.serif, fontSize: 30, lineHeight: 33, color: colors.ink },
  pinLetter: { fontFamily: fonts.serif, fontSize: 18, color: colors.white },
  barLetter: { fontFamily: fonts.sans, fontSize: 11, color: colors.white },
  helpMark: { fontFamily: fonts.serif, fontSize: 26, color: colors.white },
} satisfies Record<string, TextStyle>;
