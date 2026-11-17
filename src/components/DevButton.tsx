// src/components/DevButton.tsx
// Temporary navigation for development only — not part of the design.

import { Feather } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, type ViewStyle } from "react-native";

import { colors, fonts, radius } from "../constants/theme";

export function DevButton({
  label,
  onPress,
  direction = "back",
  style,
}: {
  label: string;
  onPress: () => void;
  direction?: "back" | "forward";
  style?: ViewStyle;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.button, style, pressed && { opacity: 0.8 }]}
    >
      {direction === "back" && <Feather name="chevron-left" size={14} color={colors.white} />}
      <Text style={styles.text}>{label}</Text>
      {direction === "forward" && <Feather name="chevron-right" size={14} color={colors.white} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "center",
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: radius.round,
    backgroundColor: "rgba(0, 0, 0, 0.35)",
  },
  text: { fontFamily: fonts.sansBold, fontSize: 12, color: colors.white },
});
