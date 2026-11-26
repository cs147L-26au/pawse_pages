// src/app/landing.tsx — the landing screen (front cover): a label-free map of
// where you are, Settings / Pages buttons, PREFERENCES, and the big GO card.
// Styling comes from src/constants/theme.ts.

import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import ComingSoonPopup from "../components/ComingSoonPopup";
import OnboardingPopup from "../components/OnboardingPopup";
import CoverMap from "../components/CoverMap";
import { DevButton } from "../components/DevButton";
import { HARDCODED_WALK } from "../config/routes";
import { colors, fonts } from "../constants/theme";
import { createWalk } from "../lib/db";
import { displayCapsOffset } from "../lib/fontMetrics";
import { usePairedCode } from "../lib/pairing";
import { setActiveWalkId } from "../lib/sync";
import { useWalkSession } from "../state/walkSession";

export default function LandingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { dispatch } = useWalkSession();
  const [starting, setStarting] = useState(false);
  const [comingSoon, setComingSoon] = useState<string | null>(null); // unbuilt page tapped
  const pairCode = usePairedCode(); // set from the dev menu's "Pair phones"

  // Fresh walk session on BOTH phones ("reset" is synced), then open the map.
  // walkId = where sync.ts records progress (null = this walk isn't saved).
  const openWalk = (walkId: string | null) => {
    setActiveWalkId(walkId);
    dispatch({ type: "reset", at: Date.now() });
    router.push("/walk");
  };

  const onGo = () => {
    if (pairCode) return startWalk(pairCode);
    Alert.alert(
      "Right screen not paired",
      "Pair with the other phone from the dev menu so it can follow along with your walk.",
      [
        { text: "Go to dev menu", onPress: () => router.dismissTo("/") },
        { text: "Walk without it", onPress: () => startWalk(null) },
      ],
    );
  };

  // GO: create the walk in Supabase (tagged with the pair code, which is what
  // tells the paired right phone to open its reflect page), then open the walk.
  const startWalk = async (code: string | null) => {
    if (starting) return;
    setStarting(true);
    try {
      const walkId = await createWalk({
        plannedMinutes: HARDCODED_WALK.plannedMinutes,
        walkType: HARDCODED_WALK.walkType,
        pairCode: code ?? undefined,
      });
      openWalk(walkId);
    } catch (e) {
      console.warn("[supabase] createWalk failed", e);
      Alert.alert(
        "Couldn't save your walk",
        "Check your internet connection. You can still walk, but this one won't be saved.",
        [
          { text: "Cancel", style: "cancel" },
          { text: "Walk anyway", onPress: () => openWalk(null) },
        ],
      );
    } finally {
      setStarting(false);
    }
  };

  return (
    <View style={styles.background}>
      <CoverMap />
      <View
        style={[
          styles.container,
          { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 40 },
        ]}
      >
        <View style={styles.topRow}>
          <Pressable
            onPress={() => router.push("/settings")}
            style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="Settings"
          >
            <Feather name="settings" size={28} color={colors.white} />
          </Pressable>

          {/* Dev-only: the header is hidden on this screen, so this is the way back. */}
          <DevButton label="Dev menu" onPress={() => router.dismissTo("/")} />

          {/* TODO(sprint 2): open Pages */}
          <Pressable
            onPress={() => setComingSoon("Your Pages")}
            style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="Pages"
          >
            <Feather name="file" size={28} color={colors.white} />
          </Pressable>
        </View>

        <View style={styles.bottom}>
          {/* TODO(sprint 2): open preferences */}
          <Pressable
            onPress={() => setComingSoon("Preferences")}
            style={({ pressed }) => [styles.preferences, pressed && styles.pressed]}
            accessibilityRole="button"
          >
            <Text style={styles.preferencesText}>PREFERENCES</Text>
          </Pressable>

          <Pressable
            onPress={onGo}
            disabled={starting}
            style={({ pressed }) => [styles.goCard, (pressed || starting) && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="Go: start your walk"
            accessibilityState={{ busy: starting, disabled: starting }}
          >
            <Text style={styles.goText}>GO</Text>
          </Pressable>
        </View>
      </View>
      {comingSoon && <ComingSoonPopup feature={comingSoon} onClose={() => setComingSoon(null)} />}
      <OnboardingPopup />
    </View>
  );
}

const GO_FONT_SIZE = 160;

const shadow = {
  shadowColor: "#000000",
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 0.25,
  shadowRadius: 12,
  elevation: 8,
};

const styles = StyleSheet.create({
  background: { flex: 1, backgroundColor: colors.cream },
  container: { flex: 1, justifyContent: "space-between" },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
  },
  iconButton: {
    width: 63,
    height: 63,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.brown,
    ...shadow,
  },
  bottom: { alignItems: "center", paddingHorizontal: 30 },
  preferences: {
    width: 242,
    height: 69,
    borderRadius: 3,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.brown,
    marginBottom: 28,
    ...shadow,
    shadowOpacity: 0.15,
    shadowRadius: 6,
  },
  preferencesText: {
    fontFamily: fonts.sansBold,
    fontSize: 24,
    letterSpacing: 1,
    color: colors.white,
  },
  goCard: {
    alignSelf: "stretch",
    height: 225,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.white,
    ...shadow,
  },
  goText: {
    fontFamily: fonts.serif,
    fontSize: GO_FONT_SIZE,
    color: colors.brown,
    // No lineHeight: on iOS a custom lineHeight pushes glyphs toward the bottom.
    includeFontPadding: false, // Android: use the same line box as iOS
    textAlignVertical: "center",
    transform: [{ translateY: displayCapsOffset(GO_FONT_SIZE) }],
  },
  pressed: { opacity: 0.8 },
});
