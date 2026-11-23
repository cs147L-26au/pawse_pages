// src/app/preferences.tsx — Preferences (left phone), opened from Home's
// PREFERENCES button. The blurred cover map sits behind a bottom sheet
// (src/components/preferences/PreferencesSheet.tsx). BACK leaves without
// saving; SAVE stores the choices, then returns Home. Loading/saving goes
// through src/lib/preferences.ts. The live, draggable map comes later.

import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import CoverMap from "../components/CoverMap";
import PreferencesSheet from "../components/preferences/PreferencesSheet";
import { DEFAULT_PREFERENCES, type Preferences } from "../config/preferences";
import { colors } from "../constants/theme";
import { getSyncCode } from "../lib/pairing";
import { loadPreferences, storePreferences } from "../lib/preferences";

export default function PreferencesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  // Preferences are kept per pair code. An unpaired left phone uses its own
  // session code, so its preferences only last until a full app reload.
  const [pairCode] = useState(getSyncCode);
  const [draft, setDraft] = useState<Preferences>(DEFAULT_PREFERENCES);
  const [loaded, setLoaded] = useState(false); // sheet waits, so a late load can't overwrite edits
  const [saving, setSaving] = useState(false);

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
      <CoverMap />
      {loaded ? (
        <PreferencesSheet
          value={draft}
          onChange={setDraft}
          onBack={() => router.back()}
          onSave={onSave}
          saving={saving}
          bottomInset={insets.bottom}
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
