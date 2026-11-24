// src/app/preferences.tsx — Preferences (left phone), opened from Home's
// PREFERENCES button. A live map of the planned walk (src/components/
// PreferencesMap.tsx: paw, route, and a draggable end pin when the route
// doesn't loop) sits behind a bottom sheet (src/components/preferences/
// PreferencesSheet.tsx). Routes come from src/hooks/usePlannedRoute.ts; the
// end pin snaps to the allowed points (snapEnd). BACK leaves without saving;
// SAVE stores the choices, then returns Home. Loading/saving goes through
// src/lib/preferences.ts.

import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import PreferencesMap from "../components/PreferencesMap";
import PreferencesSheet from "../components/preferences/PreferencesSheet";
import { DEFAULT_PREFERENCES, type Preferences } from "../config/preferences";
import type { LatLng } from "../config/routes";
import { colors } from "../constants/theme";
import { useCurrentPosition } from "../hooks/useCurrentPosition";
import { useEndCandidates, useLoopPath, useWalkPath } from "../hooks/usePlannedRoute";
import { getSyncCode } from "../lib/pairing";
import { loadPreferences, storePreferences } from "../lib/preferences";
import { snapEnd } from "../lib/routePlanning";

const samePoint = (a: LatLng | null, b: LatLng | null) =>
  a === b || (!!a && !!b && a.latitude === b.latitude && a.longitude === b.longitude);

export default function PreferencesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  // Preferences are kept per pair code. An unpaired left phone uses its own
  // session code, so its preferences only last until a full app reload.
  const [pairCode] = useState(getSyncCode);
  const [draft, setDraft] = useState<Preferences>(DEFAULT_PREFERENCES);
  const [loaded, setLoaded] = useState(false); // sheet waits, so a late load can't overwrite edits
  const [saving, setSaving] = useState(false);
  const [hintsBottom, setHintsBottom] = useState(0); // map instructions' bottom edge; the sheet stops below it

  const { position, status } = useCurrentPosition();
  const candidates = useEndCandidates(position, draft.plannedMinutes, !draft.endsInLoop);
  const loopPath = useLoopPath(position, draft.plannedMinutes, draft.endsInLoop);
  const oneWay = useWalkPath(!draft.endsInLoop && position && draft.end ? [position, draft.end] : null);

  useEffect(() => {
    let cancelled = false;
    loadPreferences(pairCode)
      .then((saved) => {
        if (saved && !cancelled) setDraft(saved);
      })
      .catch((e) => console.warn("[preferences] load failed", e)) // keep the defaults
      .finally(() => {
        if (!cancelled) setLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, [pairCode]);

  // New allowed points (budget/start changed, loop turned off, saved end from
  // elsewhere): move the end to the nearest one, or toward north if none yet.
  // Skipped while the loop is on or there's no location, so the saved end stays.
  useEffect(() => {
    if (!loaded || !candidates || !position) return;
    setDraft((d) => {
      const next = snapEnd(d.end, candidates, position);
      return next && !samePoint(next, d.end) ? { ...d, end: next } : d;
    });
  }, [loaded, candidates, position]);

  const onDropEnd = (p: LatLng) =>
    setDraft((d) => ({ ...d, end: snapEnd(p, candidates ?? [], position!) ?? d.end }));

  const onSave = async () => {
    if (saving) return;
    setSaving(true);
    try {
      await storePreferences(pairCode, draft);
      router.back(); // stay "saving" so nothing can pop a second time during the fade
    } catch (e) {
      console.warn("[preferences] save failed", e);
      setSaving(false);
      Alert.alert("Couldn't save your preferences", "Check your internet connection and try again.");
    }
  };

  return (
    <View style={styles.background}>
      <PreferencesMap
        start={position}
        locationDenied={status === "denied"}
        path={draft.endsInLoop ? loopPath : oneWay}
        end={draft.endsInLoop ? null : draft.end}
        candidates={candidates}
        onDropEnd={onDropEnd}
        onHintsBottom={setHintsBottom}
      />
      {loaded ? (
        <PreferencesSheet
          value={draft}
          onChange={setDraft}
          onBack={() => router.back()}
          onSave={onSave}
          saving={saving}
          bottomInset={insets.bottom}
          maxTop={hintsBottom}
        />
      ) : (
        <ActivityIndicator size="large" color={colors.brown} style={styles.loading} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  background: { flex: 1, backgroundColor: colors.cream },
  loading: { flex: 1 },
});
