// src/app/walk.tsx — the during-walk screen (left screen of the booklet)
// Map + top buttons + footer + checkpoint arrival.
// Styling comes from src/constants/theme.ts. Database calls go through
// lib/db.ts (updateWalk); the paired right phone sees each save live.

import { useRef, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { HARDCODED_WALK } from "../config/routes";
import { colors, radius, size, space, text } from "../constants/theme";
import { updateWalk, type WalkChanges } from "../lib/db";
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

  // Walk id from createWalk() on the landing screen's GO button. Missing if the
  // walk couldn't be saved (or you opened /walk from the dev menu): then the
  // walk still works, it just isn't saved.
  const { walkId } = useLocalSearchParams<{ walkId?: string }>();

  // Save to Supabase without blocking the walk if the network is flaky.
  const save = (changes: WalkChanges) => {
    if (!walkId) return;
    updateWalk(walkId, changes).catch((e) => console.warn("[supabase] updateWalk failed", e));
  };

  const { status, current, walked, distance, reachedCount, skipToNext } = useWalkTracker(
    route.checkpoints,
    (checkpoint, index) => {
      const isLast = index === route.checkpoints.length - 1;
      save({
        // The DB stores checkpoints as numbers: A = 1, B = 2, …
        current_checkpoint: index + 1,
        checkpoints_reached: index + 1,
        distance_m: Math.round(distance),
        ...(isLast
          ? {
              // ended_at is filled in by updateWalk()
              status: "finished",
              path: walked.map((p) => ({ lat: p.latitude, lng: p.longitude })),
            }
          : { status: "at_checkpoint" }),
      });
      // TODO: open the checkpoint letters pop-up here. (The save above already
      // tells the right phone's Reflect screen which checkpoint was reached.)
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
