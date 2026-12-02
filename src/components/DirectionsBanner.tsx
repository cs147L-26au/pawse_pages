// src/components/DirectionsBanner.tsx — the next turn, Google Maps–style,
// sitting between the ✕ and the audio button at the top of the walk map.
// Cream card, lime arrow tile, "IN 50 METERS" / "Turn right" / "onto …".
// Tap to fold it down to just the arrow and distance.

import { Feather } from "@expo/vector-icons";
import { useLayoutEffect, useRef, useState } from "react";
import { Animated, Easing, Pressable, StyleSheet, Text, View } from "react-native";

import { colors, fonts, radius, shadow, space, text as baseText } from "../constants/theme";
import { directionIcon, distanceWords, instruction, speechStage, streetLine } from "../lib/directions";
import { useReducedMotion } from "../lib/motion";
import { useBump } from "./ui/Motion";
import type { NextTurn } from "../hooks/useTurnByTurn";
import type { DistanceUnit } from "../state/settings";

type Props = { turn: NextTurn; unit: DistanceUnit; checkpointId?: string };

export default function DirectionsBanner({ turn, unit, checkpointId }: Props) {
  const [folded, setFolded] = useState(false);
  const { maneuver: m, meters } = turn;
  const what = instruction(m, checkpointId);
  const street = streetLine(m);
  const dist = meters != null ? `IN ${distanceWords(meters, unit).toUpperCase()}` : "NEXT";

  // Each new turn drops in from above; the arrow bumps once at "turn now".
  const reduced = useReducedMotion();
  const drop = useRef(new Animated.Value(0)).current;
  useLayoutEffect(() => {
    if (reduced) { drop.setValue(1); return; }
    drop.setValue(0);
    const anim = Animated.timing(drop, { toValue: 1, duration: 300, easing: Easing.out(Easing.cubic), useNativeDriver: true });
    anim.start();
    return () => { anim.stop(); drop.setValue(1); };
  }, [turn.index, reduced, drop]);
  const translateY = drop.interpolate({ inputRange: [0, 1], outputRange: [-16, 0] });
  const bump = useBump(meters != null && speechStage(meters) === "now" ? `now-${turn.index}` : null);

  return (
    <Animated.View style={{ opacity: drop, transform: [{ translateY }] }}>
      <Pressable
        onPress={() => setFolded((f) => !f)}
        accessibilityRole="button"
        accessibilityLabel={`${dist.toLowerCase()}, ${what} ${street}`}
        accessibilityHint={folded ? "Shows the full direction" : "Makes the direction smaller"}
        accessibilityLiveRegion="polite"
        style={[styles.card, shadow.card, folded && styles.cardFolded]}
      >
        <Animated.View style={[styles.tile, folded && styles.tileFolded, bump]}>
          <Feather name={directionIcon(m)} size={folded ? 22 : 30} color={colors.ink} />
        </Animated.View>
        <View style={styles.words}>
          <Text style={styles.distance} numberOfLines={1}>{dist}</Text>
          {!folded && (
            <>
              <Text style={styles.what} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{what}</Text>
              {!!street && <Text style={styles.street} numberOfLines={1}>{street}</Text>}
            </>
          )}
        </View>
        <Feather name={folded ? "chevron-down" : "chevron-up"} size={18} color={colors.gray} />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row", alignItems: "center", gap: space.md,
    backgroundColor: colors.cream, borderRadius: radius.popup, padding: space.md,
  },
  cardFolded: { paddingVertical: space.sm },
  tile: {
    width: 52, height: 52, borderRadius: radius.card, backgroundColor: colors.green,
    alignItems: "center", justifyContent: "center",
  },
  tileFolded: { width: 36, height: 36 },
  words: { flex: 1, gap: 1 },
  distance: { fontFamily: baseText.caption.fontFamily, fontSize: 11, letterSpacing: 1.2, color: colors.gray },
  what: { fontFamily: fonts.serif, fontSize: 22, lineHeight: 26, color: colors.ink },
  street: { fontFamily: baseText.caption.fontFamily, fontSize: 13, color: colors.gray },
});
