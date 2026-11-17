// src/components/WalkSummary.tsx — design "Summary" card shown when the walk ends.

import { StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Path, Polyline } from "react-native-svg";

import { colors, fonts, radius, space, text } from "../constants/theme";
import Button from "./ui/Button";

type Props = {
  pace: string;
  placeLabel: string;
  minutes: number;
  reflections: number;
  onViewReflections: () => void;
  onDone: () => void;
  topInset: number;
};

export default function WalkSummary({ pace, placeLabel, minutes, reflections, onViewReflections, onDone, topInset }: Props) {
  return (
    <View style={[styles.screen, { paddingTop: topInset + space.xl }]}>
      <View style={styles.card}>
        <View style={styles.mapArea} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Text style={styles.mapLabel}>{placeLabel}</Text>
          <Svg width="100%" height={120} viewBox="0 0 280 120" preserveAspectRatio="none">
            <Path d="M0 20 C40 10 70 40 110 30 C150 20 190 15 230 40 C250 52 265 60 280 62" stroke={colors.creek} strokeWidth={14} fill="none" strokeLinecap="round" />
            <Polyline points="24,100 80,80 126,66 178,82 222,74" fill="none" stroke={colors.ink} strokeWidth={3} strokeDasharray="1 7" strokeLinecap="round" />
            {[[24, 100], [80, 80], [126, 66], [178, 82]].map(([x, y]) => (
              <Circle key={x} cx={x} cy={y} r={8} fill={colors.green} stroke={colors.ink} strokeWidth={2} />
            ))}
            <Circle cx={222} cy={74} r={11} fill={colors.green} stroke={colors.ink} strokeWidth={4} />
          </Svg>
        </View>
        <View style={styles.body}>
          <Text style={styles.heading} accessibilityRole="header">Summary</Text>
          <View style={styles.row}>
            <View style={styles.pace}>
              <View style={styles.dots}><View style={styles.dot} /><View style={styles.dot} /><View style={[styles.dot, { opacity: 0.3 }]} /></View>
              <Text style={[text.overline, { color: colors.ink, fontSize: 10 }]}>{pace}</Text>
            </View>
            <Text style={text.body}>walk near{"\n"}{placeLabel}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.bigNumber}>{minutes}</Text>
            <Text style={text.body}>minutes spent for{"\n"}yourself in nature</Text>
          </View>
          <View>
            <Text style={[text.body, { fontFamily: fonts.bodySemi }]}>{reflections} reflection{reflections === 1 ? "" : "s"}</Text>
            <Text style={text.body}>Congrats on completing a thoughtful walk!</Text>
          </View>
        </View>
      </View>
      <View style={styles.actions}>
        <Button label="View reflections" size="compact" variant="dark" onPress={onViewReflections} />
        <Button label="Done" size="compact" variant="white" onPress={onDone} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream, alignItems: "center", paddingHorizontal: space.xl, gap: space.xl },
  card: { width: "100%", maxWidth: 320, borderRadius: radius.control, overflow: "hidden", borderWidth: 1, borderColor: colors.border },
  mapArea: { backgroundColor: colors.white, paddingTop: space.md },
  mapLabel: { fontFamily: fonts.body, fontSize: 13, color: colors.gray, textAlign: "center" },
  body: { backgroundColor: colors.creek, padding: space.lg, gap: space.lg },
  heading: { fontFamily: fonts.serif, fontSize: 34, color: colors.ink },
  row: { flexDirection: "row", alignItems: "center", gap: space.md },
  pace: { width: 56, alignItems: "center", gap: 2 },
  dots: { flexDirection: "row", gap: 3 },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.ink },
  bigNumber: { fontFamily: fonts.serif, fontSize: 48, color: colors.ink },
  actions: { alignItems: "center", gap: space.sm },
});
