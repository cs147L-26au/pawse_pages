// src/app/walk.tsx — the during-walk screen (left screen of the booklet)
// Map + footer + checkpoint arrival. Database calls are tagged TODO(supabase)
// for Andy to wire up through lib/db.ts.

import { useRef } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";

import { HARDCODED_WALK } from "../config/routes";
import { formatMiles } from "../lib/geo";
import { useWalkTracker } from "../hooks/useWalkTracker";
import { useCountdown } from "../hooks/useCountdown";
import WalkMap from "../components/WalkMap";
import WalkFooter from "../components/WalkFooter";

const BROWN = "#423531";

export default function WalkScreen() {
  const { route, plannedMinutes, walkType } = HARDCODED_WALK;
  const startedAt = useRef(Date.now()).current;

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
        <ActivityIndicator color={BROWN} />
        <Text style={styles.msg}>Finding your location…</Text>
      </View>
    );
  }

  if (status === "denied" || status === "error" || !current) {
    return (
      <View style={styles.center}>
        <Text style={styles.msg}>
          {status === "denied"
            ? "Location is off. Turn it on in Settings so Pawse & Pages can follow your walk."
            : "We couldn't find your location. Step outside or try again in a moment."}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <WalkMap route={route} walked={walked} reachedCount={reachedCount} center={current} />

      {/* End walk (X) — TODO: show the "End your walk?" confirmation first */}
      <Pressable style={styles.close} accessibilityRole="button" accessibilityLabel="End walk">
        <Text style={styles.closeText}>✕</Text>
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
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, padding: 24 },
  msg: { color: BROWN, textAlign: "center", fontSize: 15 },
  close: {
    position: "absolute", top: 60, left: 16, width: 52, height: 52, borderRadius: 26,
    backgroundColor: BROWN, alignItems: "center", justifyContent: "center",
  },
  closeText: { color: "#fff", fontSize: 22, fontWeight: "700" },
});
