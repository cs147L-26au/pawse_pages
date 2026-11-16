// src/app/walk.tsx — the during-walk screen (left screen of the booklet)
// Map + top buttons + footer + checkpoint arrival.
// Styling comes from src/constants/theme.ts. Database calls are tagged
// TODO(supabase) for Andy to wire up through lib/db.ts.

import { useRef, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { HARDCODED_WALK } from "../config/routes";
import { colors, radius, size, space, text } from "../constants/theme";
import { formatMiles } from "../lib/geo";
import { useWalkTracker } from "../hooks/useWalkTracker";
import { useCountdown } from "../hooks/useCountdown";
import WalkMap from "../components/WalkMap";
import WalkFooter from "../components/WalkFooter";

export default function WalkScreen() {
  const { route, plannedMinutes, walkType } = HARDCODED_WALK;
  const startedAt = useRef(Date.now()).current;
  const insets = useSafeAreaInsets();
  const [soundOn, setSoundOn] = useState(true);

  // TODO(supabase): use the real walk id from createWalk() (Andy's GO button)
  const walkId = "demo-walk";

  const { status, current, walked, distance, reachedCount, skipToNext } = useWalkTracker(
    route.checkpoints,
    (checkpoint, index) => {
      // TODO(supabase): updateWalk(walkId, { status: "at_checkpoint", current_checkpoint: checkpoint.id, checkpoints_reached: index + 1, distance_m: distance })
      console.log("[supabase] updateWalk", walkId, {
        status: "at_checkpoint",
        current_checkpoint: checkpoint.id,
        checkpoints_reached: index + 1,
      });
      // TODO: open the checkpoint letters pop-up here
      if (index === route.checkpoints.length - 1) {
        // TODO(supabase): updateWalk(walkId, { status: "finished", ended_at, path: walked })
        console.log("[supabase] updateWalk", walkId, { status: "finished" });
      }
    },
  );

  const minutesLeft = useCountdown(plannedMinutes, startedAt);

  if (status === "loading") {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.brown} />
        <Text style={text.body}>Finding your location…</Text>
      </View>
    );
  }

  if (status === "denied" || status === "error" || !current) {
    return (
      <View style={styles.center}>
        <Text style={[text.body, { textAlign: "center" }]}>
          {status === "denied"
            ? "Location is off. Turn it on in Settings so Pawse & Pages can follow your walk."
            : "We couldn't find your location. Step outside or try again in a moment."}
        </Text>
      </View>
    );
  }

  const top = insets.top + space.sm;

  return (
    <View style={styles.screen}>
      <WalkMap route={route} walked={walked} reachedCount={reachedCount} center={current} />

      {/* ✕ End walk — TODO: show the "End your walk?" confirmation first */}
      <Pressable
        style={[styles.circleButton, { top, left: space.lg }]}
        accessibilityRole="button"
        accessibilityLabel="End walk"
      >
        <Ionicons name="close" size={32} color={colors.white} />
      </Pressable>

      {/* 🔊 Spoken directions on/off — TODO: hook up expo-speech (Sprint 2) */}
      <Pressable
        style={[styles.soundButton, { top, right: space.lg }]}
        onPress={() => setSoundOn((on) => !on)}
        accessibilityRole="switch"
        accessibilityState={{ checked: soundOn }}
        accessibilityLabel="Spoken directions"
        hitSlop={8}
      >
        <Ionicons name={soundOn ? "volume-high" : "volume-mute"} size={40} color={colors.brown} />
      </Pressable>

      {/* ? Help — TODO: open the help sheet */}
      <Pressable
        style={[styles.circleButton, { top: top + size.iconButton + space.md, right: space.lg }]}
        accessibilityRole="button"
        accessibilityLabel="Help"
      >
        <Text style={text.helpMark}>?</Text>
      </Pressable>

      <WalkFooter
        checkpointIds={route.checkpoints.map((c) => c.id)}
        reachedCount={reachedCount}
        minutesLeft={minutesLeft}
        pace={walkType.toLowerCase()}
        walkedLabel={formatMiles(distance)}
        onDemoSkip={skipToNext}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  center: {
    flex: 1, alignItems: "center", justifyContent: "center",
    gap: space.md, padding: space.xl, backgroundColor: colors.cream,
  },
  circleButton: {
    position: "absolute",
    width: size.iconButton, height: size.iconButton, borderRadius: radius.round,
    backgroundColor: colors.brown, alignItems: "center", justifyContent: "center",
  },
  soundButton: {
    position: "absolute",
    width: size.iconButton, height: size.iconButton,
    alignItems: "center", justifyContent: "center",
  },
});
