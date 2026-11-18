// src/components/ui/Button.tsx — design system buttons.
//   variant: "dark"    SAVE, CONTINUE WALKING (brown, white label)
//            "white"   OKAY, CONTINUE, VIEW REFLECTIONS (on dark pop-ups)
//            "rose"    UNDO (dark ink icon + label)
//            "outline" DONE / END WALK on dark pop-ups (white outline)
//   size:    "regular" | "compact"
// Compact actions use radius.control (2). Disabled = 40% opacity.

import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { colors, opacity, radius, shadow, text as baseText } from "../../constants/theme";
import { useText } from "../../lib/textSize";

type Props = {
  label: string;
  onPress?: () => void;
  variant?: "dark" | "white" | "rose" | "outline";
  size?: "regular" | "compact";
  icon?: "undo";
  disabled?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
};

const look = {
  dark: { bg: colors.brown, fg: colors.white, border: colors.brown },
  white: { bg: colors.white, fg: colors.ink, border: colors.white },
  rose: { bg: colors.rose, fg: colors.ink, border: colors.rose },
  outline: { bg: "transparent", fg: colors.white, border: colors.white },
} as const;

export default function Button({
  label, onPress, variant = "dark", size = "regular", icon, disabled, fullWidth, style,
}: Props) {
  const text = useText();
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
        variant === "dark" && !disabled && shadow.control,
        {
          backgroundColor: l.bg, borderColor: l.border,
          minHeight: compact ? 40 : 48, paddingHorizontal: compact ? 22 : 28,
          alignSelf: fullWidth ? "stretch" : "center",
          opacity: disabled ? opacity.disabled : pressed ? 0.85 : 1,
        },
        style,
      ]}
    >
      <View style={styles.row}>
        {icon === "undo" && <Ionicons name="arrow-undo-outline" size={16} color={l.fg} />}
        <Text style={[compact ? text.buttonCompact : text.button, { color: l.fg }]}>{label}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { borderRadius: radius.control, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
});
