// src/components/ui/Button.tsx — design system buttons.
//   variant: "dark" (SAVE) | "white" (CONTINUE, OKAY) | "rose" (UNDO) | "outline" (END WALK on dark)
//   size:    "regular" | "compact"
// All corners use radius.control (2 px). Disabled = 40% opacity.

import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { colors, radius, text } from "../../constants/theme";

type Props = {
  label: string;
  onPress?: () => void;
  variant?: "dark" | "white" | "rose" | "outline";
  size?: "regular" | "compact";
  icon?: "undo";
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
};

const look = {
  dark: { bg: colors.brown, fg: colors.white, border: colors.brown },
  white: { bg: colors.white, fg: colors.ink, border: colors.ink },
  rose: { bg: colors.rose, fg: colors.white, border: colors.rose },
  outline: { bg: "transparent", fg: colors.white, border: colors.white },
} as const;

export default function Button({
  label, onPress, variant = "dark", size = "regular", icon, disabled, style,
}: Props) {
  const l = look[variant];
  const compact = size === "compact";
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      hitSlop={compact ? 6 : 0}
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor: l.bg, borderColor: l.border,
          height: compact ? 34 : 44, paddingHorizontal: compact ? 18 : 24,
          opacity: disabled ? 0.4 : pressed ? 0.85 : 1,
        },
        style,
      ]}
    >
      <View style={styles.row}>
        {icon === "undo" && <Ionicons name="arrow-undo" size={compact ? 12 : 14} color={l.fg} />}
        <Text style={[compact ? text.buttonCompact : text.button, { color: l.fg }]}>{label}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { borderRadius: radius.control, borderWidth: 1.5, alignItems: "center", justifyContent: "center" },
  row: { flexDirection: "row", alignItems: "center", gap: 6 },
});
