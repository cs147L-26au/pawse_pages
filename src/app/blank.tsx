// src/app/blank.tsx — the right screen's empty/blank page (journal background).
// Listens for GO on the paired left phone (pair code is shown on the dev
// menu): when a new walk with this phone's code appears in Supabase, it opens
// the reflection screen.

import { useFocusEffect, useRouter } from "expo-router";
import { useCallback } from "react";
import { ImageBackground, StyleSheet } from "react-native";

import { colors } from "../constants/theme";
import { onNewWalk } from "../lib/db";
import { useMyPairCode } from "../lib/pairing";

export default function BlankScreen() {
  const router = useRouter();
  const pairCode = useMyPairCode();

  // Only listen while this screen is showing, so coming back here later
  // doesn't stack up listeners or open the reflection screen twice.
  // To open a different reflection screen, change the pathname below; it
  // receives the walk id as the `walkId` route param (see app/reflect.tsx).
  useFocusEffect(
    useCallback(
      () =>
        onNewWalk(pairCode, (walk) =>
          router.push({ pathname: "/reflect", params: { walkId: walk.id } }),
        ),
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
