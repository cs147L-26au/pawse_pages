// src/app/preferences.tsx — Preferences (left phone), opened from Home's
// PREFERENCES button. Stub: filled in with the bottom sheet next.

import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";

import CoverMap from "../components/CoverMap";
import ActionButton from "../components/ui/ActionButton";
import { colors } from "../constants/theme";

export default function PreferencesScreen() {
  const router = useRouter();
  return (
    <View style={styles.background}>
      <CoverMap />
      <ActionButton label="BACK" onPress={() => router.back()} style={styles.back} />
    </View>
  );
}

const styles = StyleSheet.create({
  background: { flex: 1, backgroundColor: colors.cream, justifyContent: "flex-end", padding: 30 },
  back: { width: 86, height: 46 },
});
