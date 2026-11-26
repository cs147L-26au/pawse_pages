// src/app/blank.tsx — the right screen's empty/blank page (journal background).
// Listens for GO on the paired left phone (pair code is shown on the dev
// menu): when a new walk with this phone's code appears in Supabase, it opens
// the reflect page. From then on the two phones stay in step through the
// shared walk session (src/state/walkSession.tsx + src/lib/sync.ts).
// It also opens the Past Pages reflections list when the left phone opens
// Past Pages (src/state/pastPages.ts).

import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect } from "react";
import { ImageBackground, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { DevButton } from "../components/DevButton";
import { colors, space } from "../constants/theme";
import { onNewWalk } from "../lib/db";
import { useMyPairCode } from "../lib/pairing";
import { setActiveWalkId, subscribeSignals } from "../lib/sync";
import { followPastPages } from "../state/pastPages";

export default function BlankScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const pairCode = useMyPairCode();

  // Only listen while this screen is showing, so coming back here later
  // doesn't stack up listeners or open the reflect page twice.
  useFocusEffect(
    useCallback(
      () =>
        onNewWalk(pairCode, (walk) => {
          setActiveWalkId(walk.id); // reflections saved here go to this walk
          router.push("/reflect");
        }),
      [pairCode, router],
    ),
  );

  // Left phone opened Past Pages → show the reflections here.
  useFocusEffect(
    useCallback(() => followPastPages({ open: () => router.push("/past-pages-list") }), [router]),
  );

  // Left phone tapped DONE on the walk summary → come back to this blank page.
  // This screen stays mounted underneath /reflect, so it can listen the whole
  // time (useEffect, not useFocusEffect).
  useEffect(
    () =>
      subscribeSignals((signal) => {
        if (signal === "walkClosed") router.dismissTo("/blank");
      }),
    [router],
  );

  return (
    <ImageBackground
      source={require("../../assets/blank-bg.png")}
      style={styles.background}
      resizeMode="cover"
      accessibilityLabel="Blank page, waiting for the walk to start"
    >
      {/* Dev-only: swipe-back is off, so this is the way back. */}
      <DevButton
        label="Dev menu"
        onPress={() => router.dismissTo("/")}
        style={{ position: "absolute", top: insets.top + space.md }}
      />
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  background: { flex: 1, alignItems: "center", backgroundColor: colors.cream },
});
