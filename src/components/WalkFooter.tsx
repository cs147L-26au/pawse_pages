// src/components/WalkFooter.tsx — design system "Walk footer" (402 × 173 ref).
//   PROGRESS · N OF 4 CHECKPOINTS
//   (paw)━(A)━(B)━(C)━(D)   five 20-wide markers, four 5-high segments:
//                           completed = lime, upcoming = brown
//   TIME LEFT   PACE   WALKED   (live text, three columns)
// Every line stays on one line. At larger text sizes, or with long values
// ("1 hr 20 min", "reflective"), the stats shrink to fit TOGETHER: each row
// (labels, values) is measured at full size, and the row's tightest fit sets
// one font size for all three, so the columns never mix sizes.
// Cream panel, 30 top corners, card shadow (on an outer wrapper).
// Long-press = demo shortcut to "arrive" at the next checkpoint.

import { Fragment, useState } from "react";
import { Pressable, StyleSheet, Text, View, type LayoutChangeEvent, type TextStyle } from "react-native";

import { colors, radius, shadow, size, space, text as baseText } from "../constants/theme";
import { formatMinutes, spokenMinutes } from "../lib/formatTime";
import { useText } from "../lib/textSize";
import { Paw } from "./ui/Letters";
import { Stamp } from "./ui/Motion";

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
        accessibilityLabel={`Progress: ${reachedCount} of ${total} checkpoints. ${spokenMinutes(minutesLeft)} left. Pace ${pace}. Walked ${walkedLabel}.`}
        accessibilityHint={onDemoSkip ? "Demo: long press to arrive at the next checkpoint" : undefined}
      >
        <Text style={text.footerCaption} numberOfLines={1} adjustsFontSizeToFit>Progress · {reachedCount} of {total} checkpoints</Text>

        <View style={styles.track}>
          <View style={[styles.marker, styles.markerDone]}><Paw size={12} /></View>
          {checkpointIds.map((id, i) => {
            const done = i < reachedCount;
            return (
              <Fragment key={id}>
                <View style={[styles.segment, done && styles.segmentDone]} />
                {/* Stamps down like a wax seal the moment you reach it */}
                <Stamp play={done}>
                  <View style={[styles.marker, done && styles.markerDone]}>
                    <Text style={[text.barLetter, done && { color: colors.ink }]}>{id}</Text>
                  </View>
                </Stamp>
              </Fragment>
            );
          })}
        </View>

        <Stats
          stats={[
            { label: "Time left", value: formatMinutes(minutesLeft) },
            { label: "Pace", value: pace },
            { label: "Walked", value: walkedLabel },
          ]}
        />
      </Pressable>
    </View>
  );
}

const GAP = space.sm; // between the three columns

/**
 * The three stat columns. Hidden full-size copies measure each label and
 * value; each row then gets one scale (the tightest fit in that row), so all
 * three values share a font size, and so do all three labels.
 */
function Stats({ stats }: { stats: { label: string; value: string }[] }) {
  const text = useText();
  const [rowWidth, setRowWidth] = useState(0);
  const [widths, setWidths] = useState<Record<string, number>>({});

  const measure = (key: string) => (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    setWidths((old) => (old[key] === w ? old : { ...old, [key]: w }));
  };
  const column = (rowWidth - GAP * (stats.length - 1)) / stats.length;
  const fit = (row: "label" | "value") => {
    let scale = 1;
    stats.forEach((_, i) => {
      const w = widths[`${row}${i}`];
      if (w) scale = Math.min(scale, (column - 1) / w); // 1 px for rounding
    });
    return Math.floor(scale * 100) / 100;
  };
  const sized = (style: TextStyle, scale: number) =>
    scale < 1 ? [style, { fontSize: (style.fontSize ?? 16) * scale }] : style; // lineHeight kept: footer height stays put
  const ready = rowWidth > 0 && Object.keys(widths).length === stats.length * 2;

  return (
    <View style={styles.stats} onLayout={(e) => setRowWidth(e.nativeEvent.layout.width)}>
      {/* Measuring copies, at full size and unconstrained width. */}
      <View style={styles.measure} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {stats.map((s, i) => (
          <Fragment key={i}>
            <Text style={[text.statLabel, styles.natural]} onLayout={measure(`label${i}`)}>{s.label}</Text>
            <Text style={[text.statValue, styles.natural]} onLayout={measure(`value${i}`)}>{s.value}</Text>
          </Fragment>
        ))}
      </View>

      {stats.map((s, i) => (
        <View key={i} style={[styles.metric, !ready && styles.hidden]}>
          <Text style={sized(text.statLabel, fit("label"))} numberOfLines={1}>{s.label}</Text>
          <Text style={sized(text.statValue, fit("value"))} numberOfLines={1}>{s.value}</Text>
        </View>
      ))}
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
  stats: { flexDirection: "row", gap: GAP, marginTop: space.lg },
  metric: { flex: 1, alignItems: "center", gap: 4 },
  hidden: { opacity: 0 }, // until measured, so the first frame never overflows
  // Wide, invisible, out of the flow: copies here take their natural width.
  measure: { position: "absolute", top: 0, left: 0, width: 2000, flexDirection: "row", alignItems: "flex-start", opacity: 0 },
  natural: { alignSelf: "flex-start" },
});
