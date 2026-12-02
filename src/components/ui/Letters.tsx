// src/components/ui/Letters.tsx — envelope, letter card, collected tag, prompt pin.

import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Path, Rect } from "react-native-svg";

import { colors, radius, size, space, text as baseText } from "../../constants/theme";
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

/** Envelope with a wax seal. */
export function Envelope({ kind, width = 62 }: { kind: LetterKind; width?: number }) {
  const c = ENVELOPE[kind];
  return (
    <Svg width={width} height={width * 0.66} viewBox="0 0 60 40" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Rect x={1.5} y={1.5} width={57} height={37} rx={1.5} fill={c.paper} stroke={colors.ink} strokeWidth={2} />
      <Path d="M2.5 3 L30 24 L57.5 3" fill="none" stroke={colors.ink} strokeWidth={1.6} strokeLinejoin="round" />
      <Circle cx={30} cy={24} r={7} fill={c.seal} />
      <SealMark kind={kind} cx={30} cy={24} />
    </Svg>
  );
}

/** Closed letter in the Checkpoint pop-up (white card, 6 corners). */
export function LetterCard({ letter, onPress }: { letter: Letter; onPress: () => void }) {
  const text = useText();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Open letter: ${letter.title}. ${letter.teaser}`}
      style={({ pressed }) => [styles.letterCard, { opacity: pressed ? 0.85 : 1 }]}
    >
      <Envelope kind={letter.kind} />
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
