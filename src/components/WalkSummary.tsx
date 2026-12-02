// src/components/WalkSummary.tsx — "Walk complete" pop-up over the map (left phone).
// Design v3 (Nov 25): paw badge, where you walked (start, or start → end), a
// white card with the time outside and the walk type, two stats (distance,
// pages), one tile per checkpoint (green = reached, gray = not), a pointer to
// the right page, and RETURN TO HOMEPAGE. Fed live walk metrics from walk.tsx.

import * as Location from "expo-location";
import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import type { LatLng } from "../config/routes";
import { colors, fonts, radius, space, text as baseText } from "../constants/theme";
import { formatMinutes, spokenMinutes } from "../lib/formatTime";
import { distanceValue } from "../lib/geo";
import type { DistanceUnit } from "../state/settings";
import { useText } from "../lib/textSize";
import Button from "./ui/Button";
import { Paw } from "./ui/Letters";
import { FadeUp, Stamp } from "./ui/Motion";
import { Popup } from "./ui/Popup";

type Props = {
  routeName: string; // fallback when place names can't be looked up
  start: LatLng;
  end: LatLng | null; // null = a loop (back where you started)
  minutes: number;
  walkType: string;
  meters: number;
  unit: DistanceUnit; // Settings → Distance
  checkpoints: { id: string; reached: boolean }[];
  reflections: number;
  onDone: () => void;
};

export default function WalkSummary({
  routeName, start, end, minutes, walkType, meters, unit, checkpoints, reflections, onDone,
}: Props) {
  const text = useText();
  const places = usePlaceNames(start, end);
  const where = places
    ? (places.end ? `${places.start} → ${places.end}` : places.start)
    : routeName;
  const reached = checkpoints.filter((c) => c.reached).length;
  const distLabel = unit === "km" ? "KILOMETRES" : "MILES";

  return (
    <Popup>
      {/* Reveal, top to bottom: badge stamps, then each section rises in,
          then the checkpoint seals stamp one by one. */}
      <Stamp play onMount style={{ alignSelf: "center" }}>
        <View style={styles.badge}><Paw size={28} /></View>
      </Stamp>
      <FadeUp delay={120} style={{ gap: 6 }}>
        <Text style={text.popupTitle} accessibilityRole="header">Walk complete</Text>
        <Text style={styles.route} numberOfLines={2}>{where.toUpperCase()}</Text>
      </FadeUp>

      <FadeUp delay={240}>
        <View style={styles.hero} accessible
          accessibilityLabel={`${spokenMinutes(minutes)} outside, just for you, on a ${walkType.toLowerCase()} walk`}>
          <Text style={styles.bigNumber} numberOfLines={1} adjustsFontSizeToFit>{formatMinutes(minutes)}</Text>
          <Text style={[text.body, styles.heroLine]}>outside, just for you</Text>
          <Text style={[text.body, styles.heroLine]}>on a {walkType.toUpperCase()} walk</Text>
        </View>
      </FadeUp>

      <FadeUp delay={360} style={styles.stats}>
        <Stat value={distanceValue(meters, unit)} label={distLabel} />
        <Stat value={`${reflections}`} label={reflections === 1 ? "PAGE" : "PAGES"} />
      </FadeUp>

      <FadeUp delay={460} style={{ gap: space.sm }}>
        <Text style={styles.overline}
          accessibilityLabel={`Checkpoints reached: ${reached} of ${checkpoints.length}`}>CHECKPOINTS REACHED</Text>
        <View style={styles.tiles}>
          {checkpoints.map((c, i) => (
            <View key={c.id} style={[styles.tile, c.reached ? styles.tileOn : styles.tileOff]}
              accessibilityLabel={`Checkpoint ${c.id} ${c.reached ? "reached" : "not reached"}`}>
              <Stamp play={c.reached} onMount delay={620 + i * 110}>
                <View style={[styles.seal, c.reached ? styles.sealOn : styles.sealOff]}>
                  <Text style={styles.sealText}>{c.id}</Text>
                </View>
              </Stamp>
            </View>
          ))}
        </View>
      </FadeUp>

      <FadeUp delay={620 + checkpoints.length * 110}>
        <Text style={[text.body, styles.note]}>
          {reflections > 0 ? "Your pages from today are on the right →" : "Next time, try leaving a page at a checkpoint."}
        </Text>
      </FadeUp>
      <FadeUp delay={700 + checkpoints.length * 110}>
        <Button label="Return to homepage" variant="white" size="compact" fullWidth onPress={onDone} />
      </FadeUp>
    </Popup>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.stat} accessible accessibilityLabel={`${value} ${label.toLowerCase()}`}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

/** Street or building names for the start and end ("Crothers → Munger"). null until found or if lookup fails. */
function usePlaceNames(start: LatLng, end: LatLng | null) {
  const [names, setNames] = useState<{ start: string; end: string | null } | null>(null);
  useEffect(() => {
    let alive = true;
    const name = async (p: LatLng) => {
      const [hit] = await Location.reverseGeocodeAsync(p);
      return hit?.name ?? hit?.street ?? null;
    };
    (async () => {
      try {
        const s = await name(start);
        const e = end ? await name(end) : null;
        if (alive && s) setNames({ start: s, end: e && e !== s ? e : null });
      } catch (err) {
        console.warn("[summary] place names unavailable", err);
      }
    })();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return names;
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: "center", width: 56, height: 56, borderRadius: 28, backgroundColor: colors.green,
    alignItems: "center", justifyContent: "center",
  },
  route: {
    fontFamily: baseText.caption.fontFamily, fontSize: 13, letterSpacing: 1.2, color: colors.rose, textAlign: "center",
  },
  hero: {
    backgroundColor: colors.white, borderRadius: radius.card, paddingVertical: space.lg,
    paddingHorizontal: space.md, alignItems: "center",
  },
  bigNumber: { fontFamily: fonts.serif, fontSize: 60, lineHeight: 68, color: colors.ink },
  heroLine: { color: colors.ink, textAlign: "center" },
  stats: { flexDirection: "row" },
  stat: { flex: 1, alignItems: "center", gap: 2 },
  statValue: { fontFamily: fonts.serif, fontSize: 30, lineHeight: 34, color: colors.white },
  statLabel: { fontFamily: baseText.caption.fontFamily, fontSize: 11, letterSpacing: 1, color: colors.white },
  overline: { fontFamily: baseText.caption.fontFamily, fontSize: 12, letterSpacing: 1.2, color: colors.rose },
  tiles: { flexDirection: "row", gap: 4 },
  tile: { flex: 1, height: 44, borderRadius: radius.letter, alignItems: "center", justifyContent: "center" },
  tileOn: { backgroundColor: colors.tint },
  tileOff: { backgroundColor: colors.muted },
  seal: { width: 26, height: 26, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  sealOn: { backgroundColor: colors.ink },
  sealOff: { backgroundColor: colors.border },
  sealText: { fontFamily: fonts.serif, fontSize: 14, color: colors.white },
  note: { color: colors.white, textAlign: "center", fontSize: 14 },
});
