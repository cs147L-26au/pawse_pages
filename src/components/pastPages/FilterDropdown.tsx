// src/components/pastPages/FilterDropdown.tsx — a Past Pages filter (Date,
// Type) on the left phone: a white trigger ("Date   All ⌄") that opens a
// two-column grid of options below it. The trigger turns brown while a
// filter other than "All" is chosen. Styling: theme tokens only (radius
// .control = "Past Pages filter triggers").

import { Feather } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, fonts, radius, shadow, space } from "../../constants/theme";
import { useText } from "../../lib/textSize";

type Option<T extends string> = { id: T; label: string };

type Props<T extends string> = {
  label: string; // "Date", "Type"
  options: Option<T>[];
  value: T;
  open: boolean;
  onToggle: () => void;
  onSelect: (id: T) => void;
};

export default function FilterDropdown<T extends string>({ label, options, value, open, onToggle, onSelect }: Props<T>) {
  const text = useText();
  const current = options.find((o) => o.id === value) ?? options[0];
  const active = current.id !== options[0].id; // options[0] is "All"
  const fg = active ? colors.white : colors.ink;

  return (
    <View style={styles.wrap}>
      <Pressable
        onPress={onToggle}
        accessibilityRole="button"
        accessibilityLabel={`${label} filter: ${current.label}`}
        accessibilityState={{ expanded: open }}
        style={({ pressed }) => [styles.trigger, active && styles.triggerActive, pressed && styles.pressed]}
      >
        <Text style={[text.title, { color: fg }]} numberOfLines={1}>{label}</Text>
        <View style={styles.value}>
          <Text style={[text.caption, { color: fg }]} numberOfLines={1}>{current.label}</Text>
          <Feather name={open ? "chevron-up" : "chevron-down"} size={18} color={fg} />
        </View>
      </Pressable>

      {open && (
        <View style={styles.grid} accessibilityRole="radiogroup" accessibilityLabel={`${label} options`}>
          {options.map((o) => {
            const selected = o.id === value;
            return (
              <Pressable
                key={o.id}
                onPress={() => onSelect(o.id)}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                style={({ pressed }) => [styles.option, selected && styles.optionSelected, pressed && styles.pressed]}
              >
                <Text
                  style={[text.label, { color: selected ? colors.white : colors.ink, fontFamily: selected ? fonts.sansBold : fonts.sans }]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  {o.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.md },
  trigger: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.sm,
    minHeight: 56,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    borderRadius: radius.control,
    backgroundColor: colors.white,
    ...shadow.control,
  },
  triggerActive: { backgroundColor: colors.brown },
  value: { flexDirection: "row", alignItems: "center", gap: space.sm, flexShrink: 1 },
  // Two per row; an odd last option keeps its column width (left-aligned).
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: space.sm },
  option: {
    width: "48%",
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: space.sm,
    borderRadius: radius.control,
    backgroundColor: colors.white,
    ...shadow.control,
  },
  optionSelected: { backgroundColor: colors.brown },
  pressed: { opacity: 0.8 },
});
