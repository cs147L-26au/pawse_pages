// src/components/preferences/TimeStepper.tsx — TOTAL TIME (ESTIMATED):
//   [-5]  [ 15 / MIN ]  [+5]     limits and step come from MINUTES.
// From 60 up the box shows hours, as everywhere else (lib/formatTime.ts):
//   [ 1 / HR ]  [ 1 HR / 20 MIN ]
// The value rolls with a spring and a slight motion blur: +5 rolls up (the
// new value comes from below), -5 rolls down. The unit line rolls with the
// number, since it changes from MIN to HR at 60.

import { memo } from "react";
import { StyleSheet, Text, View } from "react-native";

import { MINUTES, stepMinutes } from "../../config/preferences";
import { colors } from "../../constants/theme";
import { minutesLines, spokenMinutes } from "../../lib/formatTime";
import { useText } from "../../lib/textSize";
import ActionButton from "../ui/ActionButton";
import SpringSlots, { type SlotProps } from "../ui/SpringSlots";

type Props = { minutes: number; onChange: (minutes: number) => void };

export default memo(function TimeStepper({ minutes, onChange }: Props) {
  const text = useText();
  const lineHeight = text.prefHeading.lineHeight ?? 24;

  return (
    <View style={styles.row}>
      <ActionButton
        label={`-${MINUTES.step}`}
        accessibilityLabel={`Subtract ${MINUTES.step} minutes`}
        disabled={minutes <= MINUTES.min}
        onPress={() => onChange(stepMinutes(minutes, -1))}
        style={styles.button}
      />
      <View style={styles.value} accessible accessibilityLabel={spokenMinutes(minutes)} accessibilityLiveRegion="polite">
        <SpringSlots
          position={minutes / MINUTES.step}
          extent={lineHeight * 2}
          axis="y"
          trail={2}
          style={{ height: lineHeight * 2, alignSelf: "stretch" }}
          Slot={MinutesSlot}
        />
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

// One value on the rolling strip, number over unit (blank outside MINUTES' range).
function MinutesSlot({ p }: SlotProps) {
  const text = useText();
  const value = p * MINUTES.step;
  if (value < MINUTES.min || value > MINUTES.max) return null;
  const [top, bottom] = minutesLines(value);
  return (
    <>
      <Text style={[text.prefHeading, styles.center]} numberOfLines={1}>{top}</Text>
      <Text style={[text.prefHeading, styles.center]} numberOfLines={1}>{bottom}</Text>
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 40 },
  button: { width: 51, height: 46 },
  value: {
    minWidth: 110, minHeight: 73, paddingHorizontal: 12, paddingVertical: 8,
    borderWidth: 2, borderColor: colors.brown, alignItems: "center", justifyContent: "center",
  },
  center: { textAlign: "center" },
});
