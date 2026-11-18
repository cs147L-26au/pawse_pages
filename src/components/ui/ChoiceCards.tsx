// src/components/ui/ChoiceCards.tsx — DRAW / SPEAK choice cards.
// "large" = How do you want to reflect?   "small" = Add another reflection?
// White, 2 px brown outline, 8 corners.

import { Pressable, StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";

import { colors, opacity, radius, space, text as baseText } from "../../constants/theme";
import { useText } from "../../lib/textSize";

type Props = {
  size?: "large" | "small";
  disabled?: boolean;
  onPick: (mode: "draw" | "speak") => void;
};

export default function ChoiceCards({ size = "large", disabled, onPick }: Props) {
  const text = useText();
  const large = size === "large";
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
            { minHeight: large ? 144 : 92, gap: large ? 16 : 12, opacity: disabled ? opacity.disabled : pressed ? 0.85 : 1 },
          ]}
        >
          <Feather name={mode === "draw" ? "edit-2" : "mic"} size={20} color={colors.ink} />
          <Text style={[text.overline, { fontSize: 12 }]}>{mode === "draw" ? "Draw" : "Speak"}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: space.md },
  card: {
    flex: 1, backgroundColor: colors.white, borderWidth: 2, borderColor: colors.brown,
    borderRadius: radius.card, alignItems: "center", justifyContent: "center",
  },
});
