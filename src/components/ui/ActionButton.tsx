// src/components/ui/ActionButton.tsx — design system "action" button: the
// Home PREFERENCES button's look (brown, white Sen-Bold label, radius 3, soft
// shadow). Used for PREFERENCES and the Preferences sheet (-5, +5, <, >, BACK,
// SAVE). Pass a `label` or an `icon`; the caller sets width/height via `style`.
//   size: "regular" (20) | "large" (24, Home PREFERENCES)
// Disabled = 40% opacity.

import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from "react-native";

import { colors, opacity, radius, shadow } from "../../constants/theme";
import { useText } from "../../lib/textSize";

type Props = {
  label?: string;
  icon?: ReactNode;
  onPress?: () => void;
  disabled?: boolean;
  size?: "regular" | "large";
  /** Required when the button shows only an icon or a terse label like "-5". */
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

export default function ActionButton({
  label, icon, onPress, disabled, size = "regular", accessibilityLabel, style,
}: Props) {
  const text = useText();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [
        styles.base,
        !disabled && shadow.action,
        { opacity: disabled ? opacity.disabled : pressed ? 0.8 : 1 },
        style,
      ]}
    >
      {/* Labels follow the text-size setting but shrink to fit their fixed-size button */}
      {icon ?? (
        <Text style={size === "large" ? text.actionLarge : text.action} numberOfLines={1} adjustsFontSizeToFit>
          {label}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.action,
    backgroundColor: colors.brown,
    alignItems: "center",
    justifyContent: "center",
  },
});
