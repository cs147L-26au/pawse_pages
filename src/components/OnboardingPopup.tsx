// src/components/OnboardingPopup.tsx — "How Pawse & Pages works", a full-screen
// intro on the cover the first time it opens each launch (peer feedback:
// people weren't sure why there are two screens or how a walk works).
//
// Built from the design system: paper page, paw badge, tracked overline,
// DM Serif heading, Source Serif body, lime callout, dark NEXT button and an
// underlined Skip. Each step has a small drawing made of the app's own parts
// (the booklet's two pages, two letters with seals, the closed book).

import { useState, type ReactNode } from "react";
import { ImageBackground, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Path } from "react-native-svg";

import { colors, fonts, radius, shadow, space } from "../constants/theme";
import { useText } from "../lib/textSize";
import Button from "./ui/Button";
import { Paw } from "./ui/Letters";

const PAPER = require("../../assets/images/paper.jpg");

const STEPS: { title: string; body: string; note: string; art: () => ReactNode }[] = [
  {
    title: "A booklet for your walk",
    body: "Pawse & Pages opens like a book. The left page guides your walk on the map. The right page is where you reflect.",
    note: "In this prototype, each page is its own phone.",
    art: () => <BookletArt />,
  },
  {
    title: "Pause at checkpoints",
    body: "At each checkpoint, two letters arrive. Pick one to read a nature fact and a reflection prompt.",
    note: "Reflect on the right page by drawing or speaking.",
    art: () => <LettersArt />,
  },
  {
    title: "Close the book and walk",
    body: "Your walk keeps going with the book closed. Spoken directions guide you, and it buzzes when you reach a checkpoint.",
    note: "At the end, see your time outside and your pages.",
    art: () => <ClosedBookArt />,
  },
];

// Once per app launch (no saved storage yet), so it doesn't reappear after every walk.
let seenThisLaunch = false;

export default function OnboardingPopup() {
  const text = useText();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState(seenThisLaunch ? -1 : 0);
  if (step < 0) return null;

  const close = () => {
    seenThisLaunch = true;
    setStep(-1);
  };
  const s = STEPS[step];
  const last = step === STEPS.length - 1;

  return (
    <ImageBackground source={PAPER} resizeMode="cover" accessibilityViewIsModal
      style={[styles.screen, { paddingTop: insets.top + space.xl, paddingBottom: insets.bottom + space.xl }]}>
      <View style={styles.top}>
        <View style={styles.badge}><Paw size={26} /></View>
        <Text style={[text.overline, styles.center]}>HOW IT WORKS · {step + 1} OF {STEPS.length}</Text>
      </View>

      <View style={styles.art} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {s.art()}
      </View>

      <View style={styles.words}>
        <Text style={[text.title, styles.center]} accessibilityRole="header">{s.title}</Text>
        <Text style={[text.body, styles.center, { color: colors.gray }]}>{s.body}</Text>
        <View style={styles.note}>
          <Text style={[text.body, styles.center]}>{s.note}</Text>
        </View>
      </View>

      <View style={styles.bottom}>
        {/* Progress: the walk footer's segments, lime for steps seen */}
        <View style={styles.progress} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {STEPS.map((_, i) => (
            <View key={i} style={[styles.segment, { backgroundColor: i <= step ? colors.green : colors.brown }]} />
          ))}
        </View>
        <Button label={last ? "Start" : "Next"} variant="dark" fullWidth
          onPress={() => (last ? close() : setStep(step + 1))} />
        <Text style={[text.link, styles.center, { color: colors.brown, opacity: last ? 0 : 1 }]}
          accessibilityRole="button" accessibilityElementsHidden={last} onPress={last ? undefined : close}>
          Skip
        </Text>
      </View>
    </ImageBackground>
  );
}

// ── Drawings ──────────────────────────────────────────────────────────────

