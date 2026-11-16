// src/components/WalkFooter.tsx
// Bottom panel from the Figma frames:
//   PROGRESS · N OF 4 CHECKPOINTS
//   [paw]━━(A)━━(B)━━(C)━━(D)
//   TIME LEFT   PACE   WALKED
//
// Long-press the footer = demo shortcut to "arrive" at the next checkpoint.

import { Pressable, StyleSheet, Text, View } from "react-native";

const BROWN = "#423531";
const GREEN = "#DEECB6";
const INK = "#2E2523";
const GRAY = "#5C5454";
const CREAM = "#F4F0EA";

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
  const fillPct = total ? (reachedCount / total) * 100 : 0;

  return (
    <Pressable
      onLongPress={onDemoSkip}
      delayLongPress={800}
      style={styles.footer}
      accessible
      accessibilityRole="summary"
      accessibilityLabel={`Progress: ${reachedCount} of ${total} checkpoints. ${minutesLeft} minutes left. Pace ${pace}. Walked ${walkedLabel}.`}
    >
      <Text style={styles.caption}>
        PROGRESS · {reachedCount} OF {total} CHECKPOINTS
      </Text>

      {/* Progress bar */}
      <View style={styles.bar}>
        <View style={styles.track} />
        <View style={[styles.fill, { width: `${fillPct}%` }]} />
        <View style={[styles.dot, styles.dotDone]} />
        {checkpointIds.map((id, i) => {
          const done = i < reachedCount;
          return (
            <View key={id} style={[styles.dot, done && styles.dotDone]}>
              <Text style={[styles.dotText, done && styles.dotTextDone]}>{id}</Text>
            </View>
          );
        })}
      </View>

      {/* Stats */}
      <View style={styles.stats}>
        <Stat label="TIME LEFT" value={`${minutesLeft}m`} />
        <Stat label="PACE" value={pace} />
        <Stat label="WALKED" value={walkedLabel} />
      </View>
    </Pressable>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  footer: {
    position: "absolute", left: 0, right: 0, bottom: 0,
    backgroundColor: CREAM, borderTopLeftRadius: 28, borderTopRightRadius: 28,
    paddingHorizontal: 18, paddingTop: 18, paddingBottom: 28, gap: 10,
  },
  caption: { fontFamily: "Sen-Bold", fontSize: 11, letterSpacing: 1.3, color: GRAY },
  bar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  track: {
    position: "absolute", left: 10, right: 10, height: 5, backgroundColor: BROWN,
  },
  fill: {
    position: "absolute", left: 10, height: 9, borderRadius: 5,
    backgroundColor: GREEN, borderWidth: 2, borderColor: BROWN, maxWidth: "95%",
  },
  dot: {
    width: 24, height: 24, borderRadius: 12, backgroundColor: BROWN,
    alignItems: "center", justifyContent: "center",
  },
  dotDone: { backgroundColor: GREEN, borderWidth: 2, borderColor: BROWN },
  dotText: { color: "#fff", fontSize: 13, fontFamily: "DMSerifDisplay" },
  dotTextDone: { color: BROWN },
  stats: { flexDirection: "row" },
  stat: { flex: 1, alignItems: "center" },
  statLabel: { fontFamily: "Sen-Bold", fontSize: 14, color: INK },
  statValue: { fontFamily: "DMSerifDisplay", fontSize: 30, color: INK },
});
