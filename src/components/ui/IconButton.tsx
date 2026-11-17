// src/components/ui/IconButton.tsx — design system icon buttons.
//   kind "close": big brown circle with ✕ (left screen)
//   kind "help":  big brown circle with ? (left screen)
//   kind "helpOutline": small outlined ? (right page header)

import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { colors, fonts, radius, size, text } from "../../constants/theme";

type Props = {
  kind: "close" | "help" | "helpOutline";
  onPress?: () => void;
  accessibilityLabel: string;
  style?: StyleProp<ViewStyle>;
};

export default function IconButton({ kind, onPress, accessibilityLabel, style }: Props) {
  if (kind === "helpOutline") {
    return (
      <Pressable
        onPress={onPress} hitSlop={10} accessibilityRole="button" accessibilityLabel={accessibilityLabel}
        style={[styles.outline, style]}
      >
        <Text style={styles.outlineMark}>?</Text>
      </Pressable>
    );
  }
  return (
    <Pressable
      onPress={onPress} accessibilityRole="button" accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [styles.circle, { opacity: pressed ? 0.85 : 1 }, style]}
    >
      {kind === "close"
        ? <Ionicons name="close" size={34} color={colors.white} />
        : <Text style={text.helpMark}>?</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  circle: {
    width: size.iconButton, height: size.iconButton, borderRadius: radius.round,
    backgroundColor: colors.brown, alignItems: "center", justifyContent: "center",
  },
  outline: {
    width: size.helpOutline, height: size.helpOutline, borderRadius: radius.round,
    borderWidth: 1.5, borderColor: colors.ink, alignItems: "center", justifyContent: "center",
  },
  outlineMark: { fontFamily: fonts.serif, fontSize: 14, color: colors.ink },
});
