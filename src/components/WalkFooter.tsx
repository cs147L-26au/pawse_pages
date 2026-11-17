// src/components/WalkFooter.tsx — design system "Walk footer":
//   Progress · N of 4 checkpoints
//   (start)━━(A)━━(B)━━(C)━━(D)     green line up to the last reached pin
//   TIME LEFT   PACE   WALKED
// Long-press = demo shortcut to "arrive" at the next checkpoint.

import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, radius, size, space, text } from "../constants/theme";

type Props = {
  checkpointIds: string[]; // ["A","B","C","D"]
  reachedCount: number;
  minutesLeft: number;
  pace: string;
  walkedLabel: string;
  bottomInset: number;
  onDemoSkip?: () => void;
};

export default function WalkFooter({
  checkpointIds, reachedCount, minutesLeft, pace, walkedLabel, bottomInset, onDemoSkip,
}: Props) {
  const total = checkpointIds.length;
  const fill = total ? reachedCount / total : 0;
  const [barW, setBarW] = useState(0);

  return (
    <Pressable
      onLongPress={onDemoSkip}
      delayLongPress={800}
      style={[styles.footer, { paddingBottom: space.md + bottomInset }]}
      accessible
      accessibilityRole="summary"
      accessibilityLabel={`Progress: ${reachedCount} of ${total} checkpoints. ${minutesLeft} minutes left. Pace ${pace}. Walked ${walkedLabel}.`}
    >
      <Text style={styles.caption}>Progress · {reachedCount} of {total} checkpoints</Text>

      <View style={styles.bar} onLayout={(e) => setBarW(e.nativeEvent.layout.width)}>
        <View style={styles.track} />
        <View style={[styles.fill, { width: Math.max(0, (barW - D) * fill) }]} />
        <View style={[styles.dot, styles.start]} />
        {checkpointIds.map((id, i) => {
          const done = i < reachedCount;
          return (
            <View key={id} style={[styles.dot, done && styles.dotDone]}>
              <Text style={[text.barLetter, done && { color: colors.ink }]}>{id}</Text>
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
      <Text style={text.statValue} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
    </View>
  );
}

const D = size.barDot;

const styles = StyleSheet.create({
  footer: {
    position: "absolute", left: 0, right: 0, bottom: 0, minHeight: size.footerHeight,
    backgroundColor: colors.white, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg,
    paddingHorizontal: space.xl, paddingTop: space.lg, gap: space.sm,
  },
  caption: { fontFamily: text.statLabel.fontFamily, fontSize: 10, color: colors.ink },
  bar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", height: D },
  track: { position: "absolute", left: D / 2, right: D / 2, height: 3, backgroundColor: colors.brown },
  fill: { position: "absolute", left: D / 2, height: 4, backgroundColor: colors.green },
  dot: {
    width: D, height: D, borderRadius: D / 2, backgroundColor: colors.brown,
    alignItems: "center", justifyContent: "center",
  },
  dotDone: { backgroundColor: colors.green, borderWidth: 1.5, borderColor: colors.ink },
  start: { backgroundColor: colors.green, borderWidth: 1.5, borderColor: colors.ink },
  stats: { flexDirection: "row" },
  stat: { flex: 1, alignItems: "center", gap: 2 },
});
