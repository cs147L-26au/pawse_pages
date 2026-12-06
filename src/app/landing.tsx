// src/app/landing.tsx — the landing screen (front cover): a label-free map of
// where you are, Settings / Past Pages buttons, PREFERENCES, and the big GO card.
// GO plans the walk from the saved Preferences (src/lib/walkPlan.ts).
// Styling comes from src/constants/theme.ts.

import { Feather } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, Animated, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import CoverMap from "../components/CoverMap";
import OnboardingPopup from "../components/OnboardingPopup";
import { DevButton } from "../components/DevButton";
import ActionButton from "../components/ui/ActionButton";
import { usePressScale } from "../components/ui/Motion";
import { DEFAULT_PREFERENCES, type Preferences } from "../config/preferences";
import { HARDCODED_WALK } from "../config/routes";
import { colors, fonts, space } from "../constants/theme";
import { createWalk, updateWalk } from "../lib/db";
import { displayCapsOffset } from "../lib/fontMetrics";
import { formatMinutes } from "../lib/formatTime";
import { getSyncCode, usePairedCode } from "../lib/pairing";
import { loadPreferences } from "../lib/preferences";
import * as haptics from "../lib/haptics";
import { setActiveWalkId } from "../lib/sync";
import { useText } from "../lib/textSize";
import {
  currentPosition,
  lookUpPlaces,
  planWalk,
  setPlannedWalk,
  toWalkCheckpoints,
  type PlannedWalk,
} from "../lib/walkPlan";
import { openPastPages } from "../state/pastPages";
import { useWalkSession } from "../state/walkSession";