/** The open booklet: map page (route + pins) on the left, ruled reflection page on the right. */
function BookletArt() {
  return (
    <View style={[styles.book, shadow.card]}>
      <View style={[styles.page, { backgroundColor: colors.creek }]}>
        <Svg width="100%" height="100%" viewBox="0 0 100 130">
          <Path d="M0 40 L100 52 M30 0 L38 130 M0 96 L100 86" stroke={colors.white} strokeWidth={6} fill="none" />
          <Path d="M72 16 C66 40 52 50 54 70 S40 96 36 116" stroke={colors.route} strokeWidth={3.5} fill="none" strokeLinecap="round" />
          <Circle cx={63} cy={44} r={6} fill={colors.brown} />
          <Circle cx={51} cy={78} r={6} fill={colors.brown} />
          <Circle cx={36} cy={116} r={6} fill={colors.brown} />
          <Circle cx={72} cy={16} r={7} fill={colors.green} stroke={colors.ink} strokeWidth={1.5} />
        </Svg>
      </View>
      <View style={styles.spine} />
      <View style={[styles.page, { backgroundColor: colors.cream, padding: 12, gap: 12, justifyContent: "center" }]}>
        {[0.9, 0.7, 0.85, 0.5].map((w, i) => (
          <View key={i} style={{ height: 2, width: `${w * 100}%`, backgroundColor: colors.border }} />
        ))}
        <Svg width="70%" height={30} viewBox="0 0 70 30">
          <Path d="M4 22 Q18 2 30 18 T62 10" stroke={colors.brown} strokeWidth={2} fill="none" strokeLinecap="round" />
        </Svg>
      </View>
    </View>
  );
}

/** Two letter cards with red seals, like the checkpoint letter chooser. */
function LettersArt() {
  return (
    <View style={{ flexDirection: "row", gap: space.md }}>
      {[-5, 5].map((tilt, i) => (
        <View key={i} style={[styles.letter, shadow.card, { transform: [{ rotate: `${tilt}deg` }] }]}>
          <View style={styles.flap} />
          <View style={styles.seal}><Text style={styles.sealText}>A</Text></View>
        </View>
      ))}
    </View>
  );
}

/** The closed book with the paw on its cover and a little buzz. */
function ClosedBookArt() {
  return (
    <View style={{ width: 220, height: 170, alignItems: "center", justifyContent: "center" }}>
      <View style={[styles.closed, shadow.popup]}>
        <View style={styles.coverBadge}><Paw size={34} /></View>
      </View>
      <Svg width={220} height={170} viewBox="0 0 220 170" style={StyleSheet.absoluteFill}>
        <Path d="M22 60 Q12 85 22 110 M10 50 Q-2 85 10 120" stroke={colors.brown} strokeWidth={3} fill="none" strokeLinecap="round" />
        <Path d="M198 60 Q208 85 198 110 M210 50 Q222 85 210 120" stroke={colors.brown} strokeWidth={3} fill="none" strokeLinecap="round" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    position: "absolute", top: 0, right: 0, bottom: 0, left: 0,
    paddingHorizontal: space.xl, justifyContent: "space-between", backgroundColor: colors.cream,
  },
  center: { textAlign: "center" },
  top: { alignItems: "center", gap: space.md },
  badge: {
    width: 56, height: 56, borderRadius: 28, backgroundColor: colors.green,
    alignItems: "center", justifyContent: "center",
  },
  art: { height: 190, alignItems: "center", justifyContent: "center" },
  words: { gap: space.md },
  note: { backgroundColor: colors.tint, paddingVertical: space.md, paddingHorizontal: space.lg },
  bottom: { gap: space.lg },
  progress: { flexDirection: "row", gap: 6, alignSelf: "center" },
  segment: { width: 36, height: 5, borderRadius: 3 },
  // booklet
  book: {
    flexDirection: "row", width: 230, height: 170, padding: 8, gap: 0,
    backgroundColor: colors.brown, borderRadius: radius.home,
  },
  page: { flex: 1, borderRadius: radius.letter, overflow: "hidden" },
  spine: { width: 6 },
  // letters
  letter: {
    width: 120, height: 84, backgroundColor: colors.white, borderRadius: radius.letter,
    alignItems: "center", justifyContent: "center", overflow: "visible",
  },
  flap: {
    position: "absolute", top: 0, left: 10, right: 10, height: 40,
    borderBottomWidth: 2, borderLeftWidth: 2, borderRightWidth: 2, borderColor: colors.borderSoft,
    borderBottomLeftRadius: 60, borderBottomRightRadius: 60,
  },
  seal: {
    width: 32, height: 32, borderRadius: 16, backgroundColor: colors.sealRed,
    alignItems: "center", justifyContent: "center", marginTop: 8,
  },
  sealText: { fontFamily: fonts.serif, fontSize: 16, color: colors.white },
  // closed book
  closed: {
    width: 130, height: 170, backgroundColor: colors.brown, borderRadius: radius.home,
    alignItems: "center", justifyContent: "center",
  },
  coverBadge: {
    width: 64, height: 64, borderRadius: 32, backgroundColor: colors.green,
    alignItems: "center", justifyContent: "center",
  },
});
