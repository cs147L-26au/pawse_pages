// src/components/ui/ChoiceCards.tsx — DRAW / SPEAK choice cards (large + small).

import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { colors, radius, space, text } from "../../constants/theme";

type Props = {
  size?: "large" | "small";
  disabled?: boolean;
  onPick: (mode: "draw" | "speak") => void;
};

export default function ChoiceCards({ size = "large", disabled, onPick }: Props) {
  const h = size === "large" ? 116 : 72;
  return (
    <View style={styles.row}>
      {(["draw", "speak"] as const).map((mode) => (
        <Pressable
          key={mode}
          onPress={() => onPick(mode)}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel={mode === "draw" ? "Draw a reflection" : "Speak a reflection"}
          accessibilityState={{ disabled: !!disabled }}
          style={({ pressed }) => [
            styles.card,
            { height: h, gap: size === "large" ? 14 : 8, opacity: disabled ? 0.4 : pressed ? 0.85 : 1 },
          ]}
        >
          <Ionicons name={mode === "draw" ? "pencil-outline" : "mic-outline"} size={size === "large" ? 22 : 18} color={colors.ink} />
          <Text style={[text.buttonCompact, { color: colors.ink, fontSize: 10 }]}>{mode === "draw" ? "Draw" : "Speak"}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: space.md },
  card: {
    flex: 1, backgroundColor: colors.white, borderWidth: 1.5, borderColor: colors.ink,
    borderRadius: radius.control, alignItems: "center", justifyContent: "center",
  },
});
