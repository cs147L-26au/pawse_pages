// src/components/ui/IconButton.tsx — design system "Walk controls".
//   kind "close":       brown circle with ✕ (63 at walk start, 56 in progress)
//   kind "help":        brown circle with ? (map help)
//   kind "audio":       speaker icon on the map (spoken directions on/off)
//   kind "helpOutline": small outlined ? (right page header)

import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from "react-native";
import { Feather, Ionicons } from "@expo/vector-icons";

import { colors, fonts, radius, shadow, size, text as baseText } from "../../constants/theme";
import { useText } from "../../lib/textSize";

type Props = {
  kind: "close" | "help" | "audio" | "helpOutline";
  onPress?: () => void;
  accessibilityLabel: string;
  large?: boolean; // 63 instead of 56 (close at walk start)
  on?: boolean; // audio on/off
  style?: StyleProp<ViewStyle>;
};

export default function IconButton({ kind, onPress, accessibilityLabel, large, on = true, style }: Props) {
  const text = useText();
  if (kind === "helpOutline") {
    return (
      <Pressable onPress={onPress} hitSlop={10} accessibilityRole="button" accessibilityLabel={accessibilityLabel}
        style={[styles.outline, style]}>
        <Text style={styles.outlineMark}>?</Text>
      </Pressable>
    );
  }
  if (kind === "audio") {
    return (
      <Pressable onPress={onPress} hitSlop={8} accessibilityRole="switch" accessibilityState={{ checked: on }}
        accessibilityLabel={accessibilityLabel} style={[styles.audio, style]}>
        <Ionicons name={on ? "volume-high" : "volume-mute"} size={40} color={colors.ink} />
      </Pressable>
    );
  }
  const d = large ? size.iconButtonLarge : size.iconButton;
  return (
    <Pressable
      onPress={onPress} accessibilityRole="button" accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [styles.circle, shadow.control, { width: d, height: d, opacity: pressed ? 0.85 : 1 }, style]}
    >
      {kind === "close"
        ? <Feather name="x" size={large ? 30 : 26} color={colors.white} />
        : <Text style={text.helpMark}>?</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  circle: { borderRadius: radius.round, backgroundColor: colors.brown, alignItems: "center", justifyContent: "center" },
  audio: { width: size.iconButton, height: size.iconButton, alignItems: "center", justifyContent: "center" },
  outline: {
    width: size.helpOutline, height: size.helpOutline, borderRadius: radius.round,
    borderWidth: 1.5, borderColor: colors.ink, alignItems: "center", justifyContent: "center",
  },
  outlineMark: { fontFamily: fonts.serif, fontSize: 16, color: colors.ink },
});
