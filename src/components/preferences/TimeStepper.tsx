// src/components/preferences/TimeStepper.tsx — TOTAL TIME (ESTIMATED):
//   [-5]  [ 15 / MIN ]  [+5]     limits and step come from MINUTES.
// The number rolls with a spring and a slight motion blur: +5 rolls up (the
// new number comes from below), -5 rolls down. MIN stays still.

import { memo, useCallback } from "react";
import { StyleSheet, Text, View } from "react-native";

import { MINUTES, stepMinutes } from "../../config/preferences";
import { colors } from "../../constants/theme";
import { useText } from "../../lib/textSize";
import ActionButton from "../ui/ActionButton";
import SpringSlots from "../ui/SpringSlots";

type Props = { minutes: number; onChange: (minutes: number) => void };

export default memo(function TimeStepper({ minutes, onChange }: Props) {
  const text = useText();
  const lineHeight = text.prefHeading.lineHeight ?? 24;
  // Stable, so SpringSlots' memoized slots only re-render when one enters.
  const renderSlot = useCallback((p: number) => {
    const value = p * MINUTES.step;
    if (value < MINUTES.min || value > MINUTES.max) return null;
    return <Text style={[text.prefHeading, styles.center]}>{value}</Text>;
  }, [text]);

  return (
    <View style={styles.row}>
      <ActionButton
        label={`-${MINUTES.step}`}
        accessibilityLabel={`Subtract ${MINUTES.step} minutes`}
        disabled={minutes <= MINUTES.min}
        onPress={() => onChange(stepMinutes(minutes, -1))}
        style={styles.button}
      />
      <View style={styles.value} accessible accessibilityLabel={`${minutes} minutes`} accessibilityLiveRegion="polite">
        <SpringSlots
          position={minutes / MINUTES.step}
          extent={lineHeight}
          axis="y"
          trail={2}
          style={{ height: lineHeight, alignSelf: "stretch" }}
          renderSlot={renderSlot}
        />
        <Text style={[text.prefHeading, styles.center]}>MIN</Text>
      </View>
      <ActionButton
        label={`+${MINUTES.step}`}
        accessibilityLabel={`Add ${MINUTES.step} minutes`}
        disabled={minutes >= MINUTES.max}
        onPress={() => onChange(stepMinutes(minutes, 1))}
        style={styles.button}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 40 },
  button: { width: 51, height: 46 },
  value: {
    minWidth: 110, minHeight: 73, paddingHorizontal: 12, paddingVertical: 8,
    borderWidth: 2, borderColor: colors.brown, alignItems: "center", justifyContent: "center",
  },
  center: { textAlign: "center" },
});