export default function LandingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const text = useText();
  const goPress = usePressScale(0.97);
  const { dispatch } = useWalkSession();
  const [starting, setStarting] = useState(false);
  const pairCode = usePairedCode(); // set from the dev menu's "Pair phones"

  // What GO will plan (heuristic eval, severity 4: users couldn't tell what
  // they'd customized). Reloaded whenever the cover comes back into view,
  // e.g. after SAVE on Preferences.
  const [prefs, setPrefs] = useState<Preferences | null>(null);
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      loadPreferences(getSyncCode())
        .then((p) => alive && setPrefs(p ?? DEFAULT_PREFERENCES))
        .catch(() => alive && setPrefs(DEFAULT_PREFERENCES));
      return () => { alive = false; };
    }, [pairCode]),
  );
  const walkLine = prefs
    ? `${formatMinutes(prefs.plannedMinutes)} · ${prefs.walkType} · ${prefs.endsInLoop ? "Loop" : "One way"}`
    : null;

  // Fresh walk session on BOTH phones ("reset" is synced), then open the map.
  // walkId = where sync.ts records progress (null = this walk isn't saved).
  // plan = the route from Preferences (null = the hard-coded test route).
  const openWalk = (walkId: string | null, plan: PlannedWalk | null) => {
    setPlannedWalk(plan);
    setActiveWalkId(walkId);
    dispatch({ type: "reset", at: Date.now() });
    router.push("/walk");
  };

  // Long-press GO: ask first, then a random loop.
  const confirmRandom = () => {
    if (starting) return;
    haptics.tick();
    const minutes = formatMinutes(prefs?.plannedMinutes ?? DEFAULT_PREFERENCES.plannedMinutes);
    Alert.alert(
      "Take a random walk?",
      `We'll plan a ${minutes} loop in a surprise direction from where you are. Your saved preferences stay the same.`,
      [
        { text: "Cancel", style: "cancel" },
        { text: "Go", onPress: () => onGo(true) },
      ],
    );
  };

  // Tap GO: your saved Preferences (a random loop if nothing is saved).
  // Long-press GO: a random loop anyway, same length and walk type.
  const onGo = (random = false) => {
    if (pairCode) return startWalk(pairCode, random);
    Alert.alert(
      "Right screen not paired",
      "Pair with the other phone from the dev menu so it can follow along with your walk.",
      [
        { text: "Go to dev menu", onPress: () => router.dismissTo("/") },
        { text: "Walk without it", onPress: () => startWalk(null, random) },
      ],
    );
  };

  // GO: plan the walk from the saved Preferences (from where you are now),
  // create it in Supabase (tagged with the pair code, which is what tells the
  // paired right phone to open its reflect page), then open the walk.
  const startWalk = async (code: string | null, random = false) => {
    if (starting) return;
    setStarting(true);
    try {
      const here = await currentPosition();
      if (!here) {
        setStarting(false);
        Alert.alert(
          "We couldn't find your location",
          "Your walk is planned from where you are. Check that Location is on, or use the test route instead.",
          [
            { text: "Cancel", style: "cancel" },
            { text: "Use test route", onPress: () => createAndOpen(code, null) },
          ],
        );
        return;
      }
      // Nothing saved (or it can't be loaded): the defaults, in a random direction.
      const saved = await loadPreferences(getSyncCode()).catch((e) => {
        console.warn("[preferences] load failed at GO, using defaults", e);
        return null;
      });
      const plan = await planWalk(here, saved ?? DEFAULT_PREFERENCES, undefined, { random: random || !saved });
      await createAndOpen(code, plan);
    } catch (e) {
      console.warn("[walk] planning failed", e);
      setStarting(false);
      Alert.alert("Couldn't plan your walk", "Something went wrong. Try GO again, or use the test route.", [
        { text: "Cancel", style: "cancel" },
        { text: "Use test route", onPress: () => createAndOpen(code, null) },
      ]);
    }
  };

  const createAndOpen = async (code: string | null, plan: PlannedWalk | null) => {
    setStarting(true);
    const route = plan?.route ?? HARDCODED_WALK.route;
    const checkpoints = toWalkCheckpoints(route);
    try {
      const walkId = await createWalk({
        plannedMinutes: plan?.plannedMinutes ?? HARDCODED_WALK.plannedMinutes,
        walkType: plan?.walkType ?? HARDCODED_WALK.walkType,
        // Not paired (one-phone testing): this phone's own code, so the walk
        // still shows in this phone's Past Pages (getTesterSession).
        pairCode: code ?? getSyncCode(),
        checkpoints,
      });
      // Name each checkpoint after its street, for Past Pages. Runs in the
      // background so it doesn't hold up the walk.
      lookUpPlaces(checkpoints)
        .then((named) => updateWalk(walkId, { checkpoints: named }))
        .catch((e) => console.warn("[walk] saving place names failed", e));
      openWalk(walkId, plan);
    } catch (e) {
      console.warn("[supabase] createWalk failed", e);
      Alert.alert(
        "Couldn't save your walk",
        "Check your internet connection. You can still walk, but this one won't be saved.",
        [
          { text: "Cancel", style: "cancel" },
          { text: "Walk anyway", onPress: () => openWalk(null, plan) },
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

          {/* Pairing lives on the dev menu; once paired, the cover stays clean. */}
          {pairCode
            ? <View />
            : <DevButton label="Pair phones" onPress={() => router.dismissTo("/")} />}

          {/* Past Pages: opens on both phones (filters here, reflections on the right) */}
          <Pressable
            onPress={openPastPages}
            style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="Past pages"
          >
            <Feather name="file" size={28} color={colors.white} />
          </Pressable>
        </View>

        <View style={styles.bottom}>
          <ActionButton
            label="PREFERENCES"
            size="large"
            onPress={() => router.push("/preferences")}
            style={styles.preferences}
          />

          {/* Sinks a little while pressed, springs back on release */}
          <Animated.View style={[styles.goWrap, goPress.style]}>
            <Pressable
              onPress={() => onGo()}
              onLongPress={confirmRandom}
              delayLongPress={500}
              onPressIn={goPress.onPressIn}
              onPressOut={goPress.onPressOut}
              disabled={starting}
              style={({ pressed }) => [styles.goCard, (pressed || starting) && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel={walkLine ? `Go: start your ${walkLine.replace(/ · /g, ", ")} walk` : "Go: start your walk"}
              accessibilityHint="Long press for a random walk"
              accessibilityActions={[{ name: "longpress", label: "Random walk" }]}
              onAccessibilityAction={(e) => e.nativeEvent.actionName === "longpress" && confirmRandom()}
              accessibilityState={{ busy: starting, disabled: starting }}
            >
              <Text style={styles.goText}>GO</Text>
              {!starting && walkLine && (
                <Text style={[text.caption, styles.walkLine]} numberOfLines={1}>{walkLine.toUpperCase()}</Text>
              )}
              {starting && (
                <View style={styles.planning} accessibilityLiveRegion="polite">
                  <ActivityIndicator size="small" color={colors.gray} />
                  <Text style={text.caption}>Planning your walk…</Text>
                </View>
              )}
            </Pressable>
          </Animated.View>
        </View>
      </View>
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
  preferences: { width: 242, height: 69, marginBottom: 28 },
  goWrap: { alignSelf: "stretch" },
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
  planning: {
    position: "absolute",
    bottom: space.lg,
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
  },
  walkLine: { position: "absolute", bottom: space.lg, letterSpacing: 1.2, color: colors.gray },
  pressed: { opacity: 0.8 },
});
