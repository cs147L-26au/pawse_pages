// src/components/ui/Letters.tsx — envelope, letter card, collected tag, prompt pin.

import { Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import { Ionicons } from "@expo/vector-icons";

import { colors, radius, space, text } from "../../constants/theme";
import type { Letter, LetterKind } from "../../config/letters";

const ENVELOPE = {
  connection: { paper: colors.tint, seal: colors.okGreen },
  space: { paper: colors.sand, seal: colors.sealRed },
} as const;

/** Envelope with a wax seal: green leaf (Connection) or red ? (Space). */
export function Envelope({ kind, width = 52 }: { kind: LetterKind; width?: number }) {
  const c = ENVELOPE[kind];
  const h = width * 0.66;
  return (
    <Svg width={width} height={h} viewBox="0 0 60 40" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Rect x={1.5} y={1.5} width={57} height={37} rx={2} fill={c.paper} stroke={colors.ink} strokeWidth={2} />
      <Path d="M2.5 3 L30 24 L57.5 3" fill="none" stroke={colors.ink} strokeWidth={2} strokeLinejoin="round" />
      <Circle cx={30} cy={24} r={7} fill={c.seal} stroke={colors.ink} strokeWidth={1.5} />
      {kind === "connection"
        ? <Path d="M27 27 C27 22 30 20 33.5 20.5 C34 24 31.5 27 27 27 Z M27 27 L31 23" fill="none" stroke={colors.white} strokeWidth={1.3} strokeLinecap="round" />
        : <Path d="M28.2 22.3 C28.2 19.8 32 19.8 32 22.2 C32 23.8 30 23.8 30 25.4 M30 27.3 L30 27.4" fill="none" stroke={colors.white} strokeWidth={1.4} strokeLinecap="round" />}
    </Svg>
  );
}

/** Closed letter in the Checkpoint pop-up. */
export function LetterCard({ letter, onPress }: { letter: Letter; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Open letter: ${letter.title}. ${letter.teaser}`}
      style={({ pressed }) => [styles.letterCard, { opacity: pressed ? 0.85 : 1 }]}
    >
      <Envelope kind={letter.kind} />
      <View style={styles.letterText}>
        <Text style={text.overline}>{letter.category}</Text>
        <Text style={text.cardTitle}>{letter.title}</Text>
        <Text style={text.bodySmall}>{letter.teaser}</Text>
      </View>
    </Pressable>
  );
}

/** "COLLECTED · Mycorrhizal fungi" tag shown on the map after opening a letter. */
export function CollectedTag({ letter }: { letter: Letter }) {
  return (
    <View style={styles.tag} accessible accessibilityLabel={`Collected letter: ${letter.title}`}>
      <View style={[styles.seal, { backgroundColor: ENVELOPE[letter.kind].seal }]}>
        <Ionicons name={letter.kind === "connection" ? "leaf" : "help"} size={11} color={colors.white} />
      </View>
      <View>
        <Text style={[text.overline, { color: colors.white, fontSize: 7 }]}>Collected</Text>
        <Text style={[text.cardTitle, { color: colors.white, fontSize: 14 }]}>{letter.title}</Text>
      </View>
    </View>
  );
}

/** "YOUR PROMPT · What does this remind you of?" pinned on the map. */
export function PromptPin({ prompt }: { prompt: string }) {
  return (
    <View style={styles.prompt} accessible accessibilityLabel={`Your prompt: ${prompt}`}>
      <Text style={[text.overline, { color: colors.green }]}>Your prompt</Text>
      <Text style={text.prompt}>{prompt}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  letterCard: {
    backgroundColor: colors.cream, borderRadius: radius.control,
    flexDirection: "row", alignItems: "center", gap: space.md, padding: space.md,
  },
  letterText: { flex: 1, gap: 2 },
  tag: {
    flexDirection: "row", alignItems: "center", gap: 8, alignSelf: "flex-start",
    backgroundColor: colors.brownDark, borderRadius: radius.control, paddingVertical: 6, paddingHorizontal: 10,
  },
  seal: { width: 20, height: 20, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  prompt: {
    backgroundColor: colors.brownDark, borderRadius: radius.control,
    paddingVertical: space.md, paddingHorizontal: space.md, gap: 4,
  },
});
