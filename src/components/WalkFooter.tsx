// src/components/WalkFooter.tsx — bottom panel from Figma:
//   PROGRESS · N OF 4 CHECKPOINTS
//   (paw)━━(A)━━(B)━━(C)━━(D)
//   TIME LEFT   PACE   WALKED
// Long-press = demo shortcut to "arrive" at the next checkpoint.
// Colors/fonts/sizes come from src/constants/theme.ts.

import { Pressable, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";

import { colors, radius, size, space, text } from "../constants/theme";

type Props = {
  checkpointIds: string[]; // ["A","B","C","D"]
  reachedCount: number;
  minutesLeft: number;
  pace: string; // e.g. "steady"
  walkedLabel: string; // e.g. "0.4 mi"
  onDemoSkip?: () => void;
};

export default function WalkFooter({
  checkpointIds, reachedCount, minutesLeft, pace, walkedLabel, onDemoSkip,
}: Props) {
  const total = checkpointIds.length;

  return (
    <Pressable
      onLongPress={onDemoSkip}
      delayLongPress={800}
      style={styles.footer}
      accessible
      accessibilityRole="summary"
      accessibilityLabel={`Progress: ${reachedCount} of ${total} checkpoints. ${minutesLeft} minutes left. Pace ${pace}. Walked ${walkedLabel}.`}
    >
      <Text style={text.caption}>
        Progress · {reachedCount} of {total} checkpoints
      </Text>

      {/* Progress bar: line behind, dots on top */}
      <View style={styles.bar}>
        <View style={styles.track} />
        <View style={[styles.dot, styles.dotDone]}>
          <MaterialCommunityIcons name="paw" size={14} color={colors.brown} />
        </View>
        {checkpointIds.map((id, i) => {
          const done = i < reachedCount;
          return (
            <View key={id} style={[styles.dot, done && styles.dotDone]}>
              <Text style={[text.barLetter, done && { color: colors.brown }]}>{id}</Text>
            </View>
          );
        })}
      </View>

      <View style={styles.stats}>
        <Stat label="Time left" value={`${minutesLeft}m`} />
        <Stat label="Pace" value={pace} />
        <Stat label="Walked" value={walkedLabel} />
      </View>
    </Pressable>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={text.statLabel}>{label}</Text>
      <Text style={text.statValue} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  footer: {
    position: "absolute", left: 0, right: 0, bottom: 0,
    backgroundColor: colors.cream,
    borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg,
    paddingHorizontal: space.lg, paddingTop: space.lg, paddingBottom: space.xxl,
    gap: space.md,
  },
  bar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  track: {
    position: "absolute", left: size.barDot / 2, right: size.barDot / 2,
    height: 4, backgroundColor: colors.brown,
  },
  dot: {
    width: size.barDot, height: size.barDot, borderRadius: size.barDot / 2,
    backgroundColor: colors.brown, alignItems: "center", justifyContent: "center",
  },
  dotDone: { backgroundColor: colors.green, borderWidth: 2, borderColor: colors.brown },
  stats: { flexDirection: "row", marginTop: space.xs },
  stat: { flex: 1, alignItems: "center", gap: space.xs },
});
