// src/components/WalkSummary.tsx — "Walk complete" pop-up over the map (left phone).
// Paw badge, route name, big minutes card, three stat tiles (miles or km, pauses,
// pages), the checkpoint seals collected, a pointer to the pages on the right
// phone, and CLOSE THE BOOK. Fed live walk metrics from walk.tsx.

import { StyleSheet, Text, View } from "react-native";

import { colors, fonts, radius, space, text as baseText } from "../constants/theme";
import { formatMinutes, spokenMinutes } from "../lib/formatTime";
import { distanceValue } from "../lib/geo";
import type { DistanceUnit } from "../state/settings";
import { useText } from "../lib/textSize";
import Button from "./ui/Button";
import { Paw } from "./ui/Letters";
import { Popup } from "./ui/Popup";

type Props = {
  routeName: string;
  minutes: number;
  plannedMinutes: number;
  walkType: string;
  meters: number;
  unit: DistanceUnit; // Settings → Distance
  checkpoints: { id: string; reached: boolean }[];
  reflections: number;
  onDone: () => void;
};

export default function WalkSummary({
  routeName, minutes, plannedMinutes, walkType, meters, unit, checkpoints, reflections, onDone,
}: Props) {
  const text = useText();
  const reached = checkpoints.filter((c) => c.reached).length;
  return (
    <Popup>
      <View style={styles.badge}><Paw size={28} /></View>
      <View style={{ gap: 4 }}>
        <Text style={text.popupTitle} accessibilityRole="header">Walk complete</Text>
        <Text style={styles.route}>{routeName.toUpperCase()}</Text>
      </View>

      <View style={styles.hero} accessible accessibilityLabel={`${spokenMinutes(minutes)} outside, just for you`}>
        <Text style={styles.bigNumber} numberOfLines={1} adjustsFontSizeToFit>{formatMinutes(minutes)}</Text>
        <Text style={[text.body, styles.center, { color: colors.gray }]}>
          outside, just for you
        </Text>
        <Text style={[text.excerpt, styles.center, { color: colors.muted, fontSize: 13 }]}>
          You chose a {formatMinutes(plannedMinutes)} {walkType.toLowerCase()} walk
        </Text>
      </View>

      <View style={styles.row}>
        <Stat value={distanceValue(meters, unit)} label={unit === "km" ? "KM" : "MILES"} />
        <Stat value={`${reached}/${checkpoints.length}`} label="PAUSES" />
        <Stat value={`${reflections}`} label="PAGES" light />
      </View>

      <View style={{ gap: space.sm }}>
        <Text style={styles.overline}>CHECKPOINTS REACHED</Text>
        <View style={styles.row}>
          {checkpoints.map((c) => (
            <View key={c.id} style={styles.letter} accessibilityLabel={`Checkpoint ${c.id} ${c.reached ? "reached" : "skipped"}`}>
              <View style={[styles.seal, !c.reached && styles.sealOff]}>
                <Text style={styles.sealText}>{c.id}</Text>
              </View>
            </View>
          ))}
        </View>
      </View>

      <Text style={[text.excerpt, styles.center, { color: colors.sand, fontSize: 14 }]}>
        {reflections > 0 ? "Your pages from today are on the right →" : "Next time, try leaving a page at a checkpoint."}
      </Text>
      <Button label="Close the book" variant="white" size="compact" fullWidth onPress={onDone} />
    </Popup>
  );
}

function Stat({ value, label, light }: { value: string; label: string; light?: boolean }) {
  return (
    <View style={[styles.stat, light && { backgroundColor: colors.green }]}>
      <Text style={[styles.statValue, light && { color: colors.ink }]}>{value}</Text>
      <Text style={[styles.statLabel, light && { color: colors.brown }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { textAlign: "center" },
  badge: {
    alignSelf: "center", width: 52, height: 52, borderRadius: 26, backgroundColor: colors.green,
    alignItems: "center", justifyContent: "center",
  },
  route: {
    fontFamily: baseText.caption.fontFamily, fontSize: 13, letterSpacing: 1.2, color: colors.rose, textAlign: "center",
  },
  hero: { backgroundColor: colors.cream, borderRadius: radius.card, paddingVertical: space.lg, paddingHorizontal: space.md, alignItems: "center" },
  bigNumber: { fontFamily: fonts.serif, fontSize: 56, lineHeight: 62, color: colors.ink },
  row: { flexDirection: "row", gap: space.sm },
  stat: {
    flex: 1, backgroundColor: colors.brownDark, borderRadius: radius.card, paddingVertical: space.md,
    alignItems: "center", gap: 2,
  },
  statValue: { fontFamily: fonts.serif, fontSize: 26, lineHeight: 30, color: colors.white },
  statLabel: { fontFamily: baseText.caption.fontFamily, fontSize: 11, letterSpacing: 1, color: colors.borderSoft },
  overline: { fontFamily: baseText.caption.fontFamily, fontSize: 12, letterSpacing: 1.2, color: colors.borderSoft },
  letter: {
    flex: 1, height: 50, backgroundColor: colors.white, borderRadius: radius.letter,
    alignItems: "center", justifyContent: "center",
  },
  seal: { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.sealRed, alignItems: "center", justifyContent: "center" },
  sealOff: { backgroundColor: colors.border },
  sealText: { fontFamily: fonts.serif, fontSize: 15, color: colors.white },
});
