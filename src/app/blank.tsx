// src/app/blank.tsx — the right screen's empty/blank page (journal background).
// Listens for GO on the paired left phone (pair code is shown on the dev
// menu): when a new walk with this phone's code appears in Supabase, it opens
// the reflect page. From then on the two phones stay in step through the
// shared walk session (src/state/walkSession.tsx + src/lib/sync.ts).

import { useFocusEffect, useRouter } from "expo-router";
import { useCallback } from "react";
import { ImageBackground, StyleSheet } from "react-native";

import { colors } from "../constants/theme";
import { onNewWalk } from "../lib/db";
import { useMyPairCode } from "../lib/pairing";
import { setActiveWalkId } from "../lib/sync";

export default function BlankScreen() {
  const router = useRouter();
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

  return (
    <ImageBackground
      source={require("../../assets/blank-bg.png")}
      style={styles.background}
      resizeMode="cover"
      accessibilityLabel="Blank page, waiting for the walk to start"
    />
  );
}

const styles = StyleSheet.create({
  background: { flex: 1, backgroundColor: colors.cream },
});
