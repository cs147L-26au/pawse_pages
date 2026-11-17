import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, fonts } from "../constants/theme";

type Option<T extends string> = {
  value: T;
  /** A string (rendered in the default caps style) or a custom renderer. */
  label: string | ((selected: boolean) => ReactNode);
  accessibilityLabel?: string;
};

type Props<T extends string> = {
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
  segmentWidth: number;
};

const INSET = 3;
const HEIGHT = 43.5;

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  segmentWidth,
}: Props<T>) {
  return (
    <View style={styles.container} accessibilityRole="radiogroup">
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            accessibilityLabel={o.accessibilityLabel}
            style={[styles.segment, { width: segmentWidth }, selected && styles.selected]}
          >
            {typeof o.label === "string" ? (
              <Text style={[styles.text, selected && styles.selectedText]}>{o.label}</Text>
            ) : (
              o.label(selected)
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    height: HEIGHT,
    padding: INSET,
    borderRadius: 9,
    backgroundColor: colors.segment,
  },
  segment: { alignItems: "center", justifyContent: "center", borderRadius: 6 },
  selected: { backgroundColor: colors.brown },
  text: {
    fontFamily: fonts.sansBold,
    fontSize: 12,
    letterSpacing: 0.6,
    color: colors.brown,
  },
  selectedText: { color: colors.white },
});
