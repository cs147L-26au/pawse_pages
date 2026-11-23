// src/app/preferences.tsx — Preferences (left phone), opened from Home's
// PREFERENCES button. The blurred cover map sits behind a bottom sheet
// (src/components/preferences/PreferencesSheet.tsx). BACK leaves without
// saving; SAVE stores the choices, then returns Home. Loading/saving goes
// through src/lib/preferences.ts. The live, draggable map comes later.

import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import CoverMap from "../components/CoverMap";
import PreferencesSheet from "../components/preferences/PreferencesSheet";
import { DEFAULT_PREFERENCES, type Preferences } from "../config/preferences";
import { colors } from "../constants/theme";

export default function PreferencesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState<Preferences>(DEFAULT_PREFERENCES);

  return (
    <View style={styles.background}>
      <CoverMap />
      <PreferencesSheet
        value={draft}
        onChange={setDraft}
        onBack={() => router.back()}
        onSave={() => router.back()}
        saving={false}
        bottomInset={insets.bottom}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  background: { flex: 1, backgroundColor: colors.cream },
});
