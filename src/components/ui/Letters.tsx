// src/components/ui/Letters.tsx — envelope, letter card, collected tag, prompt pin.
// Tapping a letter opens its envelope: the wax seal pops off, the flap folds
// up and back, and the letter slides out; then the letter opens.

import { useEffect, useRef, useState } from "react";
import { Animated, Image, Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Path, Rect } from "react-native-svg";

import { colors, radius, size, space, text as baseText } from "../../constants/theme";
import * as haptics from "../../lib/haptics";
import { unitSpring, useReducedMotion } from "../../lib/motion";
import { useText } from "../../lib/textSize";
import type { Letter, LetterKind } from "../../config/letters";
import { Stamp } from "./Motion";

// Connection = cool sage envelope + green leaf seal; Space = sunken envelope + red seal.
const ENVELOPE = {
  connection: { paper: colors.creek, seal: colors.okGreen },
  space: { paper: colors.sand, seal: colors.sealRed },
} as const;

function SealMark({ kind, cx, cy, s = 1 }: { kind: LetterKind; cx: number; cy: number; s?: number }) {
  return kind === "connection"
    ? <Path d={`M${cx - 3 * s} ${cy + 3 * s} C${cx - 3 * s} ${cy - 2 * s} ${cx} ${cy - 4 * s} ${cx + 3.5 * s} ${cy - 3.5 * s} C${cx + 4 * s} ${cy} ${cx + 1.5 * s} ${cy + 3 * s} ${cx - 3 * s} ${cy + 3 * s} Z M${cx - 3 * s} ${cy + 3 * s} L${cx + 1 * s} ${cy - 1 * s}`}
        fill="none" stroke={colors.white} strokeWidth={1.3} strokeLinecap="round" />
    : <Path d={`M${cx} ${cy - 3.5 * s} a${1.8 * s} ${1.8 * s} 0 1 1 0 ${3.6 * s} M${cx} ${cy + 0.1 * s} L${cx} ${cy + 3.5 * s}`}
        fill="none" stroke={colors.white} strokeWidth={1.4} strokeLinecap="round" />;
}

const CLOSED = new Animated.Value(0);

/**
 * Envelope with a wax seal (60 × 40 drawing). `open` runs 0 → 1:
 *   0.00–0.22 the seal pops off · 0.18–0.45 the front flap folds up
 *   0.45–0.70 it reappears open, behind · 0.55–1.00 the letter slides out
 */
