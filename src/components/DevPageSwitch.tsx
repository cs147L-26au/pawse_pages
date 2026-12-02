// src/components/DevPageSwitch.tsx — DEV ONLY. On one phone, jump between the
// left screen (/walk) and the right page (/reflect). In the real booklet each
// phone shows one side and Supabase keeps them in sync, so this hides in builds.

import { Pressable, StyleSheet, Text } from "react-native";
import { router } from "expo-router";

import { colors, radius, text } from "../constants/theme";
import { useSyncStatus } from "../lib/sync";

export default function DevPageSwitch({ to, style }: { to: "/walk" | "/reflect"; style?: object }) {
  // Only for one-phone testing: once two phones are paired, each shows its own side.
  const paired = useSyncStatus().peer;
  if (!__DEV__ || paired) return null;
  return (
    <Pressable
      onPress={() => {
        // Keep the left screen mounted underneath so GPS tracking keeps running.
        if (to === "/reflect") router.push("/reflect");
        else if (router.canGoBack()) router.back();
        else router.replace("/walk");
      }}
      accessibilityRole="button"
      accessibilityLabel={to === "/reflect" ? "Developer: show right page" : "Developer: show left screen"}
      style={[styles.pill, style]}
    >
      <Text style={[text.overline, { color: colors.white }]}>{to === "/reflect" ? "Right page ›" : "‹ Left screen"}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    position: "absolute", backgroundColor: "rgba(31,24,22,0.7)", borderRadius: radius.round,
    paddingVertical: 6, paddingHorizontal: 10,
  },
});
