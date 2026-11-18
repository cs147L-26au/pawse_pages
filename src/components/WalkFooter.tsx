// src/components/WalkFooter.tsx — design system "Walk footer" (402 × 173 ref).
//   PROGRESS · N OF 4 CHECKPOINTS
//   (paw)━(A)━(B)━(C)━(D)   five 20-wide markers, four 5-high segments:
//                           completed = lime, upcoming = brown
//   TIME LEFT   PACE   WALKED   (live text, three columns, wraps at large text)
// Cream panel, 30 top corners, card shadow (on an outer wrapper).
// Long-press = demo shortcut to "arrive" at the next checkpoint.

import { Fragment } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, radius, shadow, size, space, text as baseText } from "../constants/theme";
import { useText } from "../lib/textSize";
import { Paw } from "./ui/Letters";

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
  const text = useText();
  const total = checkpointIds.length;

  return (
    <View style={[styles.shadowWrap, shadow.card]}>
      <Pressable
        onLongPress={onDemoSkip}
        delayLongPress={800}
        style={[styles.footer, { paddingBottom: space.lg + bottomInset }]}
        accessible
        accessibilityRole="summary"
        accessibilityLabel={`Progress: ${reachedCount} of ${total} checkpoints. ${minutesLeft} minutes left. Pace ${pace}. Walked ${walkedLabel}.`}
        accessibilityHint={onDemoSkip ? "Demo: long press to arrive at the next checkpoint" : undefined}
      >
        <Text style={text.footerCaption}>Progress · {reachedCount} of {total} checkpoints</Text>

        <View style={styles.track}>
          <View style={[styles.marker, styles.markerDone]}><Paw size={12} /></View>
          {checkpointIds.map((id, i) => {
            const done = i < reachedCount;
            return (
              <Fragment key={id}>
                <View style={[styles.segment, done && styles.segmentDone]} />
                <View style={[styles.marker, done && styles.markerDone]}>
                  <Text style={[text.barLetter, done && { color: colors.ink }]}>{id}</Text>
                </View>
              </Fragment>
            );
          })}
        </View>

        <View style={styles.stats}>
          <Stat label="Time left" value={`${minutesLeft}m`} />
          <Stat label="Pace" value={pace} />
          <Stat label="Walked" value={walkedLabel} />
        </View>
      </Pressable>
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  const text = useText();
  return (
    <View style={styles.metric}>
      <Text style={text.statLabel}>{label}</Text>
      <Text style={text.statValue}>{value}</Text>
    </View>
  );
}

const D = size.barDot;

const styles = StyleSheet.create({
  shadowWrap: { position: "absolute", left: 0, right: 0, bottom: 0 },
  footer: {
    minHeight: size.footerHeight, backgroundColor: colors.cream,
    borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg,
    paddingTop: 28, paddingHorizontal: 20,
  },
  track: { flexDirection: "row", alignItems: "center", marginTop: space.xl },
  segment: { flex: 1, height: size.barSegment, backgroundColor: colors.brown },
  segmentDone: { backgroundColor: colors.green },
  marker: {
    width: D, height: D, borderRadius: D / 2, backgroundColor: colors.brown,
    alignItems: "center", justifyContent: "center",
  },
  markerDone: { backgroundColor: colors.green, borderWidth: 1.5, borderColor: colors.ink },
  stats: { flexDirection: "row", flexWrap: "wrap", marginTop: space.lg },
  metric: { flex: 1, minWidth: 90, alignItems: "center", gap: 4 },
});