export function Envelope({ kind, width = 62, open = CLOSED }: { kind: LetterKind; width?: number; open?: Animated.Value }) {
  const c = ENVELOPE[kind];
  const h = (width * 40) / 60;
  const u = width / 60; // one drawing unit, in points
  const at = (input: number[], output: number[]) =>
    open.interpolate({ inputRange: input, outputRange: output, extrapolate: "clamp" });

  return (
    <View style={{ width, height: h }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {/* Open flap, pointing up behind the letter */}
      <Animated.View style={[styles.abs, {
        left: 0, top: -21 * u, width, height: 22 * u, transformOrigin: "bottom",
        opacity: at([0.44, 0.45], [0, 1]), transform: [{ scaleY: at([0.45, 0.7], [0.01, 1]) }],
      }]}>
        <Svg width={width} height={22 * u} viewBox="0 0 60 22">
          <Path d="M2.5 21 L30 1.5 L57.5 21 Z" fill={c.paper} stroke={colors.ink} strokeWidth={1.6} strokeLinejoin="round" />
        </Svg>
      </Animated.View>

      {/* The letter, sliding up out of the envelope */}
      <Animated.View style={[styles.abs, styles.sheet, {
        left: 7 * u, width: 46 * u, top: 5 * u, height: 32 * u, padding: 5 * u, gap: 3 * u,
        opacity: at([0.5, 0.56], [0, 1]), transform: [{ translateY: at([0.55, 1], [0, -22 * u]) }],
      }]}>
        <View style={styles.sheetLine} />
        <View style={[styles.sheetLine, { width: "70%" }]} />
        <View style={[styles.sheetLine, { width: "85%" }]} />
      </Animated.View>

      {/* Body (covers the letter until it rises above the top edge) */}
      <Svg width={width} height={h} viewBox="0 0 60 40" style={styles.abs}>
        <Rect x={1.5} y={1.5} width={57} height={37} rx={1.5} fill={c.paper} stroke={colors.ink} strokeWidth={2} />
      </Svg>

      {/* Front flap, folding up toward the top edge */}
      <Animated.View style={[styles.abs, {
        left: 0, top: 0, width, height: 25 * u, transformOrigin: "top",
        opacity: at([0.44, 0.45], [1, 0]), transform: [{ scaleY: at([0.18, 0.45], [1, 0.01]) }],
      }]}>
        <Svg width={width} height={25 * u} viewBox="0 0 60 25">
          <Path d="M2.5 3 L30 24 L57.5 3" fill={c.paper} stroke={colors.ink} strokeWidth={1.6} strokeLinejoin="round" />
        </Svg>
      </Animated.View>

      {/* Wax seal: pops off first */}
      <Animated.View style={[styles.abs, {
        left: 23 * u, top: 17 * u, width: 14 * u, height: 14 * u,
        opacity: at([0.05, 0.22], [1, 0]), transform: [{ scale: at([0, 0.2], [1, 1.6]) }],
      }]}>
        <Svg width={14 * u} height={14 * u} viewBox="23 17 14 14">
          <Circle cx={30} cy={24} r={7} fill={c.seal} />
          <SealMark kind={kind} cx={30} cy={24} />
        </Svg>
      </Animated.View>
    </View>
  );
}

// Slow enough to watch the envelope open (settles in about 1 s), no bounce.
const OPEN_SPRING = unitSpring(1.1);
const OPEN_MS = 950; // then open the letter

/** Closed letter in the Checkpoint pop-up (white card, 6 corners). */
export function LetterCard({ letter, onPress }: { letter: Letter; onPress: () => void }) {
  const text = useText();
  const reduced = useReducedMotion();
  const open = useRef(new Animated.Value(0)).current;
  const [opening, setOpening] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const choose = () => {
    if (opening) return;
    haptics.tick();
    if (reduced) { onPress(); return; }
    setOpening(true);
    Animated.spring(open, { toValue: 1, ...OPEN_SPRING, useNativeDriver: true }).start();
    timer.current = setTimeout(onPress, OPEN_MS);
  };

  return (
    <Pressable
      onPress={choose}
      disabled={opening}
      accessibilityRole="button"
      accessibilityLabel={`Open letter: ${letter.title}. ${letter.teaser}`}
      style={({ pressed }) => [styles.letterCard, { opacity: pressed ? 0.85 : 1 }]}
    >
      <Envelope kind={letter.kind} open={open} />
      <View style={styles.letterText}>
        <Text style={text.cardTitle}>{letter.title}</Text>
        <Text style={text.bodySmall}>{letter.teaser}</Text>
      </View>
    </Pressable>
  );
}

/** "COLLECTED · Mycorrhizal fungi" tag on the map after opening a letter. */
export function CollectedTag({ letter }: { letter: Letter }) {
  const text = useText();
  return (
    <View style={styles.tag} accessible accessibilityLabel={`Collected letter: ${letter.title}`}>
      <Stamp play onMount delay={150}>
        <Svg width={24} height={24} viewBox="0 0 24 24" accessibilityElementsHidden>
          <Circle cx={12} cy={12} r={12} fill={ENVELOPE[letter.kind].seal} />
          <SealMark kind={letter.kind} cx={12} cy={12} s={1.2} />
        </Svg>
      </Stamp>
      <View>
        <Text style={[styles.tagLabel]}>Collected</Text>
        <Text style={[text.cardTitle, { color: colors.white, fontSize: 16, lineHeight: 19 }]} numberOfLines={1}>{letter.title}</Text>
      </View>
    </View>
  );
}

/** "YOUR PROMPT · What does this remind you of?" pinned on the map. */
export function PromptPin({ prompt }: { prompt: string }) {
  const text = useText();
  return (
    <View style={styles.prompt} accessible accessibilityLabel={`Your prompt: ${prompt}`}>
      <Text style={[text.overline, { color: colors.white, fontSize: 11 }]}>Your prompt</Text>
      <Text style={text.prompt}>{prompt}</Text>
    </View>
  );
}

/** Paw marker image (you-are-here, start of the progress track). */
export function Paw({ size: s = 16 }: { size?: number }) {
  return (
    <Image source={require("../../../assets/images/paw.png")} style={{ width: s, height: s, tintColor: colors.ink }}
      accessibilityElementsHidden importantForAccessibility="no" />
  );
}

const styles = StyleSheet.create({
  abs: { position: "absolute" },
  sheet: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.ink, borderRadius: 1 },
  sheetLine: { height: 1.5, width: "100%", backgroundColor: colors.border },
  letterCard: {
    backgroundColor: colors.white, borderRadius: radius.letter, borderWidth: 1, borderColor: colors.borderSoft,
    flexDirection: "row", alignItems: "center", gap: space.lg, paddingVertical: space.md, paddingHorizontal: space.md,
  },
  letterText: { flex: 1, gap: 2 },
  tag: {
    flexDirection: "row", alignItems: "center", gap: 10, alignSelf: "flex-start", minHeight: size.collectedTag,
    backgroundColor: colors.brown, borderRadius: radius.control, paddingVertical: 6, paddingLeft: 10, paddingRight: 14,
  },
  tagLabel: {
    fontFamily: baseText.overline.fontFamily, fontSize: 8, letterSpacing: 1.2, textTransform: "uppercase", color: colors.white,
  },
  prompt: {
    backgroundColor: colors.brown, borderRadius: radius.control,
    paddingVertical: 14, paddingHorizontal: space.lg, gap: 6,
  },
});
